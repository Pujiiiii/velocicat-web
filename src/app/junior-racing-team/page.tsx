import { CSSProperties } from "react";
import type { Metadata } from "next";
import PageShell from "../../components/PageShell";
import Reveal from "../../components/Reveal";
import JuniorServicesStrip from "../../components/JuniorServicesStrip";
import FocusDriveSection from "../../components/FocusDriveSection";
import { supabase } from "../../utils/supabase";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Junior Team | VelociCAT Junior Team",
  description:
    "El Junior Team de VelociCAT és el programa de formació, desenvolupament, cessió del Ford Focus de competició i assistència tècnica per a nous pilots.",
  alternates: { canonical: "/junior-racing-team" },
  openGraph: {
    title: "Junior Team | Vols convertir-te en pilot?",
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
      {/* 1. BANNER SUPERIOR: FONS NEGRE ESQUERRA + FOCUS PANORÀMIC HD ENGANXAT A LA VORA DRETA */}
      <section className="relative overflow-hidden bg-[#0a0a0c] text-white">
        {/* Imatge panoràmica HD (1024x321) ancorada directament a la vora dreta de tota la pantalla (sense franja negra a la dreta en cap zoom) */}
        <div className="pointer-events-none absolute inset-y-0 right-0 h-full w-full overflow-hidden md:w-auto md:aspect-[1024/321]">
          <img
            src="/images/focus-banner.jpg?v=2"
            alt="Ford Focus VelociCAT Junior Team"
            className="vc-banner-settle h-full w-full object-cover object-[52%_center] md:object-center"
          />
          {/* Transició suau entre el fons negre i el mur de pedra, desplaçant-se conjuntament amb la foto */}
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

        <div className="relative z-10 mx-auto flex min-h-[215px] w-full max-w-7xl items-center px-4 py-8 sm:min-h-[235px] sm:px-6 lg:h-[245px] lg:px-8 xl:h-[265px] 2xl:h-[290px]">
          <div>
            <img
              src="/images/junior-team-logo.png"
              alt="Junior Team"
              style={{ "--vc-delay": "40ms" } as CSSProperties}
              className="vc-hero-left mb-2.5 h-11 w-auto object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] sm:h-14 lg:h-[3.75rem]"
            />
            <h1 className="font-display text-2xl font-black uppercase italic leading-[1.06] tracking-tight sm:text-4xl lg:text-[2.25rem] xl:text-[2.45rem] 2xl:text-[2.65rem]">
              <span
                style={{ "--vc-delay": "140ms" } as CSSProperties}
                className="vc-hero-up block text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]"
              >
                Vols convertir-te en pilot?
              </span>
              <span
                style={{ "--vc-delay": "240ms" } as CSSProperties}
                className="vc-hero-up block text-[#e11d24] drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]"
              >
                Nosaltres t&apos;ho posem fàcil!
              </span>
            </h1>
          </div>
        </div>
      </section>

      {/* 2. SECCIÓ BLANCA: QUI SOM? + PAU RIERA + EL TEU CAMÍ EN COMPETICIÓ */}
      <section className="overflow-x-clip bg-white py-10 sm:py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.02fr_0.96fr_1.08fr] lg:items-center lg:px-8">
          {/* Esquerra: QUI SOM? amb ratlla vermella curta sota el títol */}
          <Reveal variant="left">
            <h2 className="font-display text-2xl font-black uppercase italic tracking-tight text-gray-950 sm:text-[1.9rem]">
              Qui som?
            </h2>
            <Reveal variant="line-x" delay={140} className="mt-1.5 h-[3px] w-14 bg-[#dc2626]" />
            <p className="mt-4 text-[15px] leading-relaxed text-gray-800">
              El Junior Team de <strong className="font-bold text-gray-950">VelociCat</strong> és el nostre programa de formació, desenvolupament i suport per a nous pilots que volen iniciar-se i créixer en el món del ral·li, amb l&apos;acompanyament d&apos;un <strong className="font-bold text-gray-950">equip professional i tota l&apos;experiència de</strong> l&apos;escuderia en competició.
            </p>
          </Reveal>

          {/* Centre: Targeta PAU RIERA */}
          <Reveal variant="scale" delay={120} className="mx-auto w-full max-w-[330px]">
            <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gray-900 shadow-lg transition duration-300 hover:-translate-y-0.5 hover:shadow-xl">
              <div className="relative aspect-[16/10] w-full bg-gradient-to-br from-gray-800 via-gray-900 to-black">
                {pauPhoto ? (
                  <img
                    src={pauPhoto}
                    alt="Pau Riera - Responsable del Junior Team"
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
                    Responsable del Junior Team
                  </p>
                  <CheckeredCornerIcon className="h-3.5 w-6 shrink-0 opacity-90" />
                </div>
              </div>
            </div>
          </Reveal>

          {/* Dreta: EL TEU CAMÍ EN COMPETICIÓ AMB EL SUPORT DE VELOCICAT */}
          <div>
            <Reveal variant="right" delay={140}>
              <h2 className="font-display text-xl font-black uppercase italic leading-[1.12] text-gray-950 sm:text-[1.35rem]">
                El teu camí en competició
                <br />
                amb el suport de VelociCat
              </h2>
            </Reveal>
            <ul className="mt-3.5 divide-y divide-gray-200 border-y border-gray-200">
              <Reveal as="li" variant="up" delay={200} className="flex items-center gap-4 py-3">
                <img
                  src="/images/icons/icon-helmet.png"
                  alt=""
                  aria-hidden="true"
                  className="h-7 w-9 shrink-0 object-contain"
                />
                <span className="text-[15px] font-semibold text-gray-900">
                  Formació i promoció de nous pilots.
                </span>
              </Reveal>
              <Reveal as="li" variant="up" delay={290} className="flex items-center gap-4 py-3">
                <img
                  src="/images/icons/icon-car.png"
                  alt=""
                  aria-hidden="true"
                  className="h-7 w-9 shrink-0 object-contain"
                />
                <span className="text-[15px] font-semibold text-gray-900">
                  Vehicles de competició preparats.
                </span>
              </Reveal>
              <Reveal as="li" variant="up" delay={380} className="flex items-center gap-4 py-3">
                <img
                  src="/images/icons/icon-tools.png"
                  alt=""
                  aria-hidden="true"
                  className="h-8 w-9 shrink-0 object-contain"
                />
                <span className="text-[15px] font-semibold text-gray-900">
                  Assistència tècnica i mecànica integral.
                </span>
              </Reveal>
            </ul>
          </div>
        </div>
      </section>

      {/* 3. FRANJA NEGRA: ELS NOSTRES SERVEIS AMB APARICIÓ SEQÜENCIAL D'ESQUERRA A DRETA */}
      <JuniorServicesStrip />

      {/* 4. BLOC INFERIOR: FORD FOCUS CONDUINT DE DRETA A ESQUERRA + ESTELA DE CONTINGUT */}
      <FocusDriveSection />
    </PageShell>
  );
}
