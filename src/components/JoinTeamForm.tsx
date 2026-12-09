"use client";

import { FormEvent, useState } from "react";
import ConsentCheckboxes from "./ConsentCheckboxes";

export const TEAM_APPLICATION_SUBJECT = "Sol·licitud d'escuderia";

export default function JoinTeamForm({ whatsappHref }: { whatsappHref?: string | null }) {
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("loading");
    setErrorMsg("");

    const form = e.currentTarget;
    const data = new FormData(form);

    const firstName = String(data.get("firstName") || "").trim();
    const lastName = String(data.get("lastName") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const email = String(data.get("email") || "").trim();
    const postalCode = String(data.get("postalCode") || "").trim();
    const city = String(data.get("city") || "").trim();
    const province = String(data.get("province") || "").trim();
    const role = String(data.get("role") || "Pilot").trim();
    const vehicle = String(data.get("vehicle") || "").trim();
    const license = String(data.get("license") || "").trim();
    const championship = String(data.get("championship") || "").trim();
    const presentation = String(data.get("presentation") || "").trim();

    const structuredMessage = [
      `Perfil: ${role}`,
      `Vehicle: ${vehicle}`,
      `Llicència federativa: ${license}`,
      championship ? `Proves / Campionat d'interès: ${championship}` : null,
      "",
      "Presentació i experiència:",
      presentation,
    ]
      .filter((line) => line !== null)
      .join("\n")
      .slice(0, 3900);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          phone,
          postalCode,
          city,
          province,
          subject: TEAM_APPLICATION_SUBJECT,
          message: structuredMessage,
          privacyAccepted,
          marketingOptIn,
          consentSource: "formulari_escuderia",
        }),
      });
      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMsg(result.error || "No s'ha pogut enviar la sol·licitud. Revisa les dades i torna-ho a provar.");
        setState("error");
        return;
      }

      setState("success");
      form.reset();
      setPrivacyAccepted(false);
      setMarketingOptIn(false);
    } catch {
      setErrorMsg("Error de connexió. Torna-ho a provar d'aquí uns segons.");
      setState("error");
    }
  }

  const fieldClass =
    "w-full rounded-xl border border-gray-700 bg-gray-900 px-4 py-3 text-sm font-medium text-white placeholder:text-gray-400 shadow-sm focus:border-yellow-400 focus:outline-none focus:ring-2 focus:ring-yellow-400/60";
  const labelClass = "mb-1.5 block text-xs font-black uppercase tracking-wider text-yellow-400";

  return (
    <div className="rounded-3xl border-2 border-yellow-400/80 bg-gray-950 p-6 text-white shadow-2xl sm:p-8">
      <div className="mb-6 border-b border-white/10 pb-5">
        <span className="inline-block rounded bg-red-600 px-2.5 py-1 text-[11px] font-black uppercase text-white">
          Sol·licitud oficial
        </span>
        <h3 className="mt-3 text-2xl font-black uppercase italic text-white sm:text-3xl">
          Demana córrer amb VelociCAT
        </h3>
        <p className="mt-1.5 text-sm text-gray-400">
          Explica&apos;ns breument qui ets i quins objectius tens. La direcció de l&apos;escuderia es posarà en contacte amb tu directament.
        </p>
      </div>

      {state === "success" ? (
        <div role="status" aria-live="polite" className="rounded-2xl border border-green-700 bg-green-950/80 p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-600 text-2xl">
            🏁
          </div>
          <h4 className="mt-4 text-xl font-black uppercase italic text-green-100">
            Sol·licitud rebuda correctament!
          </h4>
          <p className="mt-2 text-sm text-green-200/90">
            Gràcies per voler defensar els colors de VelociCAT. Revisarem la teva proposta i et contactarem ben aviat per parlar dels detalls.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setState("idle")}
              className="rounded-xl bg-white/10 px-4 py-2.5 text-xs font-black uppercase text-white hover:bg-white/20 transition"
            >
              Enviar una altra sol·licitud
            </button>
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-black uppercase text-white hover:bg-[#20ba5a] transition"
              >
                Parlar per WhatsApp ara
              </a>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="join-firstName" className={labelClass}>
                Nom *
              </label>
              <input
                id="join-firstName"
                name="firstName"
                type="text"
                required
                minLength={2}
                maxLength={100}
                autoComplete="given-name"
                placeholder="Ex. Marc"
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="join-lastName" className={labelClass}>
                Cognoms *
              </label>
              <input
                id="join-lastName"
                name="lastName"
                type="text"
                required
                minLength={2}
                maxLength={100}
                autoComplete="family-name"
                placeholder="Ex. Soler Vila"
                className={fieldClass}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="join-email" className={labelClass}>
                Correu electrònic *
              </label>
              <input
                id="join-email"
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                placeholder="pilot@exemple.cat"
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="join-phone" className={labelClass}>
                Mòbil / WhatsApp *
              </label>
              <input
                id="join-phone"
                name="phone"
                type="tel"
                required
                minLength={6}
                maxLength={30}
                autoComplete="tel"
                placeholder="Ex. 612 345 678"
                className={fieldClass}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="join-postalCode" className={labelClass}>
                Codi postal
              </label>
              <input
                id="join-postalCode"
                name="postalCode"
                type="text"
                maxLength={20}
                autoComplete="postal-code"
                placeholder="08500"
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="join-city" className={labelClass}>
                Població
              </label>
              <input
                id="join-city"
                name="city"
                type="text"
                maxLength={100}
                autoComplete="address-level2"
                placeholder="Ex. Vic"
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="join-province" className={labelClass}>
                Província
              </label>
              <input
                id="join-province"
                name="province"
                type="text"
                maxLength={100}
                autoComplete="address-level1"
                placeholder="Ex. Barcelona"
                className={fieldClass}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="join-role" className={labelClass}>
                Rol en competició *
              </label>
              <select id="join-role" name="role" defaultValue="Pilot" className={fieldClass}>
                <option value="Pilot">Pilot</option>
                <option value="Copilot">Copilot</option>
                <option value="Equip complet (Pilot + Copilot)">Equip complet (Pilot + Copilot)</option>
                <option value="Altres (Assistència / Mecànic)">Altres (Assistència / Mecànic)</option>
              </select>
            </div>

            <div>
              <label htmlFor="join-license" className={labelClass}>
                Llicència federativa *
              </label>
              <select id="join-license" name="license" defaultValue="Ja disposo de llicència" className={fieldClass}>
                <option value="Ja disposo de llicència">Ja disposo de llicència</option>
                <option value="En tràmit / Primera temporada">En tràmit / Primera temporada</option>
                <option value="Necessito assessorament">Necessito assessorament</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="join-vehicle" className={labelClass}>
                Situació del vehicle *
              </label>
              <select id="join-vehicle" name="vehicle" defaultValue="Tinc vehicle propi" className={fieldClass}>
                <option value="Tinc vehicle propi">Tinc vehicle propi</option>
                <option value="M'interessa llogar vehicle de VelociCAT">
                  M&apos;interessa llogar vehicle de VelociCAT
                </option>
                <option value="Encara ho estic valorant">Encara ho estic valorant</option>
              </select>
            </div>

            <div>
              <label htmlFor="join-championship" className={labelClass}>
                Proves o campionats
              </label>
              <input
                id="join-championship"
                name="championship"
                type="text"
                maxLength={200}
                placeholder="Campionat de Catalunya, Sprints..."
                className={fieldClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="join-presentation" className={labelClass}>
              Explica&apos;ns la teva experiència i objectius *
            </label>
            <textarea
              id="join-presentation"
              name="presentation"
              required
              minLength={10}
              maxLength={3000}
              rows={4}
              placeholder="Parla'ns breument de la teva trajectòria (o si comences de zero), el cotxe amb què voldries córrer i quina temporada tens al cap..."
              className={fieldClass + " resize-y"}
            />
          </div>

          <ConsentCheckboxes
            idPrefix="join"
            privacyAccepted={privacyAccepted}
            onPrivacyChange={setPrivacyAccepted}
            marketingOptIn={marketingOptIn}
            onMarketingChange={setMarketingOptIn}
            theme="dark"
          />

          {state === "error" && (
            <p role="alert" className="rounded-xl border border-red-700 bg-red-950 p-3 text-sm font-bold text-red-100">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={state === "loading"}
            className="w-full rounded-xl bg-yellow-400 py-4 text-sm font-black uppercase tracking-wider text-red-700 shadow-lg transition hover:bg-yellow-300 disabled:opacity-60"
          >
            {state === "loading" ? "Enviant sol·licitud..." : "Enviar sol·licitud d'escuderia"}
          </button>
        </form>
      )}
    </div>
  );
}
