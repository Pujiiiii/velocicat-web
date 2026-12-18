import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { checkBotId } from "botid/server";
import { getSupabaseAdminClient } from "./supabaseAdmin";

const MIN_FORM_FILL_MS = 2500;
const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;

export interface AntiAbuseOptions {
  route: "contact" | "booking";
  email?: string | null;
  textFields?: Array<string | null | undefined>;
  ipLimit?: { maxHits: number; windowSeconds: number };
  emailLimit?: { maxHits: number; windowSeconds: number };
}

export type AntiAbuseResult =
  | { ok: true }
  | { ok: false; silentDrop: true }
  | { ok: false; silentDrop?: false; status: number; error: string; retryAfter?: number };

function extractClientIp(request: NextRequest): string {
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    const first = vercelIp.split(",")[0]?.trim();
    if (first) return first;
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

function hashRateLimitKey(namespace: string, rawValue: string): string {
  const salt =
    process.env.RATE_LIMIT_SALT?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.slice(0, 16) ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 16) ||
    "velocicat-rl-v1";
  const digest = crypto
    .createHash("sha256")
    .update(`${salt}:${namespace}:${rawValue}`)
    .digest("hex")
    .slice(0, 32);
  return `${namespace}:${digest}`;
}

/**
 * Normalitza correus electrònics per neutralitzar el "Gmail dot-trick" i àlies "+tag"
 * (ex: k.a.ren.g.x.e.p4xavh.i.c.k.s@gmail.com -> karengxep4xavhicks@gmail.com).
 */
export function normalizeEmailForRateLimit(email: string): string {
  const cleaned = email.trim().toLowerCase();
  const atIdx = cleaned.lastIndexOf("@");
  if (atIdx <= 0) return cleaned;
  let local = cleaned.slice(0, atIdx);
  let domain = cleaned.slice(atIdx + 1);
  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") {
    const plusIdx = local.indexOf("+");
    if (plusIdx > 0) local = local.slice(0, plusIdx);
    local = local.replace(/\./g, "");
  }
  return `${local}@${domain}`;
}

/**
 * Detecta cadenes aleatòries típiques de bots d'spam (sense espais, longitud >= 14
 * i múltiples canvis aleatoris majúscula/minúscula com "uzhUPMwPQOIDhpFxJk").
 */
function looksLikeBotGibberish(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 14 || /\s/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return false;
  if (!/^[A-Za-z0-9]+$/.test(trimmed)) return false;

  let caseTransitions = 0;
  for (let i = 1; i < trimmed.length; i++) {
    const prev = trimmed[i - 1];
    const curr = trimmed[i];
    const prevUpper = prev >= "A" && prev <= "Z";
    const prevLower = prev >= "a" && prev <= "z";
    const currUpper = curr >= "A" && curr <= "Z";
    const currLower = curr >= "a" && curr <= "z";
    if ((prevUpper && currLower) || (prevLower && currUpper)) {
      caseTransitions++;
    }
  }
  return caseTransitions >= 4;
}

/**
 * Detecta el patró d'abús de punts de Gmail (p. ex. >= 5 punts a la part local de @gmail.com).
 */
function hasSuspiciousGmailDotSpam(email: string): boolean {
  const cleaned = email.trim().toLowerCase();
  const atIdx = cleaned.lastIndexOf("@");
  if (atIdx <= 0) return false;
  const local = cleaned.slice(0, atIdx);
  const domain = cleaned.slice(atIdx + 1);
  if (domain !== "gmail.com" && domain !== "googlemail.com") return false;
  const dotCount = (local.match(/\./g) || []).length;
  return dotCount >= 5;
}

async function enforceSupabaseRateLimit(
  bucket: string,
  maxHits: number,
  windowSeconds: number
): Promise<{ allowed: boolean; retryAfter: number }> {
  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    // En entorn local sense SUPABASE_SERVICE_ROLE_KEY no bloquegem el desenvolupament
    return { allowed: true, retryAfter: 0 };
  }

  try {
    const { data, error } = await adminClient.rpc("check_api_rate_limit", {
      p_bucket: bucket,
      p_max_hits: maxHits,
      p_window_seconds: windowSeconds,
    });
    if (error) {
      console.error("Error comprovant rate limit a Supabase:", error.message);
      return { allowed: true, retryAfter: 0 };
    }
    const row = Array.isArray(data) ? data[0] : data;
    if (row && row.allowed === false) {
      return {
        allowed: false,
        retryAfter: Number(row.retry_after_seconds) || windowSeconds,
      };
    }
    return { allowed: true, retryAfter: 0 };
  } catch (err) {
    console.error("Excepció comprovant rate limit:", err);
    return { allowed: true, retryAfter: 0 };
  }
}

export async function verifyPublicFormRequest(
  request: NextRequest,
  body: Record<string, unknown>,
  options: AntiAbuseOptions
): Promise<AntiAbuseResult> {
  // 1. Camp honeypot ocult ("website"): els humans mai l'omplen; els bots sí.
  const honeypot = typeof body.website === "string" ? body.website.trim() : "";
  if (honeypot.length > 0) {
    return { ok: false, silentDrop: true };
  }

  // 2. Vercel BotID (invisible per a humans; gratuït a Vercel Hobby)
  if (process.env.VERCEL === "1" || process.env.VERCEL_OIDC_TOKEN) {
    try {
      const verification = await checkBotId();
      if (verification.isBot) {
        return {
          ok: false,
          status: 403,
          error: "No s'ha pogut verificar que la petició provingui d'un navegador vàlid.",
        };
      }
    } catch (err) {
      console.error("BotID check error:", err);
    }
  }

  // 3. Temps mínim d'ompliment humà (evita enviaments instantanis de scripts)
  if (body.formStartedAt !== undefined && body.formStartedAt !== null) {
    const startedAt = Number(body.formStartedAt);
    const now = Date.now();
    if (!Number.isFinite(startedAt) || startedAt > now + 60_000) {
      return { ok: false, silentDrop: true };
    }
    const elapsed = now - startedAt;
    if (elapsed < MIN_FORM_FILL_MS && elapsed >= 0) {
      return {
        ok: false,
        status: 400,
        error: "Si us plau, revisa les dades abans d'enviar el formulari.",
      };
    }
    if (elapsed > MAX_FORM_AGE_MS) {
      return {
        ok: false,
        status: 400,
        error: "La sessió del formulari ha caducat. Recarrega la pàgina i torna-ho a provar.",
      };
    }
  }

  // 4. Heurística conservadora anti-spambot (sense falsos positius per a humans reals)
  if (options.email && hasSuspiciousGmailDotSpam(options.email)) {
    return { ok: false, silentDrop: true };
  }
  if (Array.isArray(options.textFields)) {
    const hasGibberish = options.textFields.some(
      (field) => typeof field === "string" && looksLikeBotGibberish(field)
    );
    if (hasGibberish) {
      return { ok: false, silentDrop: true };
    }
  }

  // 5. Rate limiting distribuït (IP hash + correu normalitzat hash) a Supabase
  const ipCfg = options.ipLimit ?? { maxHits: 5, windowSeconds: 900 }; // 5 peticions / 15 min
  const clientIp = extractClientIp(request);
  const ipBucket = hashRateLimitKey(`${options.route}:ip`, clientIp);
  const ipCheck = await enforceSupabaseRateLimit(ipBucket, ipCfg.maxHits, ipCfg.windowSeconds);
  if (!ipCheck.allowed) {
    return {
      ok: false,
      status: 429,
      retryAfter: ipCheck.retryAfter,
      error: "Has enviat massa sol·licituds en poca estona. Espera uns minuts i torna-ho a provar.",
    };
  }

  if (options.email) {
    const emailCfg = options.emailLimit ?? { maxHits: 3, windowSeconds: 3600 }; // 3 peticions / hora
    const normEmail = normalizeEmailForRateLimit(options.email);
    const emailBucket = hashRateLimitKey(`${options.route}:email`, normEmail);
    const emailCheck = await enforceSupabaseRateLimit(
      emailBucket,
      emailCfg.maxHits,
      emailCfg.windowSeconds
    );
    if (!emailCheck.allowed) {
      return {
        ok: false,
        status: 429,
        retryAfter: emailCheck.retryAfter,
        error: "Ja hem rebut diverses sol·licituds amb aquest correu. Espera una estona abans de tornar-ho a provar.",
      };
    }
  }

  return { ok: true };
}
