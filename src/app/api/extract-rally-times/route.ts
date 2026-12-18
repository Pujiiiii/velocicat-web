import dns from "node:dns/promises";
import net from "node:net";
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "../../../utils/supabase";
import {
  detectPdeRacingVelocicatDrivers,
  extractPdeRacingMultiDriverTimes,
  fetchPdeRacingCatalog,
  fetchPdeRacingEventMeta,
  isPdeRacingUrl,
  matchBestPdeCatalogEvent,
  parsePdeRacingUrl,
} from "../../../utils/pdeRacing";

export const maxDuration = 30; // 30s timeout per a peticions externes

export type ExtractedStage = {
  driverId?: number | null;
  driverName?: string;
  stage: string;
  time: string | null;
  gap: string | null;
  position: number | null;
  category_position: number | null;
  category_name?: string | null;
  entry_type?: "stage" | "final";
  message: string | null;
  status: "finished" | "dnf" | "dsq" | "dns";
};

type TargetDriver = {
  id?: number | null;
  name: string;
  timingName?: string | null;
};

async function verifyAdminRequest(req: NextRequest): Promise<NextResponse | null> {
  const authHeader = req.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    return NextResponse.json({ error: "Sessió no vàlida o no autenticada." }, { status: 401 });
  }

  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser(token);
  if (authErr || !user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Accés restringit només a administradors." }, { status: 403 });
  }
  return null;
}

const MAX_EXTERNAL_HTML_BYTES = 2 * 1024 * 1024; // 2 MB màxim

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();
  if (clean.startsWith("::ffff:")) {
    return isPrivateOrReservedIp(clean.slice(7));
  }
  const version = net.isIP(clean);
  if (version === 4) {
    const parts = clean.split(".").map((n) => Number.parseInt(n, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) || // CGNAT 100.64.0.0/10
      (a === 169 && b === 254) || // Link-local / cloud metadata
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224 // Multicast / reserved
    );
  }
  if (version === 6) {
    return (
      clean === "::" ||
      clean === "::1" ||
      clean.startsWith("fc") ||
      clean.startsWith("fd") ||
      clean.startsWith("fe8") ||
      clean.startsWith("fe9") ||
      clean.startsWith("fea") ||
      clean.startsWith("feb") ||
      clean.startsWith("ff")
    );
  }
  return true;
}

// Bloqueja adreces locals o privades per evitar SSRF (incloent comprovació DNS)
function isBlockedHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !host ||
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    return true;
  }
  if (net.isIP(host)) {
    return isPrivateOrReservedIp(host);
  }
  return false;
}

async function resolvesToBlockedIp(hostname: string): Promise<boolean> {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (isBlockedHost(host)) return true;
  if (net.isIP(host)) return isPrivateOrReservedIp(host);
  try {
    const records = await dns.lookup(host, { all: true });
    if (!records.length) return true;
    return records.some((rec) => isPrivateOrReservedIp(rec.address));
  } catch {
    return true;
  }
}

async function readTextWithLimit(response: Response, maxBytes: number): Promise<string> {
  const declaredLength = Number(response.headers.get("content-length") || 0);
  if (declaredLength > maxBytes) {
    throw new Error("BODY_TOO_LARGE");
  }
  const reader = response.body?.getReader();
  if (!reader) {
    const fallback = await response.text();
    if (Buffer.byteLength(fallback, "utf8") > maxBytes) throw new Error("BODY_TOO_LARGE");
    return fallback;
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => null);
        throw new Error("BODY_TOO_LARGE");
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString("utf8");
}

function formatOrdinalCa(pos: number): string {
  if (pos === 1) return "1r";
  if (pos === 2) return "2n";
  if (pos === 3) return "3r";
  if (pos === 4) return "4t";
  return `${pos}è`;
}

// Normalitza temps amb cometes típiques de cronometratge (ex: 06'14'2 o 06'14"2 -> 06:14.2)
function normalizeStageTime(raw: string): string {
  const cleaned = raw.trim();
  const minSecFrac = cleaned.match(/^(\d{1,2})['’:](\d{2})['’”.,](\d{1,3})$/);
  if (minSecFrac) {
    return `${minSecFrac[1]}:${minSecFrac[2]}.${minSecFrac[3]}`;
  }
  return cleaned.replace(/['’]/g, ":").replace(/[”"]/g, ".");
}

// Converteix HTML a text net estructurat per taules
function htmlToStructuredText(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, " ")
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/t[dh]>/gi, " | ")
    .replace(/<\/tr>/gi, "\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<br\s*[\/]?>/gi, "\n")
    .replace(/<h[1-6][^>]*>(.*?)<\/h[1-6]>/gi, "\n### $1 ###\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n/g, "\n")
    .trim();
}

// Parser Heurístic Autònom (sense necessitat d'IA, només per nom de pilot)
function heuristicRallyExtractor(
  text: string,
  driver: TargetDriver,
  rallyName?: string
): ExtractedStage[] {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const stages: ExtractedStage[] = [];

  const stageHeaderRegex = /(?:TC|SS|Tram|Tramo|PE|Manga|Pujada|Subida)\s*[-:]?\s*([0-9A-Za-z]+)(?:[^\n\r|#]*)/i;
  const finalHeaderRegex = /(?:Classificaci[oó]\s*(?:Final|Provisional|General)|Clasificaci[oó]n\s*(?:Final|Provisional|General)|Resultats?\s*Finals?)/i;
  const timeRegex = /\b(\d{1,2}[:'’]\d{2}(?:[.,'”]\d{1,3})?)\b/;
  const gapRegex = /(\+\s*\d+[:'’\d.,]+|\+0[.,0]*|\bLíder\b|\bLeader\b)/i;
  const dnfRegex = /\b(DNF|Abandono|Retirat|Averia|Salida|DSQ|Desqualificat|DNS)\b/i;

  const normalizeName = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const searchLabel = (driver.timingName?.trim() || driver.name || "").replace(/_/g, " ");
  const nameParts = searchLabel
    ? normalizeName(searchLabel)
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .map((p) => p.trim())
        .filter((p) => p.length >= 2)
    : [];

  // Exigim nom + cognom (mínim 2 paraules) per evitar coincidències només pel cognom
  if (nameParts.length < 2) return [];

  let currentStage = "TC1";
  let currentEntryType: "stage" | "final" = "stage";
  const seenStages = new Set<string>();
  const cleanRallyLabel = rallyName ? rallyName.split("·")[0].trim() : "";

  for (const line of lines) {
    const normLine = normalizeName(line);

    if (finalHeaderRegex.test(line) && line.length < 90) {
      currentStage = /provisional/i.test(line) ? "Classificació Provisional" : "Classificació Final";
      currentEntryType = "final";
    } else {
      const stageMatch = line.match(stageHeaderRegex);
      if (stageMatch) {
        const detected = stageMatch[0].trim().replace(/\s+/g, " ");
        if (detected.length < 40) {
          currentStage = detected;
          currentEntryType = "stage";
        }
      }
    }

    const normLineClean = normLine.replace(/_/g, " ");
    const matchesDriver = nameParts.every((part) =>
      new RegExp(`\\b${escapeRegex(part)}\\b`, "i").test(normLineClean)
    );

    if (matchesDriver) {
      const stageKey = currentStage.toUpperCase();
      if (seenStages.has(stageKey)) continue;
      seenStages.add(stageKey);

      const tMatch = line.match(timeRegex);
      const gMatch = line.match(gapRegex);
      const isDsq = /\b(DSQ|Desqualificat|Excl[oò]s)\b/i.test(line);
      const isDns = /\b(DNS|No pren la sortida)\b/i.test(line);
      const isDnf = !isDsq && !isDns && dnfRegex.test(line);

      const catExplicit = line.match(/(?:Cat(?:egoria)?\.?|Cls\.?|Classe|Clase)\s*[:#-]?\s*P?(\d{1,2})\b/i);
      const pMatch = line.match(/(?:^|[|\s])(?:P|Pos\.?|#)?\s*(\d{1,3})(?:[|\s]|$)/i);
      const parsedPos = pMatch ? parseInt(pMatch[1], 10) : null;
      const categoryPos = catExplicit
        ? parseInt(catExplicit[1], 10)
        : parsedPos && parsedPos < 100
          ? parsedPos
          : null;

      const status: "finished" | "dnf" | "dsq" | "dns" = isDsq
        ? "dsq"
        : isDns
          ? "dns"
          : isDnf
            ? "dnf"
            : "finished";

      stages.push({
        driverId: driver.id ?? null,
        driverName: driver.name,
        stage: currentStage,
        time: tMatch ? normalizeStageTime(tMatch[1]) : null,
        gap: gMatch ? gMatch[1].replace(/\s+/g, "") : null,
        position: null,
        category_position: status === "finished" ? categoryPos : null,
        category_name: null,
        entry_type: currentEntryType,
        message:
          status !== "finished"
            ? `${status.toUpperCase()} — Incidència`
            : categoryPos
              ? currentEntryType === "final"
                ? `${formatOrdinalCa(categoryPos)}${cleanRallyLabel ? ` · ${cleanRallyLabel}` : ""}`
                : `${formatOrdinalCa(categoryPos)} al tram`
              : "Temps registrat",
        status,
      });
    }
  }

  return stages;
}

// Extractor amb IA (Gemini Flash) per a un o diversos pilots
async function aiRallyExtractor(
  apiKey: string,
  modelName: string,
  rawText: string,
  drivers: TargetDriver[],
  rallyName?: string
): Promise<ExtractedStage[] | null> {
  const driversListText = drivers
    .map((d, idx) => {
      const searchName = d.timingName?.trim() || d.name;
      return `${idx + 1}. Cercar EXACTAMENT com "${searchName}" -> retornar driverId: ${d.id ?? "null"}, driverName: "${d.name}"`;
    })
    .join("\n");

  const prompt = `Ets un assistent especialitzat en dades de cronometratge de rallys.
Tens a continuació el text net o taules HTML d'una pàgina oficial de temps en directe d'un rally.

Pilots a cercar (només coincidència EXACTA de nom + cognom complets):
${driversListText}

Rally: "${rallyName || ""}"

OBJECTIU CRÍTIC:
1. Per a CADA pilot trobat amb coincidència EXACTA de nom i cognom complets (pilot o copilot), extreu TOTS els trams cronometrats individuals (TC1, TC2, TC3, Manga 1, etc.) amb "entry_type": "stage", temps de tram i posició dins la seva categoria/classe/trofeu.
2. Extreu TAMBÉ la classificació final o provisional acumulada com un element addicional amb "stage": "Classificació Final" (o "Classificació Provisional") i "entry_type": "final".
3. MOLT IMPORTANT: La posició que ens importa és SEMPRE la de la categoria/classe/trofeu ("category_position"), NO la general scratch. Omple "category_position" i deixa "position" a null. No escriguis "de categoria" al missatge.
4. ESTRICTE (SENSE FALSOS POSITIUS): MAI assignis un temps a un pilot si només coincideix el cognom (p. ex., mai confondre "Eric Banús" amb "Laura Banús", ni "Francisco Garcia" amb un altre pilot "Garcia"). Si el nom complet no hi apareix, no retornis cap registre per a aquell pilot.

Retorna EXCLUSIVAMENT un array JSON vàlid amb aquesta estructura exacta, sense cap text ni bloc markdown al voltant:
[
  {
    "driverId": 12,
    "driverName": "Eric Banús",
    "stage": "TC1",
    "entry_type": "stage",
    "time": "06:14.2",
    "gap": "+4.1s",
    "position": null,
    "category_position": 1,
    "category_name": "Campionat de Catalunya Promoció",
    "message": "1r al tram",
    "status": "finished"
  },
  {
    "driverId": 12,
    "driverName": "Eric Banús",
    "stage": "Classificació Final",
    "entry_type": "final",
    "time": "49:58.2",
    "gap": "Líder",
    "position": null,
    "category_position": 1,
    "category_name": "Campionat de Catalunya Promoció",
    "message": "1r · RallySprint RACC",
    "status": "finished"
  }
]

Regles:
- "status" només pot ser: "finished", "dnf", "dsq", "dns".
- "entry_type" només pot ser: "stage" o "final".
- "category_position" i "position" han de ser números enters o null.
- "time" i "gap" han de ser strings o null.
- Si no trobes cap temps, retorna [].

Contingut de la web de temps:
${rawText.slice(0, 40000)}
`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 16000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
      }
    );
    clearTimeout(timeoutId);

    if (!res.ok) {
      console.warn(`Gemini API (${modelName}) error status:`, res.status);
      return null;
    }

    const data = await res.json();
    const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) return null;

    let textToParse = candidateText.trim();
    if (textToParse.startsWith("```")) {
      textToParse = textToParse.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    }

    const parsed = JSON.parse(textToParse);
    if (Array.isArray(parsed)) {
      return parsed.map((item: Record<string, unknown>) => {
        const catPos = Number.isInteger(item.category_position) ? Number(item.category_position) : null;
        const genPos = Number.isInteger(item.position) ? Number(item.position) : null;
        const matchedDriver =
          drivers.find((d) => d.id != null && Number(item.driverId) === Number(d.id)) ||
          drivers.find(
            (d) =>
              typeof item.driverName === "string" &&
              d.name.toLowerCase() === item.driverName.toLowerCase()
          ) ||
          (drivers.length === 1 ? drivers[0] : undefined);

        return {
          driverId: matchedDriver?.id ?? (Number.isInteger(item.driverId) ? Number(item.driverId) : null),
          driverName: matchedDriver?.name || (item.driverName ? String(item.driverName) : undefined),
          stage: String(item.stage || "TC"),
          time: item.time ? String(item.time) : null,
          gap: item.gap ? String(item.gap) : null,
          position: catPos != null ? null : genPos,
          category_position: catPos ?? genPos,
          category_name: item.category_name ? String(item.category_name) : null,
          entry_type:
            item.entry_type === "final" || /final|provisional/i.test(String(item.stage || ""))
              ? "final"
              : "stage",
          message: item.message ? String(item.message) : null,
          status: ["finished", "dnf", "dsq", "dns"].includes(String(item.status))
            ? (String(item.status) as "finished" | "dnf" | "dsq" | "dns")
            : "finished",
        };
      });
    }
  } catch (err) {
    clearTimeout(timeoutId);
    console.error("Error executant AI extractor:", err);
  }

  return null;
}

/**
 * GET /api/extract-rally-times?provider=pde-racing[&eventId=1696][&action=detect]
 * - Sense eventId: retorna el catàleg de rallys recents de PDE-Racing + metadata de la prova destacada.
 * - Amb eventId: retorna metadata (categories/trams) de la prova.
 * - Amb action=detect&eventId=1696: detecta automàticament tots els pilots de VelociCAT inscrits o classificats a la prova.
 */
export async function GET(req: NextRequest) {
  try {
    const authError = await verifyAdminRequest(req);
    if (authError) return authError;

    const provider = req.nextUrl.searchParams.get("provider");
    if (provider !== "pde-racing") {
      return NextResponse.json({ error: "Proveïdor no suportat." }, { status: 400 });
    }

    const action = req.nextUrl.searchParams.get("action");
    const eventIdParam = req.nextUrl.searchParams.get("eventId");
    const requestedEventId = eventIdParam ? Number.parseInt(eventIdParam, 10) : null;

    if (action === "detect") {
      let targetEventId =
        requestedEventId && Number.isInteger(requestedEventId) && requestedEventId > 0
          ? requestedEventId
          : null;

      if (!targetEventId) {
        const catalog = await fetchPdeRacingCatalog();
        targetEventId = catalog.featuredEventId || catalog.events[0]?.id || null;
      }

      if (!targetEventId) {
        return NextResponse.json(
          { error: "No s'ha trobat cap prova activa a PDE-Racing per detectar pilots." },
          { status: 404 }
        );
      }

      let dbDriversRes = await supabase.from("drivers").select("id,name,timing_name");
      if (dbDriversRes.error && /timing_name/i.test(dbDriversRes.error.message)) {
        dbDriversRes = (await supabase.from("drivers").select("id,name")) as typeof dbDriversRes;
      }
      const knownDrivers = (dbDriversRes.data || []).map(
        (d: { id: number; name: string; timing_name?: string | null }) => ({
          id: Number(d.id),
          name: String(d.name || ""),
          timingName: d.timing_name ? String(d.timing_name).trim() : null,
        })
      );

      const [detection, eventMeta] = await Promise.all([
        detectPdeRacingVelocicatDrivers(targetEventId, knownDrivers),
        fetchPdeRacingEventMeta(targetEventId).catch(() => null),
      ]);

      return NextResponse.json({
        success: true,
        provider: "pde-racing",
        ...detection,
        eventMeta,
      });
    }

    if (requestedEventId && Number.isInteger(requestedEventId) && requestedEventId > 0) {
      const meta = await fetchPdeRacingEventMeta(requestedEventId);
      return NextResponse.json({
        success: true,
        provider: "pde-racing",
        eventMeta: meta,
      });
    }

    const catalog = await fetchPdeRacingCatalog();
    const initialId = catalog.featuredEventId || catalog.events[0]?.id || null;
    const eventMeta = initialId ? await fetchPdeRacingEventMeta(initialId).catch(() => null) : null;

    return NextResponse.json({
      success: true,
      provider: "pde-racing",
      featuredEventId: catalog.featuredEventId,
      events: catalog.events,
      eventMeta,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error consultant PDE-Racing.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authError = await verifyAdminRequest(req);
    if (authError) return authError;

    const body = await req.json();
    const {
      url,
      rawText,
      driverName,
      drivers: rawDrivers,
      rallyName,
      pdeEventId,
      pdeCategoryMode,
    } = body;

    // Normalitzem la llista de pilots a rastrejar (suporta selecció múltiple o un sol pilot + timingName)
    const targetDrivers: TargetDriver[] = [];
    if (Array.isArray(rawDrivers) && rawDrivers.length > 0) {
      for (const item of rawDrivers) {
        if (item && typeof item.name === "string" && item.name.trim()) {
          targetDrivers.push({
            id: item.id != null && Number.isInteger(Number(item.id)) ? Number(item.id) : null,
            name: item.name.trim(),
            timingName:
              typeof item.timingName === "string" && item.timingName.trim()
                ? item.timingName.trim()
                : null,
          });
        }
      }
    } else if (typeof driverName === "string" && driverName.trim()) {
      targetDrivers.push({
        id: null,
        name: driverName.trim(),
        timingName:
          typeof body.timingName === "string" && body.timingName.trim()
            ? body.timingName.trim()
            : null,
      });
    }

    if (targetDrivers.length === 0) {
      return NextResponse.json(
        { error: "Selecciona com a mínim un pilot per rastrejar els temps." },
        { status: 400 }
      );
    }

    // 1B. VIA NATIVA PDE-RACING (funciona amb https://www.pde-racing.com/home.php# o qualsevol enllaç intern)
    const hasPdeUrl = typeof url === "string" && url.trim() !== "" && isPdeRacingUrl(url);
    const numericPdeEventId =
      pdeEventId != null && Number.isInteger(Number(pdeEventId)) && Number(pdeEventId) > 0
        ? Number(pdeEventId)
        : null;

    if (hasPdeUrl || numericPdeEventId) {
      try {
        const parsedUrl = hasPdeUrl
          ? parsePdeRacingUrl(url)
          : { eventId: null, trophyId: null, stageNum: null };

        let resolvedEventId = numericPdeEventId || parsedUrl.eventId;
        let catalogEvents: Awaited<ReturnType<typeof fetchPdeRacingCatalog>>["events"] | undefined;

        if (!resolvedEventId) {
          const catalog = await fetchPdeRacingCatalog();
          catalogEvents = catalog.events;
          const best = matchBestPdeCatalogEvent(catalog.events, catalog.featuredEventId, rallyName);
          if (!best) {
            return NextResponse.json(
              { error: "No s'ha trobat cap rally disponible a PDE-Racing en aquest moment." },
              { status: 404 }
            );
          }
          resolvedEventId = best.id;
        }

        const resolvedCategoryMode =
          typeof pdeCategoryMode === "string" && pdeCategoryMode.trim() !== ""
            ? pdeCategoryMode.trim()
            : parsedUrl.trophyId
              ? String(parsedUrl.trophyId)
              : "auto";

        const pdeResult = await extractPdeRacingMultiDriverTimes({
          eventId: resolvedEventId,
          drivers: targetDrivers,
          categoryMode: resolvedCategoryMode,
        });

        const notes = pdeResult.drivers
          .map((d) => d.note)
          .filter((n): n is string => Boolean(n));

        return NextResponse.json({
          success: true,
          source: "pde-racing",
          pageTitle: pdeResult.eventTitle,
          totalDetected: pdeResult.stages.length,
          stages: pdeResult.stages,
          note: pdeResult.stages.length === 0 ? notes[0] : undefined,
          pdeMeta: {
            eventId: pdeResult.eventId,
            eventTitle: pdeResult.eventTitle,
            dateText: pdeResult.dateText,
            championship: pdeResult.championship,
            trophies: pdeResult.trophies,
            drivers: pdeResult.drivers.map((d) => ({
              driverId: d.driverId,
              driverName: d.driverName,
              selectedCategoryName: d.selectedCategoryName,
              copilotName: d.copilotName,
              carModel: d.carModel,
              enrolledOnly: d.enrolledOnly,
              stagesCount: d.stages.length,
              note: d.note,
            })),
            catalogEvents,
          },
        });
      } catch (pdeErr: unknown) {
        const msg =
          pdeErr instanceof Error
            ? pdeErr.message
            : "Error connectant amb els servidors de PDE-Racing.";
        return NextResponse.json(
          { error: `No s'han pogut extreure les dades de PDE-Racing: ${msg}` },
          { status: 502 }
        );
      }
    }

    let contentToAnalyze = "";
    let pageTitle = "";

    // 2. Obtenir contingut genèric: o bé des de la URL o bé des de rawText enganxat
    if (url && typeof url === "string" && url.trim()) {
      const cleanUrl = url.trim();
      try {
        const parsedUrl = new URL(cleanUrl);
        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          return NextResponse.json({ error: "La URL ha de ser http o https." }, { status: 400 });
        }
        if (await resolvesToBlockedIp(parsedUrl.hostname)) {
          return NextResponse.json({ error: "Aquesta adreça no està permesa per seguretat." }, { status: 400 });
        }
        const requestHost = (req.headers.get("host") || "").split(":")[0].toLowerCase();
        const targetHost = parsedUrl.hostname.toLowerCase();
        if (
          (requestHost && targetHost === requestHost) ||
          targetHost === "velocicat-web.vercel.app" ||
          targetHost === "veloci.cat" ||
          targetHost === "www.veloci.cat" ||
          targetHost === "velocicat.cat" ||
          targetHost === "www.velocicat.cat"
        ) {
          return NextResponse.json(
            {
              error:
                "Has introduït la URL del teu propi web. Aquí hi has de posar l'enllaç del cronometratge oficial extern (PDE-Racing, Fotomotor, TiemposOnline, etc.).",
            },
            { status: 400 }
          );
        }
      } catch {
        return NextResponse.json({ error: "Format de URL no vàlid." }, { status: 400 });
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      try {
        const response = await fetch(cleanUrl, {
          signal: controller.signal,
          redirect: "error",
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "ca,es-ES;q=0.9,es;q=0.8,en;q=0.7",
          },
        });
        clearTimeout(timeoutId);

        if (!response.ok) {
          return NextResponse.json(
            { error: `La web de cronometratge ha respost amb error HTTP ${response.status}.` },
            { status: 502 }
          );
        }

        const html = await readTextWithLimit(response, MAX_EXTERNAL_HTML_BYTES);
        const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
        if (titleMatch) pageTitle = titleMatch[1].trim();

        contentToAnalyze = htmlToStructuredText(html);
      } catch (fetchErr: unknown) {
        clearTimeout(timeoutId);
        if (fetchErr instanceof Error && fetchErr.name === "AbortError") {
          return NextResponse.json(
            { error: "La web de cronometratge ha trigat massa a respondre (temps d'espera esgotat)." },
            { status: 504 }
          );
        }
        if (fetchErr instanceof Error && fetchErr.message === "BODY_TOO_LARGE") {
          return NextResponse.json(
            { error: "La resposta de la web de cronometratge supera el límit màxim permès (2 MB)." },
            { status: 413 }
          );
        }
        return NextResponse.json(
          { error: "No s'ha pogut connectar amb la URL indicada (o conté redireccions no permeses). Comprova l'enllaç directe o enganxa el text manualment." },
          { status: 502 }
        );
      }
    } else if (rawText && typeof rawText === "string") {
      contentToAnalyze = rawText.trim();
    } else {
      return NextResponse.json(
        { error: "Cal proporcionar una URL o bé enganxar el text de la web." },
        { status: 400 }
      );
    }

    if (!contentToAnalyze || contentToAnalyze.length < 20) {
      return NextResponse.json(
        { error: "El contingut obtingut està buit o no conté dades suficients." },
        { status: 422 }
      );
    }

    // 3. Executar extracció: primer amb Gemini IA si hi ha clau, o amb el parser heurístic per cada pilot
    const geminiKey = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;
    const geminiModel = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    let stages: ExtractedStage[] = [];
    let source: "ai" | "heuristic" = "heuristic";

    if (geminiKey) {
      const aiResults = await aiRallyExtractor(
        geminiKey,
        geminiModel,
        contentToAnalyze,
        targetDrivers,
        rallyName
      );
      if (aiResults && aiResults.length > 0) {
        stages = aiResults;
        source = "ai";
      }
    }

    if (stages.length === 0) {
      stages = targetDrivers.flatMap((drv) =>
        heuristicRallyExtractor(contentToAnalyze, drv, rallyName)
      );
      source = "heuristic";
    }

    return NextResponse.json({
      success: true,
      source,
      pageTitle: pageTitle || rallyName || "Rally Live Timing",
      totalDetected: stages.length,
      stages,
    });
  } catch (err: unknown) {
    console.error("Error al servidor extract-rally-times:", err);
    return NextResponse.json(
      { error: "Error intern del servidor analitzant els temps." },
      { status: 500 }
    );
  }
}
