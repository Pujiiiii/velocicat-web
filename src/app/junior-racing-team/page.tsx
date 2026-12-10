import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "../../components/PageShell";
import { supabase } from "../../utils/supabase";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Junior Racing Team | VelociCAT Junior Team",
  description:
    "El Junior Racing Team de VelociCAT és el programa de formació, desenvolupament, cessió del Ford Focus de competició i assistència tècnica per a nous pilots.",
  alternates: { canonical: "/junior-racing-team" },
  openGraph: {
    title: "Junior Racing Team | Vols convertir-te en pilot?",
    description:
      "Formació de nous pilots, cessió del Ford Focus amb assistència inclosa i suport tècnic integral en competició.",
  },
};

const FALLBACK_FOCUS_PHOTO =
  "https://pqmfjwmpcqtjpdrbeqjl.supabase.co/storage/v1/object/public/cms-images/admin/c6ab113f-2d82-4b6c-8b49-5a373b8e3ef6.jpg";

function HelmetIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3C7.03 3 3 7.03 3 12v4.5C3 17.88 4.12 19 5.5 19H18c1.66 0 3-1.34 3-3v-1.2c0-.9-.56-1.7-1.4-2.01l-5.1-1.85c-.3-.11-.5-.4-.5-.72V9.5c0-.55.45-1 1-1h4.1C18.14 5.31 15.32 3 12 3zm1.5 7.5 5.2 1.88c.18.07.3.24.3.43V15a1 1 0 0 1-1 1h-4.5v-5.5z" />
    </svg>
  );
}

function CarIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M5.5 11 7.2 6.8C7.6 5.7 8.6 5 9.8 5h4.4c1.2 0 2.2.7 2.6 1.8L18.5 11h.5c1.1 0 2 .9 2 2v4a1 1 0 0 1-1 1h-1a1.5 1.5 0 0 1-3 0H8a1.5 1.5 0 0 1-3 0H4a1 1 0 0 1-1-1v-4c0-1.1.9-2 2-2h.5zm2.2 0h8.6l-1.1-2.8a1 1 0 0 0-.9-.7H9.7a1 1 0 0 0-.9.7L7.7 11zM6.5 15a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5zm11 0a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5z" />
    </svg>
  );
}

function ToolsIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M21.7 18.9 14.3 11.5a5.5 5.5 0 0 0-6.8-7.4l2.8 2.8-2.4 2.4-2.8-2.8a5.5 5.5 0 0 0 7.4 6.8l7.4 7.4a1.3 1.3 0 0 0 1.8 0 1.3 1.3 0 0 0 0-1.8zM4.3 20.7a1.5 1.5 0 0 1 0-2.1l4.9-4.9 2.1 2.1-4.9 4.9a1.5 1.5 0 0 1-2.1 0zm15-16.4 1.4 1.4-4.1 4.1-1.4-1.4 4.1-4.1z" />
    </svg>
  );
}

function TrophyIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 5h-2V3H7v2H5a2 2 0 0 0-2 2v1a5 5 0 0 0 4.3 4.95A5.02 5.02 0 0 0 11 15.9V18H8v2h8v-2h-3v-2.1a5.02 5.02 0 0 0 3.7-2.95A5 5 0 0 0 21 8V7a2 2 0 0 0-2-2zM5 8V7h2v3.82A3.01 3.01 0 0 1 5 8zm14 0a3.01 3.01 0 0 1-2 2.82V7h2v1z" />
    </svg>
  );
}

function CheckeredFlagIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 4v17" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M6 5c3-1.2 5.5 1.2 8.5 0 1.8-.7 3.2-.6 4.5-.1v8.2c-1.3-.5-2.7-.6-4.5.1-3 1.2-5.5-1.2-8.5 0V5z"
        fill="#ffffff"
        stroke="#dc2626"
        strokeWidth="1.5"
      />
      <rect x="6.5" y="5.5" width="3" height="2.6" fill="#dc2626" />
      <rect x="12.5" y="5.5" width="3" height="2.6" fill="#dc2626" />
      <rect x="9.5" y="8.1" width="3" height="2.6" fill="#dc2626" />
      <rect x="15.5" y="7.8" width="3" height="2.6" fill="#dc2626" />
      <rect x="6.5" y="10.7" width="3" height="2.4" fill="#dc2626" />
      <rect x="12.5" y="10.7" width="3" height="2.4" fill="#dc2626" />
    </svg>
  );
}

function CheckeredCornerIcon({ className = "h-4 w-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 16" fill="none" aria-hidden="true">
      <rect x="0" y="0" width="7" height="8" fill="#ffffff" />
      <rect x="7" y="8" width="7" height="8" fill="#ffffff" />
      <rect x="14" y="0" width="7" height="8" fill="#ffffff" />
      <rect x="21" y="8" width="7" height="8" fill="#ffffff" />
    </svg>
  );
}

export default async function JuniorRacingTeamPage() {
  const [{ data: focusCar }, { data: pauRiera }] = await Promise.all([
    supabase
      .from("rally_cars")
      .select("id,model,photos")
      .ilike("model", "%focus%")
      .limit(1)
      .maybeSingle(),
    supabase
      .from("drivers")
      .select("name,role,photo_url")
      .ilike("name", "%pau riera%")
      .limit(1)
      .maybeSingle(),
  ]);

  const focusPhoto = focusCar?.photos?.[0] || FALLBACK_FOCUS_PHOTO;
  const pauPhoto = pauRiera?.photo_url || null;

  return (
    <PageShell>
      {/* 1. BANNER SUPERIOR ESTIL PROPOSTA */}
      <section className="relative overflow-hidden bg-gray-950 text-white">
        <div className="absolute inset-0">
          <img
            src={focusPhoto}
            alt="Ford Focus VelociCAT Junior Racing Team"
            className="h-full w-full object-cover object-center sm:object-[75%_center] opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 via-50% to-black/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/40" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-black uppercase italic tracking-[.22em] text-yellow-400 sm:text-base">
              Junior Racing Team
            </p>
            <h1 className="mt-2 text-4xl font-black uppercase italic leading-[1.03] tracking-tight sm:text-5xl md:text-6xl">
              <span className="block text-white drop-shadow">
                Vols convertir-te en pilot?
              </span>
              <span className="mt-1 block text-red-600 drop-shadow">
                Nosaltres t&apos;ho posem fàcil!
              </span>
            </h1>
          </div>
        </div>
      </section>

      {/* 2. SECCIÓ BLANCA: QUI SOM? + PAU RIERA + EL TEU CAMÍ EN COMPETICIÓ */}
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr_1.05fr] lg:items-center lg:px-8">
          {/* Esquerra: QUI SOM? */}
          <div>
            <h2 className="text-3xl font-black uppercase italic tracking-tight text-gray-950">
              Qui som?
            </h2>
            <p className="mt-4 text-base leading-relaxed text-gray-700">
              El Junior Racing Team de <strong className="font-black text-gray-950">VelociCat</strong> és el nostre programa de formació, desenvolupament i suport per a nous pilots que volen iniciar-se i créixer en el món del ral·li, amb l&apos;acompanyament d&apos;un <strong className="font-black text-gray-950">equip professional</strong> i tota l&apos;experiència de l&apos;escuderia en competició.
            </p>
          </div>

          {/* Centre: Targeta PAU RIERA (placeholder fins que es pugi la foto real) */}
          <div className="mx-auto w-full max-w-sm">
            <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-gray-900 shadow-xl">
              <div className="relative aspect-[4/3] w-full bg-gradient-to-br from-gray-800 via-gray-900 to-black">
                {pauPhoto ? (
                  <img
                    src={pauPhoto}
                    alt="Pau Riera - Responsable del Junior Racing Team"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-yellow-400/50 bg-white/5 text-yellow-400 shadow-inner">
                      <HelmetIcon className="h-10 w-10" />
                    </div>
                    <span className="mt-3 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-gray-400">
                      Foto pendent
                    </span>
                  </div>
                )}
              </div>

              {/* Peu de targeta vermell i negre idèntic a la proposta */}
              <div className="relative">
                <div className="bg-red-600 px-4 py-1.5">
                  <p className="text-lg font-black uppercase italic tracking-wide text-white">
                    Pau Riera
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 bg-gray-950 px-4 py-2.5 text-white">
                  <p className="text-xs font-semibold text-gray-200">
                    Responsable del Junior Racing Team
                  </p>
                  <CheckeredCornerIcon className="h-3.5 w-6 shrink-0 opacity-90" />
                </div>
              </div>
            </div>
          </div>

          {/* Dreta: EL TEU CAMÍ EN COMPETICIÓ AMB EL SUPORT DE VELOCICAT */}
          <div>
            <h2 className="text-xl font-black uppercase italic leading-snug text-gray-950 sm:text-2xl">
              El teu camí en competició amb el suport de VelociCat
            </h2>
            <ul className="mt-5 divide-y divide-gray-200 border-t border-gray-200">
              <li className="flex items-center gap-4 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <HelmetIcon className="h-6 w-6" />
                </span>
                <span className="text-sm font-bold text-gray-800 sm:text-base">
                  Formació i promoció de nous pilots.
                </span>
              </li>
              <li className="flex items-center gap-4 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <CarIcon className="h-6 w-6" />
                </span>
                <span className="text-sm font-bold text-gray-800 sm:text-base">
                  Vehicles de competició preparats.
                </span>
              </li>
              <li className="flex items-center gap-4 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <ToolsIcon className="h-6 w-6" />
                </span>
                <span className="text-sm font-bold text-gray-800 sm:text-base">
                  Assistència tècnica i mecànica integral.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 3. FRANJA NEGRA: ELS NOSTRES SERVEIS AMB SEPARADORS DIAGONALS VERMELLS */}
      <section className="bg-gray-950 py-12 text-white sm:py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[0.72fr_1fr_1fr_1fr] lg:items-stretch lg:gap-0 lg:px-8">
          {/* Títol esquerra */}
          <div className="flex flex-col justify-center lg:pr-6">
            <h2 className="text-3xl font-black uppercase italic leading-tight text-white">
              Els nostres
              <br />
              serveis
            </h2>
            <div className="mt-3 h-1.5 w-16 bg-red-600" />
          </div>

          {/* Servei 1: JUNIOR RACING PROMOCIÓ */}
          <div className="relative flex flex-col justify-between border-t border-white/10 pt-6 lg:border-t-0 lg:px-7 lg:pt-0">
            <span
              aria-hidden="true"
              className="hidden lg:block absolute left-0 inset-y-1 w-1 -skew-x-12 bg-red-600"
            />
            <div>
              <div className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0 text-red-600">
                  <TrophyIcon className="h-8 w-8" />
                </span>
                <h3 className="text-lg font-black uppercase italic leading-tight text-white">
                  Junior Racing
                  <br />
                  Promoció
                </h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-gray-300">
                Viu l&apos;experiència de la competició i fes els teus primers passos al ral·li.
              </p>
            </div>
            <Link
              href="/junior-racing-team/experiencia"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 px-4 py-2.5 text-xs font-black uppercase text-gray-950 shadow transition hover:bg-yellow-300"
            >
              <span>Descobreix l&apos;experiència</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>

          {/* Servei 2: CESSIÓ DEL FORD FOCUS */}
          <div className="relative flex flex-col justify-between border-t border-white/10 pt-6 lg:border-t-0 lg:px-7 lg:pt-0">
            <span
              aria-hidden="true"
              className="hidden lg:block absolute left-0 inset-y-1 w-1 -skew-x-12 bg-red-600"
            />
            <div>
              <div className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0 text-red-600">
                  <CarIcon className="h-8 w-8" />
                </span>
                <h3 className="text-lg font-black uppercase italic leading-tight text-white">
                  Cessió del
                  <br />
                  Ford Focus
                </h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-gray-300">
                Cessió del Ford Focus de competició amb assistència inclosa.
              </p>
            </div>
            <Link
              href="/junior-racing-team/ford-focus"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 px-4 py-2.5 text-xs font-black uppercase text-gray-950 shadow transition hover:bg-yellow-300"
            >
              <span>Veure fitxa tècnica</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>

          {/* Servei 3: ASSISTÈNCIA TÈCNICA I MECÀNICA */}
          <div className="relative flex flex-col justify-between border-t border-white/10 pt-6 lg:border-t-0 lg:pl-7 lg:pt-0">
            <span
              aria-hidden="true"
              className="hidden lg:block absolute left-0 inset-y-1 w-1 -skew-x-12 bg-red-600"
            />
            <div>
              <div className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0 text-red-600">
                  <ToolsIcon className="h-8 w-8" />
                </span>
                <h3 className="text-lg font-black uppercase italic leading-tight text-white">
                  Assistència tècnica
                  <br />
                  i mecànica
                </h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-gray-300">
                Suport tècnic i mecànic de vehicles particulars en competició.
              </p>
            </div>
            <Link
              href="/contacte?motiu=Assist%C3%A8ncia%20a%20particular"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 px-4 py-2.5 text-xs font-black uppercase text-gray-950 shadow transition hover:bg-yellow-300"
            >
              <span>Sol·licita servei</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 4. BLOC INFERIOR: FORD FOCUS DE COMPETICIÓ + COM PODEM AJUDAR-TE? */}
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[0.95fr_1.05fr_1.1fr] lg:items-center lg:px-8">
          {/* Foto del Ford Focus amb ratlla diagonal vermella */}
          <div className="relative pl-4">
            <span
              aria-hidden="true"
              className="absolute left-0 inset-y-2 w-1.5 -skew-x-12 rounded-full bg-red-600"
            />
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 shadow-lg">
              <img
                src={focusPhoto}
                alt="Ford Focus de competició VelociCAT"
                loading="lazy"
                decoding="async"
                className="aspect-[16/10] w-full object-cover transition duration-300 hover:scale-105"
              />
            </div>
          </div>

          {/* Especialitats del Ford Focus */}
          <div>
            <h2 className="text-2xl font-black uppercase italic tracking-tight text-gray-950 sm:text-3xl">
              Ford Focus de competició
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-gray-700 sm:text-base">
              Un vehicle versàtil, fiable i amb prestacions dissenyat per a diferents especialitats:
            </p>
            <ul className="mt-4 space-y-2">
              {["Rally sprint", "Promoció de Focus", "Pujades en costa"].map((specialty) => (
                <li
                  key={specialty}
                  className="flex items-center gap-3 rounded-lg bg-gray-100 px-4 py-2.5 font-black italic text-gray-900"
                >
                  <CheckeredFlagIcon className="h-5 w-5 shrink-0" />
                  <span>{specialty}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Targeta vermella: COM PODEM AJUDAR-TE? */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-600 via-red-700 to-red-900 p-7 text-white shadow-xl sm:p-8">
            {/* Patró subtil de bandera de quadres a la cantonada inferior dreta */}
            <svg
              className="pointer-events-none absolute -bottom-2 -right-2 h-24 w-24 opacity-15"
              viewBox="0 0 64 64"
              fill="currentColor"
              aria-hidden="true"
            >
              <rect x="32" y="0" width="16" height="16" />
              <rect x="48" y="16" width="16" height="16" />
              <rect x="16" y="16" width="16" height="16" />
              <rect x="32" y="32" width="16" height="16" />
              <rect x="0" y="32" width="16" height="16" />
              <rect x="48" y="48" width="16" height="16" />
              <rect x="16" y="48" width="16" height="16" />
            </svg>

            <div className="relative">
              <div className="flex items-center gap-3">
                <svg
                  className="h-8 w-8 shrink-0 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
                  <path d="m3.5 6 8.5 6.5L20.5 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <h2 className="text-2xl font-black uppercase italic leading-tight sm:text-3xl">
                  Com podem ajudar-te?
                </h2>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-red-50/95 sm:text-base">
                Necessites més informació sobre els nostres serveis, disponibilitat o condicions? Estem aquí per ajudar-te.
              </p>

              <Link
                href="/contacte"
                className="mt-6 inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-yellow-400 px-6 py-3.5 text-sm font-black uppercase text-gray-950 shadow-md transition hover:bg-yellow-300"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
                </svg>
                <span>Contacta amb nosaltres</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
