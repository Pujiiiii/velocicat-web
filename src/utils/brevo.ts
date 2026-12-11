/**
 * Client servidor per a la integració amb Brevo (CRM + Email transaccional de benvinguda).
 *
 * Si BREVO_API_KEY no està configurada a les variables d'entorn, totes les funcions
 * retornen de forma segura sense llançar errors perquè la web funcioni 100% amb Supabase
 * i s'activi automàticament en afegir la clau.
 */

export type ConsentSource =
  | "formulari_contacte"
  | "formulari_escuderia"
  | "formulari_reserva";

export interface BrevoLeadPayload {
  firstName: string;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  postalCode?: string | null;
  city?: string | null;
  province?: string | null;
  subject?: string | null;
  message?: string | null;
  privacyAccepted: boolean;
  marketingOptIn: boolean;
  consentAt: string;
  consentSource: ConsentSource;
  eventName?: string | null;
  carModel?: string | null;
}

export interface BrevoSyncResult {
  configured: boolean;
  contactSynced: boolean;
  welcomeEmailSent: boolean;
  error?: string;
}

const BREVO_API_BASE = "https://api.brevo.com/v3";

export function isBrevoConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY?.trim());
}

/**
 * Normalitza telèfons espanyols mòbils a format E.164 (+34XXXXXXXXX) per a l'atribut SMS de Brevo.
 */
function formatE164ForBrevoSms(phone?: string | null): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return null;

  if (trimmed.startsWith("+") && digits.length >= 9 && digits.length <= 15) {
    return `+${digits}`;
  }
  if (digits.length === 9 && (digits.startsWith("6") || digits.startsWith("7"))) {
    return `+34${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("34")) {
    return `+${digits}`;
  }
  return null;
}

function parseOptionalInt(value?: string): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value.trim(), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildSourceLabel(source: ConsentSource): string {
  if (source === "formulari_escuderia") return "Sol·licitud d'escuderia (/uneix-te)";
  if (source === "formulari_reserva") return "Sol·licitud de reserva de vehicle";
  return "Formulari de contacte (/contacte)";
}

function buildWelcomeEmailHtml(lead: BrevoLeadPayload): { subject: string; htmlContent: string } {
  const safeName = escapeHtml(lead.firstName);
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.veloci.cat").replace(/\/$/, "");

  let emailSubject = "Gràcies per contactar amb VelociCAT Junior Team";
  let headline = `Hola ${safeName}, hem rebut el teu missatge!`;
  let intro =
    "Moltes gràcies pel teu interès en <strong>VelociCAT Junior Team</strong>. El nostre equip ja ha rebut la teva consulta i ens posarem en contacte amb tu molt aviat.";

  if (lead.consentSource === "formulari_escuderia") {
    emailSubject = "Hem rebut la teva sol·licitud per córrer amb VelociCAT";
    headline = `Hola ${safeName}, gràcies per voler córrer amb VelociCAT!`;
    intro =
      "Hem rebut correctament la teva sol·licitud per formar part de l'escuderia <strong>VelociCAT</strong>. L'equip revisarà la teva petició i es posarà en contacte amb tu en breu per parlar dels detalls i del calendari.";
  } else if (lead.consentSource === "formulari_reserva") {
    const safeCar = lead.carModel ? escapeHtml(lead.carModel) : "el vehicle seleccionat";
    const safeEvent = lead.eventName ? escapeHtml(lead.eventName) : "la prova seleccionada";
    emailSubject = `Sol·licitud de cessió de vehicle rebuda · ${lead.eventName || "VelociCAT"}`;
    headline = `Hola ${safeName}, hem registrat la teva sol·licitud!`;
    intro = `Gràcies per confiar en <strong>VelociCAT Junior Team</strong>. Hem rebut la teva sol·licitud per a la cessió de <strong>${safeCar}</strong> (amb assistència inclosa) a <strong>${safeEvent}</strong>. En breu contactarem amb tu per confirmar disponibilitat i detalls tècnics.`;
  }

  const marketingNote = lead.marketingOptIn
    ? "També has autoritzat rebre novetats, llançaments de vehicles i promocions de curses; podràs donar-te de baixa en qualsevol moment des de qualsevol correu."
    : "Només utilitzarem les teves dades per atendre aquesta sol·licitud, d'acord amb les preferències de privacitat que has indicat.";

  const htmlContent = `<!DOCTYPE html>
<html lang="ca">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
</head>
<body style="margin:0;padding:0;background-color:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
          <tr>
            <td style="background:#ffffff;padding:24px 32px;border-bottom:4px solid #facc15;">
              <a href="${siteUrl}" style="text-decoration:none;display:inline-block;">
                <img src="${siteUrl}/images/velocicat-logo.png" alt="VelociCAT" height="44" style="display:block;height:44px;width:auto;border:0;" />
              </a>
              <div style="margin-top:8px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#6b7280;">
                Junior Team · Escuderia de Ral·li
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 16px;font-size:22px;font-weight:900;color:#111827;line-height:1.3;">
                ${headline}
              </h1>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#374151;">
                ${intro}
              </p>
              <div style="margin:24px 0;padding:16px 20px;background:#f9fafb;border-left:4px solid #facc15;border-radius:8px;font-size:13px;line-height:1.6;color:#4b5563;">
                ${marketingNote}
              </div>
              <p style="margin:24px 0 0;">
                <a href="${siteUrl}/rallys" style="display:inline-block;background:#facc15;color:#b91c1c;text-decoration:none;font-weight:900;font-size:13px;text-transform:uppercase;padding:12px 22px;border-radius:8px;">
                  Veure el calendari de proves
                </a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#030712;padding:20px 32px;text-align:center;font-size:12px;color:#9ca3af;">
              VelociCAT Junior Team · <a href="${siteUrl}/privacitat" style="color:#facc15;text-decoration:underline;">Política de protecció de dades</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject: emailSubject, htmlContent };
}

/**
 * Sincronitza el contacte amb el CRM de Brevo i envia el correu automàtic de benvinguda.
 */
export async function syncLeadWithBrevo(lead: BrevoLeadPayload): Promise<BrevoSyncResult> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) {
    return {
      configured: false,
      contactSynced: false,
      welcomeEmailSent: false,
    };
  }

  const cleanEmail = lead.email?.trim().toLowerCase() || null;
  if (!cleanEmail) {
    return {
      configured: true,
      contactSynced: false,
      welcomeEmailSent: false,
      error: "Falta el correu electrònic per sincronitzar amb Brevo.",
    };
  }

  let contactSynced = false;
  let welcomeEmailSent = false;
  const errors: string[] = [];

  // 1. Crear / actualitzar contacte a Brevo CRM
  const generalListId = parseOptionalInt(process.env.BREVO_LIST_ID);
  const marketingListId = parseOptionalInt(process.env.BREVO_MARKETING_LIST_ID);
  const listIds: number[] = [];
  if (generalListId) listIds.push(generalListId);
  if (lead.marketingOptIn && marketingListId && !listIds.includes(marketingListId)) {
    listIds.push(marketingListId);
  }

  const consultationSummary = [
    lead.subject ? `[${lead.subject}]` : null,
    lead.eventName ? `Prova: ${lead.eventName}` : null,
    lead.carModel ? `Vehicle: ${lead.carModel}` : null,
    lead.message ? lead.message.slice(0, 350) : null,
  ]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 500);

  const smsE164 = formatE164ForBrevoSms(lead.phone);

  const baseAttributes: Record<string, string | boolean> = {
    FIRSTNAME: lead.firstName,
    LASTNAME: lead.lastName?.trim() || "",
    MOBIL: lead.phone?.trim() || "",
    CODI_POSTAL: lead.postalCode?.trim() || "",
    POBLACIO: lead.city?.trim() || "",
    PROVINCIA: lead.province?.trim() || "",
    ULTIMA_CONSULTA: consultationSummary,
    ORIGEN_CONSENTIMENT: buildSourceLabel(lead.consentSource),
    DATA_CONSENTIMENT: lead.consentAt,
    PRIVACITAT_ACCEPTADA: lead.privacyAccepted,
    CONSENTIMENT_COMERCIAL: lead.marketingOptIn,
  };

  const buildContactBody = (includeSms: boolean) => ({
    email: cleanEmail,
    attributes:
      includeSms && smsE164
        ? { ...baseAttributes, SMS: smsE164 }
        : baseAttributes,
    ...(listIds.length > 0 ? { listIds } : {}),
    updateEnabled: true,
  });

  try {
    let contactRes = await fetch(`${BREVO_API_BASE}/contacts`, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(buildContactBody(true)),
    });

    // Si Brevo rebutja l'atribut SMS (p. ex. número duplicat o telèfon fix), reintentem sense SMS conservant MOBIL
    if (!contactRes.ok && smsE164 && contactRes.status === 400) {
      contactRes = await fetch(`${BREVO_API_BASE}/contacts`, {
        method: "POST",
        headers: {
          "api-key": apiKey,
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify(buildContactBody(false)),
      });
    }

    if (contactRes.ok) {
      contactSynced = true;
    } else {
      const errText = await contactRes.text().catch(() => "");
      console.error("Brevo contact sync failed:", contactRes.status, errText);
      errors.push(`Brevo contact HTTP ${contactRes.status}`);
    }
  } catch (err) {
    console.error("Brevo contact sync exception:", err);
    errors.push("Error de connexió sincronitzant contacte amb Brevo");
  }

  // 2. Enviar email automàtic de benvinguda
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim() || "info@veloci.cat";
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || "VelociCAT Junior Team";
  const templateId = parseOptionalInt(process.env.BREVO_WELCOME_TEMPLATE_ID);

  try {
    const emailPayload = templateId
      ? {
          to: [
            {
              email: cleanEmail,
              name: `${lead.firstName}${lead.lastName ? ` ${lead.lastName}` : ""}`.trim(),
            },
          ],
          templateId,
          params: {
            FIRSTNAME: lead.firstName,
            LASTNAME: lead.lastName?.trim() || "",
            SUBJECT: lead.subject || "",
            ORIGEN: buildSourceLabel(lead.consentSource),
            EVENT_NAME: lead.eventName || "",
            CAR_MODEL: lead.carModel || "",
          },
        }
      : {
          sender: { name: senderName, email: senderEmail },
          to: [
            {
              email: cleanEmail,
              name: `${lead.firstName}${lead.lastName ? ` ${lead.lastName}` : ""}`.trim(),
            },
          ],
          ...buildWelcomeEmailHtml(lead),
        };

    const emailRes = await fetch(`${BREVO_API_BASE}/smtp/email`, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(emailPayload),
    });

    if (emailRes.ok) {
      welcomeEmailSent = true;
    } else {
      const errText = await emailRes.text().catch(() => "");
      console.error("Brevo welcome email failed:", emailRes.status, errText);
      errors.push(`Brevo email HTTP ${emailRes.status}`);
    }
  } catch (err) {
    console.error("Brevo welcome email exception:", err);
    errors.push("Error de connexió enviant email de benvinguda amb Brevo");
  }

  return {
    configured: true,
    contactSynced,
    welcomeEmailSent,
    ...(errors.length > 0 ? { error: errors.join(" | ") } : {}),
  };
}
