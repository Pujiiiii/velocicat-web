import { NextRequest, NextResponse } from "next/server";
import { supabase } from "../../../utils/supabase";
import { getSupabaseAdminClient } from "../../../utils/supabaseAdmin";
import { verifyPublicFormRequest } from "../../../utils/antiAbuse";
import { syncLeadWithBrevo } from "../../../utils/brevo";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SAFE_BOOKING_ERROR_PATTERNS = [
  "Cal acceptar la política de privacitat",
  "Nom no vàlid",
  "Cognoms no vàlids",
  "Telèfon no vàlid",
  "Correu electrònic no vàlid",
  "Reserva incompleta",
  "El vehicle no està disponible per a aquesta modalitat",
  "Aquest vehicle ja està reservat per aquest esdeveniment",
  "Aquest vehicle particular no està disponible",
];

function toSafeBookingError(rawMessage?: string | null): string {
  const msg = String(rawMessage || "").trim();
  const matched = SAFE_BOOKING_ERROR_PATTERNS.find((prefix) => msg.startsWith(prefix));
  return matched ? msg : "No s'ha pogut completar la sol·licitud de reserva. Torna-ho a provar.";
}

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
  const eventId = Number(body.eventId);
  const carId = Number(body.carId);
  const privacyAccepted = body.privacyAccepted === true;
  const marketingOptIn = body.marketingOptIn === true;

  // Protecció anti-bot (Vercel BotID + honeypot + temps mínim + rate limit distribuït)
  const abuseCheck = await verifyPublicFormRequest(request, body, {
    route: "booking",
    email,
    textFields: [firstName, lastName],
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

  if (!privacyAccepted) {
    return NextResponse.json(
      { error: "Cal acceptar la política de privacitat per tramitar la reserva." },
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
  if (!Number.isInteger(eventId) || !Number.isInteger(carId)) {
    return NextResponse.json({ error: "Falten dades del rally o del vehicle." }, { status: 400 });
  }

  const consentAt = new Date().toISOString();
  const db = getSupabaseAdminClient() || supabase;

  // Obtenim els noms reals de la prova i el vehicle directament de BD (evita spoofing al correu oficial)
  const [evLookup, carLookup] = await Promise.all([
    db.from("rally_events").select("name").eq("id", eventId).maybeSingle(),
    db.from("rally_cars").select("model").eq("id", carId).maybeSingle(),
  ]);
  const eventName = evLookup.data?.name ? String(evLookup.data.name).trim() : null;
  const carModel = carLookup.data?.model ? String(carLookup.data.model).trim() : null;

  // 1. Crear reserva via RPC segura des del servidor (service_role)
  const rpcResult = await db.rpc("create_rally_booking_v2", {
    p_name: firstName,
    p_last_name: lastName,
    p_email: email,
    p_phone: phone,
    p_postal_code: postalCode,
    p_city: city,
    p_province: province,
    p_event_id: eventId,
    p_car_id: carId,
    p_privacy_accepted: true,
    p_marketing_opt_in: marketingOptIn,
    p_consent_source: "formulari_reserva",
  });

  if (rpcResult.error) {
    console.error("Error creant reserva via RPC:", rpcResult.error);
    return NextResponse.json(
      { error: toSafeBookingError(rpcResult.error.message) },
      { status: 400 }
    );
  }

  // 2. Sincronitzar amb Brevo (quan BREVO_API_KEY estigui configurada) + enviar email de benvinguda
  const brevoResult = await syncLeadWithBrevo({
    firstName,
    lastName,
    email,
    phone,
    postalCode,
    city,
    province,
    subject: "Reserva de vehicle",
    message: `Sol·licitud de reserva per a ${carModel || `Vehicle #${carId}`} a ${eventName || `Prova #${eventId}`}.`,
    privacyAccepted: true,
    marketingOptIn,
    consentAt,
    consentSource: "formulari_reserva",
    eventName,
    carModel,
  });

  const customerId =
    rpcResult.data && typeof rpcResult.data === "object" && "customer_id" in rpcResult.data
      ? Number((rpcResult.data as { customer_id?: unknown }).customer_id)
      : null;
  if (brevoResult.contactSynced && customerId && Number.isInteger(customerId)) {
    await db.from("customers").update({ brevo_synced: true }).eq("id", customerId);
  }

  return NextResponse.json({
    success: true,
    booking: rpcResult.data,
    consentAt,
    brevo: {
      configured: brevoResult.configured,
      contactSynced: brevoResult.contactSynced,
      welcomeEmailSent: brevoResult.welcomeEmailSent,
    },
  });
}
