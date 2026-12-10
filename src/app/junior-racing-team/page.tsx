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

/* Icones extretes directament de les captures del client (reconstruïdes en alta resolució) */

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
      {/* 1. BANNER SUPERIOR FIDEL A LA CAPTURA: FONS NEGRE ESQUERRA + FOCUS PANORÀMIC HD A LA DRETA */}
      <section className="relative overflow-hidden bg-[#0a0a0c] text-white">
        <div className="relative mx-auto flex min-h-[215px] max-w-[1440px] items-center overflow-hidden sm:min-h-[235px] lg:h-[255px] xl:h-[280px]">
          {/* Imatge panoràmica HD (1024x321) ancorada a la dreta sense retallar sostre ni rodes */}
          <div className="pointer-events-none absolute inset-y-0 right-0 h-full w-full md:w-auto md:aspect-[1024/321]">
            <img
              src="/images/focus-banner.jpg"
              alt="Ford Focus VelociCAT Junior Racing Team"
              className="h-full w-full object-cover object-[52%_center] md:object-center"
            />
            {/* Degradat suau només a la vora esquerra perquè el mur de pedra surti net darrere del text i el cotxe quedi 100% nítid */}
            <div
              className="absolute inset-0 hidden md:block"
              style={{
                background:
                  "linear-gradient(90deg, #0a0a0c 0%, rgba(10,10,12,0.88) 10%, rgba(10,10,12,0.28) 22%, rgba(10,10,12,0) 34%)",
              }}
            />
            <div
              className="absolute inset-0 md:hidden"
              style={{
                background:
                  "linear-gradient(90deg, rgba(10,10,12,0.88) 0%, rgba(10,10,12,0.56) 52%, rgba(10,10,12,0.16) 100%)",
              }}
            />
          </div>

          <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <p className="font-display text-xs font-black uppercase italic tracking-[.16em] text-[#fde012] sm:text-sm">
              Junior Racing Team
            </p>
            <h1 className="mt-1 font-display text-2xl font-black uppercase italic leading-[1.06] tracking-tight sm:text-4xl lg:text-[2.45rem] xl:text-[2.7rem]">
              <span className="block text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
                Vols convertir-te en pilot?
              </span>
              <span className="block text-[#e11d24] drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
                Nosaltres t&apos;ho posem fàcil!
              </span>
            </h1>
          </div>
        </div>
      </section>

      {/* 2. SECCIÓ BLANCA: QUI SOM? + PAU RIERA + EL TEU CAMÍ EN COMPETICIÓ */}
      <section className="bg-white py-10 sm:py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.02fr_0.96fr_1.08fr] lg:items-center lg:px-8">
          {/* Esquerra: QUI SOM? amb ratlla vermella curta sota el títol */}
          <div>
            <h2 className="font-display text-2xl font-black uppercase italic tracking-tight text-gray-950 sm:text-[1.9rem]">
              Qui som?
            </h2>
            <div className="mt-1.5 h-[3px] w-14 bg-[#dc2626]" />
            <p className="mt-4 text-[15px] leading-relaxed text-gray-800">
              El Junior Racing Team de <strong className="font-bold text-gray-950">VelociCat</strong> és el nostre programa de formació, desenvolupament i suport per a nous pilots que volen iniciar-se i créixer en el món del ral·li, amb l&apos;acompanyament d&apos;un <strong className="font-bold text-gray-950">equip professional i tota l&apos;experiència de</strong> l&apos;escuderia en competició.
            </p>
          </div>

          {/* Centre: Targeta PAU RIERA */}
          <div className="mx-auto w-full max-w-[330px]">
            <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gray-900 shadow-lg">
              <div className="relative aspect-[16/10] w-full bg-gradient-to-br from-gray-800 via-gray-900 to-black">
                {pauPhoto ? (
                  <img
                    src={pauPhoto}
                    alt="Pau Riera - Responsable del Junior Racing Team"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-5 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-yellow-400/50 bg-white/5">
                      <img
                        src="/images/icons/icon-helmet.png"
                        alt=""
                        aria-hidden="true"
                        className="h-9 w-9 object-contain"
                      />
                    </div>
                    <span className="mt-2.5 rounded-full border border-white/15 bg-white/5 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                      Foto pendent
                    </span>
                  </div>
                )}
              </div>

              <div className="relative">
                <div className="bg-[#dc2626] px-4 py-1">
                  <p className="font-display text-lg font-black uppercase italic tracking-wide text-white">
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
            <h2 className="font-display text-xl font-black uppercase italic leading-[1.12] text-gray-950 sm:text-[1.35rem]">
              El teu camí en competició
              <br />
              amb el suport de VelociCat
            </h2>
            <ul className="mt-3.5 divide-y divide-gray-200 border-y border-gray-200">
              <li className="flex items-center gap-4 py-3">
                <img
                  src="/images/icons/icon-helmet.png"
                  alt=""
                  aria-hidden="true"
                  className="h-7 w-9 shrink-0 object-contain"
                />
                <span className="text-[15px] font-semibold text-gray-900">
                  Formació i promoció de nous pilots.
                </span>
              </li>
              <li className="flex items-center gap-4 py-3">
                <img
                  src="/images/icons/icon-car.png"
                  alt=""
                  aria-hidden="true"
                  className="h-7 w-9 shrink-0 object-contain"
                />
                <span className="text-[15px] font-semibold text-gray-900">
                  Vehicles de competició preparats.
                </span>
              </li>
              <li className="flex items-center gap-4 py-3">
                <img
                  src="/images/icons/icon-tools.png"
                  alt=""
                  aria-hidden="true"
                  className="h-8 w-9 shrink-0 object-contain"
                />
                <span className="text-[15px] font-semibold text-gray-900">
                  Assistència tècnica i mecànica integral.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 3. FRANJA NEGRA: ELS NOSTRES SERVEIS FIDEL 1:1 A LA CAPTURA */}
      <section className="bg-[#141517] py-7 text-white sm:py-8">
        <div className="mx-auto grid max-w-7xl gap-7 px-4 sm:px-6 lg:grid-cols-[0.68fr_1fr_1fr_1fr] lg:items-stretch lg:gap-0 lg:px-8">
          {/* Títol esquerra (cursiva + barra vermella) */}
          <div className="flex flex-col justify-center lg:pr-6">
            <h2 className="font-display text-2xl font-black uppercase italic leading-[1.05] text-white sm:text-[1.8rem]">
              Els nostres
              <br />
              serveis
            </h2>
            <div className="mt-2 h-[3px] w-14 bg-[#dc2626]" />
          </div>

          {/* Servei 1: JUNIOR RACING PROMOCIÓ (títol recte, NO cursiva) */}
          <div className="relative flex flex-col justify-between border-t border-white/10 pt-5 lg:border-t-0 lg:px-7 lg:pt-0">
            <span
              aria-hidden="true"
              className="hidden lg:block absolute left-0 -inset-y-1 w-[3px] -skew-x-[18deg] bg-[#dc2626]"
            />
            <div>
              <div className="flex items-center gap-3">
                <img
                  src="/images/icons/icon-trophy.png"
                  alt=""
                  aria-hidden="true"
                  className="h-9 w-9 shrink-0 object-contain"
                />
                <h3 className="font-display text-base font-extrabold uppercase leading-tight text-white sm:text-[1.08rem]">
                  Junior Racing
                  <br />
                  Promoció
                </h3>
              </div>
              <p className="mt-2 text-[13px] leading-snug text-gray-200">
                Viu l&apos;experiència de la competició i fes els teus primers passos al ral·li.
              </p>
            </div>
            <div className="mt-3.5">
              <Link
                href="/junior-racing-team/experiencia"
                className="inline-flex w-full max-w-[245px] items-center justify-center gap-2 rounded-md bg-[#fde012] px-4 py-2 font-display text-xs font-extrabold uppercase tracking-wide text-gray-950 shadow transition hover:bg-yellow-300"
              >
                <span>Descobreix l&apos;experiència</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>

          {/* Servei 2: CESSIÓ DEL FORD FOCUS (títol recte, NO cursiva) */}
          <div className="relative flex flex-col justify-between border-t border-white/10 pt-5 lg:border-t-0 lg:px-7 lg:pt-0">
            <span
              aria-hidden="true"
              className="hidden lg:block absolute left-0 -inset-y-1 w-[3px] -skew-x-[18deg] bg-[#dc2626]"
            />
            <div>
              <div className="flex items-center gap-3">
                <img
                  src="/images/icons/icon-car-dark.png"
                  alt=""
                  aria-hidden="true"
                  className="h-8 w-10 shrink-0 object-contain"
                />
                <h3 className="font-display text-base font-extrabold uppercase leading-tight text-white sm:text-[1.08rem]">
                  Cessió del
                  <br />
                  Ford Focus
                </h3>
              </div>
              <p className="mt-2 text-[13px] leading-snug text-gray-200">
                Cessió del Ford Focus de competició amb assistència inclosa.
              </p>
            </div>
            <div className="mt-3.5">
              <Link
                href="/junior-racing-team/ford-focus"
                className="inline-flex w-full max-w-[245px] items-center justify-center gap-2 rounded-md bg-[#fde012] px-4 py-2 font-display text-xs font-extrabold uppercase tracking-wide text-gray-950 shadow transition hover:bg-yellow-300"
              >
                <span>Veure fitxa tècnica</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>

          {/* Servei 3: ASSISTÈNCIA TÈCNICA I MECÀNICA (títol recte, NO cursiva) */}
          <div className="relative flex flex-col justify-between border-t border-white/10 pt-5 lg:border-t-0 lg:pl-7 lg:pt-0">
            <span
              aria-hidden="true"
              className="hidden lg:block absolute left-0 -inset-y-1 w-[3px] -skew-x-[18deg] bg-[#dc2626]"
            />
            <div>
              <div className="flex items-center gap-3">
                <img
                  src="/images/icons/icon-wrenches.png"
                  alt=""
                  aria-hidden="true"
                  className="h-8 w-9 shrink-0 object-contain"
                />
                <h3 className="font-display text-base font-extrabold uppercase leading-tight text-white sm:text-[1.08rem]">
                  Assistència tècnica
                  <br />
                  i mecànica
                </h3>
              </div>
              <p className="mt-2 text-[13px] leading-snug text-gray-200">
                Suport tècnic i mecànic de vehicles particulars en competició.
              </p>
            </div>
            <div className="mt-3.5">
              <Link
                href="/contacte?motiu=Assist%C3%A8ncia%20a%20particular"
                className="inline-flex w-full max-w-[245px] items-center justify-center gap-2 rounded-md bg-[#fde012] px-4 py-2 font-display text-xs font-extrabold uppercase tracking-wide text-gray-950 shadow transition hover:bg-yellow-300"
              >
                <span>Sol·licita servei</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. BLOC INFERIOR: FORD FOCUS HD SOBRE BLANC + ESPECIALITATS + COM PODEM AJUDAR-TE? */}
      <section className="bg-white py-10 sm:py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.02fr_1.02fr_1.08fr] lg:items-center lg:px-8">
          {/* Esquerra: línia diagonal vermella + Ford Focus HD amb pols sobre blanc pur */}
          <div className="relative flex items-center justify-center pl-4">
            <span
              aria-hidden="true"
              className="absolute left-1.5 inset-y-2 w-[3.5px] -skew-x-[18deg] bg-gradient-to-b from-[#dc2626] via-[#dc2626] to-transparent"
            />
            <img
              src="/images/focus-cutout.jpg"
              alt="Ford Focus de competició VelociCAT Junior Racing Team"
              loading="lazy"
              decoding="async"
              className="w-full max-w-[440px] object-contain"
            />
          </div>

          {/* Centre: FORD FOCUS DE COMPETICIÓ (amb ratlla vermella curta + files rectes) */}
          <div>
            <h2 className="font-display text-2xl font-black uppercase italic tracking-tight text-gray-950 sm:text-[1.65rem]">
              Ford Focus de competició
            </h2>
            <div className="mt-1.5 h-[3px] w-14 bg-[#dc2626]" />
            <p className="mt-3 text-[15px] leading-snug text-gray-800">
              Un vehicle versàtil, fiable i amb prestacions dissenyat per a diferents especialitats:
            </p>
            <ul className="mt-3.5 space-y-1.5">
              {["Rally sprint", "Promoció de Focus", "Pujades en costa"].map((specialty) => (
                <li
                  key={specialty}
                  className="flex items-center gap-3 rounded-sm bg-gradient-to-r from-gray-100 via-gray-100 to-gray-50/30 px-3.5 py-2 text-[15px] font-bold text-gray-950"
                >
                  <img
                    src="/images/icons/icon-flag.png"
                    alt=""
                    aria-hidden="true"
                    className="h-5 w-6 shrink-0 object-contain"
                  />
                  <span>{specialty}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Dreta: Targeta vermella COM PODEM AJUDAR-TE? */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#d91a21] via-[#b81219] to-[#870a10] p-7 text-white shadow-xl">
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
                <h2 className="font-display text-2xl font-black uppercase italic leading-none sm:text-[1.7rem]">
                  Com podem ajudar-te?
                </h2>
              </div>

              <p className="mt-3.5 text-sm leading-relaxed text-red-50/95 sm:text-[15px]">
                Necessites més informació sobre els nostres serveis, disponibilitat o condicions? Estem aquí per ajudar-te.
              </p>

              <Link
                href="/contacte"
                className="mt-5 inline-flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#fde012] px-6 py-3 font-display text-xs sm:text-sm font-extrabold uppercase tracking-wide text-gray-950 shadow-md transition hover:bg-yellow-300"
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
