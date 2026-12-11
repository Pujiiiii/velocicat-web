"use client";

import { FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";
import ConsentCheckboxes from "./ConsentCheckboxes";
import {
  CONTACT_SUBJECTS,
  ContactSubject,
  resolveContactSubject,
} from "../utils/contactSubjects";

export { CONTACT_SUBJECTS };
export type { ContactSubject };

export function ContactFormFields({
  initialSubject,
  initialMessage,
}: {
  initialSubject?: ContactSubject;
  initialMessage?: string;
}) {
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [subject, setSubject] = useState<string>(initialSubject || CONTACT_SUBJECTS[0]);
  const [message, setMessage] = useState<string>(initialMessage || "");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("loading");
    setErrorMsg("");

    const form = e.currentTarget;
    const data = new FormData(form);

    const payload = {
      firstName: String(data.get("firstName") || "").trim(),
      lastName: String(data.get("lastName") || "").trim(),
      email: String(data.get("email") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      postalCode: String(data.get("postalCode") || "").trim(),
      city: String(data.get("city") || "").trim(),
      province: String(data.get("province") || "").trim(),
      subject: String(data.get("subject") || "").trim(),
      message: String(data.get("message") || "").trim(),
      privacyAccepted,
      marketingOptIn,
      consentSource:
        subject === "Sol·licitud d'escuderia" ? "formulari_escuderia" : "formulari_contacte",
    };

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMsg(result.error || "No s'ha pogut enviar el missatge. Torna-ho a provar.");
        setState("error");
        return;
      }

      setState("success");
      form.reset();
      setMessage("");
      setPrivacyAccepted(false);
      setMarketingOptIn(false);
    } catch {
      setErrorMsg("Error de connexió. Torna-ho a provar d'aquí uns segons.");
      setState("error");
    }
  }

  const fieldClass =
    "w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-500 shadow-sm focus:border-yellow-400 focus:outline-none focus:ring-2 focus:ring-yellow-400";
  const labelClass = "mb-1 block text-xs font-bold uppercase tracking-wide text-gray-300";

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-gray-950 p-5 text-white shadow-xl sm:p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-firstName" className={labelClass}>
            Nom *
          </label>
          <input
            id="contact-firstName"
            name="firstName"
            autoComplete="given-name"
            required
            minLength={2}
            maxLength={100}
            placeholder="El teu nom"
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="contact-lastName" className={labelClass}>
            Cognoms *
          </label>
          <input
            id="contact-lastName"
            name="lastName"
            autoComplete="family-name"
            required
            minLength={2}
            maxLength={100}
            placeholder="Els teus cognoms"
            className={fieldClass}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-email" className={labelClass}>
            Correu electrònic *
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            placeholder="nom@exemple.cat"
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="contact-phone" className={labelClass}>
            Mòbil *
          </label>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            minLength={6}
            maxLength={30}
            placeholder="612 345 678"
            className={fieldClass}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="contact-postalCode" className={labelClass}>
            Codi postal
          </label>
          <input
            id="contact-postalCode"
            name="postalCode"
            autoComplete="postal-code"
            maxLength={20}
            placeholder="08500"
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="contact-city" className={labelClass}>
            Població
          </label>
          <input
            id="contact-city"
            name="city"
            autoComplete="address-level2"
            maxLength={100}
            placeholder="Ex. Vic"
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="contact-province" className={labelClass}>
            Província
          </label>
          <input
            id="contact-province"
            name="province"
            autoComplete="address-level1"
            maxLength={100}
            placeholder="Ex. Barcelona"
            className={fieldClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className={labelClass}>
          Motiu de contacte *
        </label>
        <select
          id="contact-subject"
          name="subject"
          className={fieldClass}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        >
          {CONTACT_SUBJECTS.map((option) => (
            <option key={option} value={option} className="bg-white text-gray-950">
              {option}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="contact-message" className={labelClass}>
          Consulta o comentaris *
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          minLength={10}
          maxLength={4000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Explica'ns en què et podem ajudar..."
          rows={5}
          className={fieldClass + " resize-y"}
        />
      </div>

      <ConsentCheckboxes
        idPrefix="contact"
        privacyAccepted={privacyAccepted}
        onPrivacyChange={setPrivacyAccepted}
        marketingOptIn={marketingOptIn}
        onMarketingChange={setMarketingOptIn}
        theme="dark"
      />

      {state === "success" && (
        <p role="status" aria-live="polite" className="rounded-lg border border-green-700 bg-green-950 p-3 font-bold text-green-100">
          Missatge rebut! Gràcies pel teu interès en VelociCAT, en breu ens posarem en contacte amb tu.
        </p>
      )}
      {state === "error" && (
        <p role="alert" className="rounded-lg border border-red-700 bg-red-950 p-3 font-bold text-red-100">
          {errorMsg || "No s'ha pogut enviar. Torna-ho a provar."}
        </p>
      )}

      <button
        type="submit"
        disabled={state === "loading"}
        className="w-full rounded-lg bg-yellow-400 py-4 font-black uppercase text-red-700 transition hover:bg-yellow-300 disabled:opacity-60"
      >
        {state === "loading" ? "Enviant..." : "Enviar missatge"}
      </button>
    </form>
  );
}

export default function ContactForm({
  initialSubject,
  initialMessage,
}: {
  initialSubject?: ContactSubject;
  initialMessage?: string;
}) {
  const searchParams = useSearchParams();
  const resolvedSubject = resolveContactSubject(searchParams.get("motiu")) || initialSubject;
  const rawMessage = searchParams.get("missatge")?.trim().slice(0, 1000) || initialMessage || "";
  return (
    <ContactFormFields
      key={`${resolvedSubject || "default"}::${rawMessage}`}
      initialSubject={resolvedSubject}
      initialMessage={rawMessage}
    />
  );
}
