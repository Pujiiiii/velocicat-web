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

function HelmetIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
      <path d="M16 4C9.4 4 4.5 9.1 4.5 15.6v5.8c0 2.1 1.6 3.6 3.8 3.6h16.2c2.1 0 3.5-1.3 3.5-3.2v-1.8c0-1.2-.7-2.2-1.8-2.6l-7.2-2.5c-.5-.2-.8-.6-.8-1.1v-1.7c0-.7.5-1.2 1.2-1.2h6.3C24.5 6.8 20.6 4 16 4zm2.6 9.3 7.1 2.4c.5.2.8.6.8 1.2v2.1c0 .9-.7 1.6-1.6 1.6h-6.3v-7.3z" />
    </svg>
  );
}

function FrontCarIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
      <path d="M8.6 9.5c.6-1.5 2-2.5 3.6-2.5h7.6c1.6 0 3 1 3.6 2.5l1.9 4.5h1.2c1.4 0 2.5 1.1 2.5 2.5v5c0 1-.8 1.8-1.8 1.8h-.7v1.7a1.8 1.8 0 0 1-3.6 0v-1.7H9.1v1.7a1.8 1.8 0 0 1-3.6 0v-1.7h-.7c-1 0-1.8-.8-1.8-1.8v-5c0-1.4 1.1-2.5 2.5-2.5h1.2l1.9-4.5zm2 4.5h10.8l-1.3-3.2c-.3-.7-.9-1.1-1.7-1.1h-4.8c-.8 0-1.4.4-1.7 1.1L10.6 14zM8.5 19.6a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4zm15 0a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4zM13 18.7h6a.8.8 0 0 0 0-1.6h-6a.8.8 0 0 0 0 1.6z" />
    </svg>
  );
}

function CrossedToolsIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
      {/* Clau fixa en diagonal (\) */}
      <path d="M27.3 24.4 16.5 13.6a6.4 6.4 0 0 0-8.1-8.4l3.5 3.5-2.7 2.7-3.5-3.5a6.4 6.4 0 0 0 8.4 8.1l10.8 10.8a2 2 0 0 0 2.8 0 2 2 0 0 0-.4-2.4z" />
      {/* Tornavís en diagonal (/) */}
      <path d="M26.2 4.6 22.8 6l-.8 2.4-12 12-2.6.8-2.9 2.9a1.8 1.8 0 0 0 0 2.5l.9.9a1.8 1.8 0 0 0 2.5 0l2.9-2.9.8-2.6 12-12 2.4-.8 1.4-3.4-1.2-1.2z" />
    </svg>
  );
}

function TrophyIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
      <path d="M25 6h-2.5V4h-13v2H7a2.5 2.5 0 0 0-2.5 2.5v2c0 3.4 2.5 6.2 5.8 6.6a6.6 6.6 0 0 0 4.2 3.4V24h-4a1.5 1.5 0 0 0-1.5 1.5V28h14v-2.5A1.5 1.5 0 0 0 21.5 24h-4v-3.5a6.6 6.6 0 0 0 4.2-3.4c3.3-.4 5.8-3.2 5.8-6.6v-2A2.5 2.5 0 0 0 25 6zM7 10.5v-2h2.5v6.1A4.1 4.1 0 0 1 7 10.5zm18 0a4.1 4.1 0 0 1-2.5 4.1V8.5H25v2z" />
    </svg>
  );
}

function CheckeredFlagIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M5 25 9.5 4.5" stroke="#dc2626" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M9.7 5.2c3.5-1.4 6.5 1.5 10.2.1 1.6-.6 3-.7 4.4-.2l-2.3 10.4c-1.4-.5-2.8-.4-4.4.2-3.7 1.4-6.7-1.5-10.2-.1L9.7 5.2z"
        fill="#ffffff"
        stroke="#dc2626"
        strokeWidth="1.4"
      />
      <path d="M9.7 5.5 13.1 5l-.7 3.2-3.4.5.7-3.2z" fill="#dc2626" />
      <path d="M16.4 5.5 19.8 5l-.7 3.2-3.4.5.7-3.2z" fill="#dc2626" />
      <path d="M12.4 8.2 15.8 7.8l-.7 3.2-3.4.4.7-3.2z" fill="#dc2626" />
      <path d="M19.1 8.2 22.5 7.8l-.7 3.2-3.4.4.7-3.2z" fill="#dc2626" />
      <path d="M8.3 11.4 11.7 11l-.7 3.2-3.4.4.7-3.2z" fill="#dc2626" />
      <path d="M15 11.4 18.4 11l-.7 3.2-3.4.4.7-3.2z" fill="#dc2626" />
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
  const { data: pauRiera } = await supabase
    .from("drivers")
    .select("name,role,photo_url")
    .ilike("name", "%pau riera%")
    .limit(1)
    .maybeSingle();

  const pauPhoto = pauRiera?.photo_url || null;

  return (
    <PageShell>
      {/* 1. BANNER SUPERIOR: TEXT A L'ESQUERRA SOBRE NEGRE + FORD FOCUS NÍTID I LLUMINÓS A LA DRETA */}
      <section className="relative overflow-hidden bg-[#0a0a0c] text-white">
        {/* Foto del Ford Focus ubicada a la meitat dreta sense enfosquir el cotxe */}
        <div className="pointer-events-none absolute inset-y-0 right-0 w-full md:w-[64%] lg:w-[58%]">
          <img
            src="/images/focus-banner.jpg"
            alt="Ford Focus VelociCAT Junior Racing Team"
            className="h-full w-full object-cover object-center sm:object-[65%_center]"
          />
          {/* Difuminat suau NOMÉS a la vora esquerra per fusionar amb el fons negre */}
          <div
            className="absolute inset-0 hidden md:block"
            style={{
              background:
                "linear-gradient(90deg, #0a0a0c 0%, rgba(10,10,12,0.88) 14%, rgba(10,10,12,0.32) 30%, rgba(10,10,12,0) 48%)",
            }}
          />
          {/* En mòbil un degradat lleuger perquè el text es llegeixi net */}
          <div
            className="absolute inset-0 md:hidden"
            style={{
              background:
                "linear-gradient(90deg, rgba(10,10,12,0.92) 0%, rgba(10,10,12,0.62) 55%, rgba(10,10,12,0.18) 100%)",
            }}
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:py-[4.5rem] lg:px-8">
          <div className="max-w-2xl">
            <p className="font-display text-sm font-extrabold uppercase italic tracking-[.22em] text-yellow-400 sm:text-base">
              Junior Racing Team
            </p>
            <h1 className="mt-1.5 font-display text-4xl font-black uppercase italic leading-[0.98] tracking-tight sm:text-5xl lg:text-[3.6rem]">
              <span className="block text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]">
                Vols convertir-te en pilot?
              </span>
              <span className="mt-0.5 block text-red-600 drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]">
                Nosaltres t&apos;ho posem fàcil!
              </span>
            </h1>
          </div>
        </div>
      </section>

      {/* 2. SECCIÓ BLANCA: QUI SOM? + PAU RIERA + EL TEU CAMÍ EN COMPETICIÓ */}
      <section className="bg-white py-12 sm:py-14">
        <div className="mx-auto grid max-w-7xl gap-9 px-4 sm:px-6 lg:grid-cols-[1.02fr_0.96fr_1.08fr] lg:items-center lg:px-8">
          {/* Esquerra: QUI SOM? */}
          <div>
            <h2 className="font-display text-3xl font-black uppercase italic tracking-tight text-gray-950 sm:text-4xl">
              Qui som?
            </h2>
            <p className="mt-3 text-base leading-relaxed text-gray-800">
              El Junior Racing Team de <strong className="font-extrabold text-gray-950">VelociCat</strong> és el nostre programa de formació, desenvolupament i suport per a nous pilots que volen iniciar-se i créixer en el món del ral·li, amb l&apos;acompanyament d&apos;un <strong className="font-extrabold text-gray-950">equip professional</strong> i tota l&apos;experiència de l&apos;escuderia en competició.
            </p>
          </div>

          {/* Centre: Targeta PAU RIERA */}
          <div className="mx-auto w-full max-w-[340px]">
            <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-gray-900 shadow-lg">
              <div className="relative aspect-[16/10] w-full bg-gradient-to-br from-gray-800 via-gray-900 to-black">
                {pauPhoto ? (
                  <img
                    src={pauPhoto}
                    alt="Pau Riera - Responsable del Junior Racing Team"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-5 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-yellow-400/50 bg-white/5 text-yellow-400">
                      <HelmetIcon className="h-9 w-9" />
                    </div>
                    <span className="mt-2.5 rounded-full border border-white/15 bg-white/5 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                      Foto pendent
                    </span>
                  </div>
                )}
              </div>

              <div className="relative">
                <div className="bg-red-600 px-4 py-1">
                  <p className="font-display text-xl font-black uppercase italic tracking-wide text-white">
                    Pau Riera
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 bg-gray-950 px-4 py-2 text-white">
                  <p className="text-xs font-medium text-gray-200">
                    Responsable del Junior Racing Team
                  </p>
                  <CheckeredCornerIcon className="h-3.5 w-6 shrink-0 opacity-90" />
                </div>
              </div>
            </div>
          </div>

          {/* Dreta: EL TEU CAMÍ EN COMPETICIÓ AMB EL SUPORT DE VELOCICAT */}
          <div>
            <h2 className="font-display text-2xl font-black uppercase italic leading-[1.08] text-gray-950 sm:text-[1.75rem]">
              El teu camí en competició amb el suport de VelociCat
            </h2>
            <ul className="mt-4 divide-y divide-gray-200 border-t border-gray-200">
              <li className="flex items-center gap-4 py-3">
                <span className="shrink-0 text-red-600">
                  <HelmetIcon className="h-8 w-8" />
                </span>
                <span className="text-sm font-semibold text-gray-900 sm:text-base">
                  Formació i promoció de nous pilots.
                </span>
              </li>
              <li className="flex items-center gap-4 py-3">
                <span className="shrink-0 text-red-600">
                  <FrontCarIcon className="h-8 w-8" />
                </span>
                <span className="text-sm font-semibold text-gray-900 sm:text-base">
                  Vehicles de competició preparats.
                </span>
              </li>
              <li className="flex items-center gap-4 py-3">
                <span className="shrink-0 text-red-600">
                  <CrossedToolsIcon className="h-8 w-8" />
                </span>
                <span className="text-sm font-semibold text-gray-900 sm:text-base">
                  Assistència tècnica i mecànica integral.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 3. FRANJA NEGRA: ELS NOSTRES SERVEIS AMB SEPARADORS DIAGONALS VERMELLS */}
      <section className="bg-[#121316] py-10 text-white sm:py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[0.68fr_1fr_1fr_1fr] lg:items-stretch lg:gap-0 lg:px-8">
          {/* Títol esquerra */}
          <div className="flex flex-col justify-center lg:pr-6">
            <h2 className="font-display text-3xl font-black uppercase italic leading-[0.98] text-white sm:text-4xl">
              Els nostres
              <br />
              serveis
            </h2>
            <div className="mt-2.5 h-1.5 w-14 bg-red-600" />
          </div>

          {/* Servei 1: JUNIOR RACING PROMOCIÓ */}
          <div className="relative flex flex-col justify-between border-t border-white/10 pt-6 lg:border-t-0 lg:px-7 lg:pt-0">
            <span
              aria-hidden="true"
              className="hidden lg:block absolute left-0 inset-y-1 w-[3px] -skew-x-[18deg] bg-red-600"
            />
            <div>
              <div className="flex items-center gap-3">
                <span className="shrink-0 text-red-600">
                  <TrophyIcon className="h-9 w-9" />
                </span>
                <h3 className="font-display text-xl font-black uppercase italic leading-none text-white sm:text-2xl">
                  Junior Racing
                  <br />
                  Promoció
                </h3>
              </div>
              <p className="mt-2.5 text-sm leading-snug text-gray-300">
                Viu l&apos;experiència de la competició i fes els teus primers passos al ral·li.
              </p>
            </div>
            <Link
              href="/junior-racing-team/experiencia"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-yellow-400 px-4 py-2.5 font-display text-sm font-black uppercase tracking-wider text-gray-950 shadow transition hover:bg-yellow-300"
            >
              <span>Descobreix l&apos;experiència</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>

          {/* Servei 2: CESSIÓ DEL FORD FOCUS */}
          <div className="relative flex flex-col justify-between border-t border-white/10 pt-6 lg:border-t-0 lg:px-7 lg:pt-0">
            <span
              aria-hidden="true"
              className="hidden lg:block absolute left-0 inset-y-1 w-[3px] -skew-x-[18deg] bg-red-600"
            />
            <div>
              <div className="flex items-center gap-3">
                <span className="shrink-0 text-red-600">
                  <FrontCarIcon className="h-9 w-9" />
                </span>
                <h3 className="font-display text-xl font-black uppercase italic leading-none text-white sm:text-2xl">
                  Cessió del
                  <br />
                  Ford Focus
                </h3>
              </div>
              <p className="mt-2.5 text-sm leading-snug text-gray-300">
                Cessió del Ford Focus de competició amb assistència inclosa.
              </p>
            </div>
            <Link
              href="/junior-racing-team/ford-focus"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-yellow-400 px-4 py-2.5 font-display text-sm font-black uppercase tracking-wider text-gray-950 shadow transition hover:bg-yellow-300"
            >
              <span>Veure fitxa tècnica</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>

          {/* Servei 3: ASSISTÈNCIA TÈCNICA I MECÀNICA */}
          <div className="relative flex flex-col justify-between border-t border-white/10 pt-6 lg:border-t-0 lg:pl-7 lg:pt-0">
            <span
              aria-hidden="true"
              className="hidden lg:block absolute left-0 inset-y-1 w-[3px] -skew-x-[18deg] bg-red-600"
            />
            <div>
              <div className="flex items-center gap-3">
                <span className="shrink-0 text-red-600">
                  <CrossedToolsIcon className="h-9 w-9" />
                </span>
                <h3 className="font-display text-xl font-black uppercase italic leading-none text-white sm:text-2xl">
                  Assistència tècnica
                  <br />
                  i mecànica
                </h3>
              </div>
              <p className="mt-2.5 text-sm leading-snug text-gray-300">
                Suport tècnic i mecànic de vehicles particulars en competició.
              </p>
            </div>
            <Link
              href="/contacte?motiu=Assist%C3%A8ncia%20a%20particular"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-yellow-400 px-4 py-2.5 font-display text-sm font-black uppercase tracking-wider text-gray-950 shadow transition hover:bg-yellow-300"
            >
              <span>Sol·licita servei</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 4. BLOC INFERIOR: FORD FOCUS RETALLAT SOBRE BLANC + ESPECIALITATS + COM PODEM AJUDAR-TE? */}
      <section className="bg-white py-12 sm:py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.02fr_1.02fr_1.08fr] lg:items-center lg:px-8">
          {/* Esquerra: Ford Focus net sobre fons blanc amb línia diagonal vermella (sense caixa ni fons gris) */}
          <div className="relative flex items-center justify-center pl-4">
            <span
              aria-hidden="true"
              className="absolute left-1 inset-y-2 w-[3.5px] -skew-x-[18deg] bg-red-600"
            />
            <img
              src="/images/focus-cutout.png"
              alt="Ford Focus de competició VelociCAT Junior Racing Team"
              loading="lazy"
              decoding="async"
              className="w-full max-w-[360px] object-contain"
            />
          </div>

          {/* Centre: Especialitats del Ford Focus */}
          <div>
            <h2 className="font-display text-3xl font-black uppercase italic tracking-tight text-gray-950 sm:text-[2rem]">
              Ford Focus de competició
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-700 sm:text-base">
              Un vehicle versàtil, fiable i amb prestacions dissenyat per a diferents especialitats:
            </p>
            <ul className="mt-4 space-y-2">
              {["Rally sprint", "Promoció de Focus", "Pujades en costa"].map((specialty) => (
                <li
                  key={specialty}
                  className="flex items-center gap-3 rounded bg-gray-100 px-3.5 py-2 font-display text-lg font-extrabold italic text-gray-950"
                >
                  <CheckeredFlagIcon className="h-5 w-5 shrink-0" />
                  <span>{specialty}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Dreta: Targeta vermella COM PODEM AJUDAR-TE? */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-600 via-red-700 to-red-900 p-7 text-white shadow-xl">
            {/* Patró subtil de quadres a la cantonada inferior dreta */}
            <svg
              className="pointer-events-none absolute -bottom-1 -right-1 h-28 w-28 opacity-20"
              viewBox="0 0 80 80"
              fill="currentColor"
              aria-hidden="true"
            >
              <rect x="48" y="0" width="16" height="16" />
              <rect x="64" y="16" width="16" height="16" />
              <rect x="32" y="16" width="16" height="16" />
              <rect x="48" y="32" width="16" height="16" />
              <rect x="16" y="32" width="16" height="16" />
              <rect x="64" y="48" width="16" height="16" />
              <rect x="32" y="48" width="16" height="16" />
              <rect x="0" y="48" width="16" height="16" />
              <rect x="48" y="64" width="16" height="16" />
              <rect x="16" y="64" width="16" height="16" />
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
                <h2 className="font-display text-3xl font-black uppercase italic leading-none sm:text-[2rem]">
                  Com podem ajudar-te?
                </h2>
              </div>

              <p className="mt-3.5 text-sm leading-relaxed text-red-50/95 sm:text-base">
                Necessites més informació sobre els nostres serveis, disponibilitat o condicions? Estem aquí per ajudar-te.
              </p>

              <Link
                href="/contacte"
                className="mt-5 inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-yellow-400 px-6 py-3 font-display text-base font-black uppercase tracking-wider text-gray-950 shadow-md transition hover:bg-yellow-300"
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
