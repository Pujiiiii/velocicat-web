import { NextRequest, NextResponse } from "next/server";
import { supabase } from "../../../utils/supabase";
import { syncLeadWithBrevo } from "../../../utils/brevo";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  const eventName = cleanOptionalText(body.eventName, 160);
  const carModel = cleanOptionalText(body.carModel, 160);
  const privacyAccepted = body.privacyAccepted === true;
  const marketingOptIn = body.marketingOptIn === true;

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
    return NextResponse.json({ error: "Falten dades del ral·li o del vehicle." }, { status: 400 });
  }

  const consentAt = new Date().toISOString();
  const fullName = `${firstName}${lastName ? ` ${lastName}` : ""}`.trim().slice(0, 120);

  // 1. Intentar RPC ampliada create_rally_booking_v2 (amb CRM + RGPD); si encara no s'ha executat el SQL, fallback segur a create_rally_booking
  let rpcResult = await supabase.rpc("create_rally_booking_v2", {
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

  if (
    rpcResult.error &&
    (rpcResult.error.code === "PGRST202" ||
      rpcResult.error.code === "42883" ||
      rpcResult.error.message.toLowerCase().includes("create_rally_booking_v2"))
  ) {
    rpcResult = await supabase.rpc("create_rally_booking", {
      p_name: fullName,
      p_phone: phone,
      p_event_id: eventId,
      p_car_id: carId,
    });
  }

  if (rpcResult.error) {
    console.error("Error creant reserva via RPC:", rpcResult.error);
    return NextResponse.json(
      { error: rpcResult.error.message || "No s'ha pogut completar la sol·licitud de reserva." },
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
