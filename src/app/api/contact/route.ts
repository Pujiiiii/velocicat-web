import { NextRequest, NextResponse } from "next/server";
import { supabase } from "../../../utils/supabase";
import { getSupabaseAdminClient } from "../../../utils/supabaseAdmin";
import { verifyPublicFormRequest } from "../../../utils/antiAbuse";
import { ConsentSource, syncLeadWithBrevo } from "../../../utils/brevo";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_SOURCES = new Set<ConsentSource>([
  "formulari_contacte",
  "formulari_escuderia",
]);

function cleanOptionalText(value: unknown, maxLen: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Format de petició no vàlid." }, { status: 400 });
  }

  const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
  const lastName = cleanOptionalText(body.lastName, 100);
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = cleanOptionalText(body.phone, 30);
  const postalCode = cleanOptionalText(body.postalCode, 20);
  const city = cleanOptionalText(body.city, 100);
  const province = cleanOptionalText(body.province, 100);
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const privacyAccepted = body.privacyAccepted === true;
  const marketingOptIn = body.marketingOptIn === true;
  const rawSource = typeof body.consentSource === "string" ? body.consentSource.trim() : "formulari_contacte";
  const consentSource: ConsentSource = ALLOWED_SOURCES.has(rawSource as ConsentSource)
    ? (rawSource as ConsentSource)
    : "formulari_contacte";

  // Protecció anti-bot (Vercel BotID + honeypot + temps mínim + rate limit distribuït)
  const abuseCheck = await verifyPublicFormRequest(request, body, {
    route: "contact",
    email,
    textFields: [firstName, lastName, subject, message],
  });
  if (!abuseCheck.ok) {
    if (abuseCheck.silentDrop) {
      return NextResponse.json({
        success: true,
        consentAt: new Date().toISOString(),
        brevo: { configured: false, contactSynced: false, welcomeEmailSent: false },
      });
    }
    return NextResponse.json(
      { error: abuseCheck.error },
      {
        status: abuseCheck.status,
        ...(abuseCheck.retryAfter ? { headers: { "Retry-After": String(abuseCheck.retryAfter) } } : {}),
      }
    );
  }

  // Validacions obligatòries
  if (!privacyAccepted) {
    return NextResponse.json(
      { error: "Cal acceptar la política de privacitat per enviar el formulari." },
      { status: 400 }
    );
  }
  if (firstName.length < 2 || firstName.length > 100) {
    return NextResponse.json({ error: "El nom ha de tenir entre 2 i 100 caràcters." }, { status: 400 });
  }
  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    return NextResponse.json({ error: "Cal indicar un correu electrònic vàlid." }, { status: 400 });
  }
  if (!phone || phone.length < 6) {
    return NextResponse.json({ error: "Cal indicar un telèfon mòbil vàlid." }, { status: 400 });
  }
  if (subject.length < 2 || subject.length > 100) {
    return NextResponse.json({ error: "Cal seleccionar un motiu de contacte vàlid." }, { status: 400 });
  }
  if (subject.toLowerCase() === "altres" || subject.toLowerCase() === "altres:") {
    return NextResponse.json(
      { error: "Si selecciones «Altres», cal especificar el motiu de la consulta." },
      { status: 400 }
    );
  }
  if (message.length < 10 || message.length > 4000) {
    return NextResponse.json(
      { error: "El missatge ha de tenir com a mínim 10 caràcters." },
      { status: 400 }
    );
  }

  const consentAt = new Date().toISOString();
  const fullName = `${firstName}${lastName ? ` ${lastName}` : ""}`.trim().slice(0, 100);

  const db = getSupabaseAdminClient() || supabase;

  // 1. Desar a Supabase des del servidor (service_role)
  const extendedPayload = {
    name: fullName,
    last_name: lastName,
    email,
    phone,
    postal_code: postalCode,
    city,
    province,
    subject,
    message,
    privacy_accepted: true,
    marketing_opt_in: marketingOptIn,
    consent_at: consentAt,
    consent_source: consentSource,
  };

  let insertedId: number | null = null;
  const { data: insertedRow, error: insertError } = await db
    .from("contact_messages")
    .insert(extendedPayload)
    .select("id")
    .maybeSingle();
  let dbError = insertError;

  if (insertedRow?.id) {
    insertedId = Number(insertedRow.id);
  }

  if (
    dbError &&
    (dbError.code === "PGRST204" ||
      dbError.code === "42703" ||
      dbError.code === "42501" ||
      dbError.message.toLowerCase().includes("column"))
  ) {
    const locationLine = [postalCode, city, province].filter(Boolean).join(", ");
    const fallbackMessage = [
      message,
      "",
      "--- Dades CRM i RGPD ---",
      locationLine ? `Ubicació: ${locationLine}` : null,
      `Privacitat acceptada: Sí (${consentAt})`,
      `Comunicacions comercials: ${marketingOptIn ? "Sí" : "No"}`,
      `Origen: ${consentSource}`,
    ]
      .filter((line) => line !== null)
      .join("\n")
      .slice(0, 4000);

    const fallbackRes = await db.from("contact_messages").insert({
      name: fullName,
      email,
      phone,
      subject,
      message: fallbackMessage,
    });
    dbError = fallbackRes.error;
  }

  if (dbError) {
    console.error("Error desant contact_messages a Supabase:", dbError);
    return NextResponse.json(
      { error: "No s'ha pogut registrar la consulta. Torna-ho a provar." },
      { status: 500 }
    );
  }

  // 2. Sincronitzar amb Brevo (si BREVO_API_KEY està configurada) + enviar email de benvinguda
  const brevoResult = await syncLeadWithBrevo({
    firstName,
    lastName,
    email,
    phone,
    postalCode,
    city,
    province,
    subject,
    message,
    privacyAccepted: true,
    marketingOptIn,
    consentAt,
    consentSource,
  });

  if (brevoResult.contactSynced && insertedId) {
    await db
      .from("contact_messages")
      .update({ brevo_synced: true })
      .eq("id", insertedId);
  }

  return NextResponse.json({
    success: true,
    consentAt,
    brevo: {
      configured: brevoResult.configured,
      contactSynced: brevoResult.contactSynced,
      welcomeEmailSent: brevoResult.welcomeEmailSent,
    },
  });
}
