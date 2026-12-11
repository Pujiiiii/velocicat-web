import { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "../../../components/PageShell";
import Reveal from "../../../components/Reveal";

export const metadata: Metadata = {
  title: "Experiència Junior Team Promoció | VelociCAT Junior Team",
  description:
    "Descobreix en què consisteix l'experiència d'iniciació a la competició del programa Junior Team Promoció de VelociCAT Junior Team.",
  robots: { index: false, follow: true },
};

export default function ExperienciaJuniorPage() {
  return (
    <PageShell>
      {/* HERO */}
      <section className="relative overflow-hidden bg-gray-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(220,38,38,.4),transparent_50%)]" />
        <div className="relative mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <Link
            href="/junior-racing-team"
            style={{ "--vc-delay": "0ms" } as CSSProperties}
            className="vc-hero-left inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-black uppercase text-yellow-400 transition hover:border-yellow-400 hover:bg-white/10 active:scale-[0.98]"
          >
            &larr; Tornar a Junior Team
          </Link>

          <div
            style={{ "--vc-delay": "80ms" } as CSSProperties}
            className="vc-hero-up mt-8 flex flex-wrap items-center gap-3"
          >
            <img
              src="/images/junior-team-logo.png"
              alt="Junior Team"
              className="h-8 w-auto object-contain sm:h-9"
            />
            <p className="text-xs font-black uppercase italic tracking-[.22em] text-yellow-400 sm:text-sm">
              Promoció · Iniciació a la competició
            </p>
          </div>
          <h1
            style={{ "--vc-delay": "160ms" } as CSSProperties}
            className="vc-hero-up mt-3 text-4xl font-black uppercase italic leading-tight sm:text-6xl"
          >
            Viu l&apos;experiència dels teus primers passos al <span className="text-red-600">ral·li</span>
          </h1>
          <p
            style={{ "--vc-delay": "240ms" } as CSSProperties}
            className="vc-hero-up mt-5 max-w-3xl text-base leading-relaxed text-gray-300 sm:text-lg"
          >
            El programa <strong className="text-white">Junior Team Promoció</strong> està pensat per a pilots que volen debutar o guanyar experiència real en competició oficial amb seguretat, estructura i el suport directe de l&apos;equip VelociCAT Junior Team.
          </p>
        </div>
      </section>

      {/* QUÈ INCLOU L'EXPERIÈNCIA */}
      <section className="mx-auto max-w-5xl overflow-x-clip px-4 py-16 sm:px-6 lg:px-8">
        <Reveal variant="up" className="max-w-3xl">
          <p className="text-xs font-black uppercase tracking-[.25em] text-red-600">
            Com funciona el programa
          </p>
          <h2 className="mt-2 text-3xl font-black uppercase italic text-gray-950 sm:text-4xl">
            En què consisteix aquesta experiència?
          </h2>
          <p className="mt-4 text-base leading-relaxed text-gray-700">
            T&apos;acompanyem des de la preparació prèvia fins a l&apos;arribada al parc tancat perquè només t&apos;hagis de centrar en aprendre, gaudir del crono i créixer com a pilot.
          </p>
        </Reveal>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {[
            {
              step: "01",
              title: "Assessorament i iniciació pas a pas",
              desc: "T'orientem amb tots els tràmits de llicència, inscripció sota l'escuderia, verificacions administratives i tècniques, notes i funcionament d'una prova oficial.",
            },
            {
              step: "02",
              title: "Vehicle preparat i segur",
              desc: "Competeixes amb el nostre Ford Focus de competició revisat al detall sota normativa vigent, ideal per aprendre a treure el màxim rendiment amb fiabilitat.",
            },
            {
              step: "03",
              title: "Assistència tècnica i mecànica inclosa",
              desc: "L'equip de mecànics i el responsable del Junior Team (Pau Riera) t'acompanyen al parc d'assistència durant tota la jornada per cuidar el cotxe i resoldre qualsevol imprevist.",
            },
            {
              step: "04",
              title: "Seguiment i evolució esportiva",
              desc: "Anàlisi de sensacions, consells de pilotatge entre trams i una base sòlida per fer el salt progressiu a rally-sprints, pujades en costa i la Promoció de Focus.",
            },
          ].map((item, idx) => (
            <Reveal key={item.step} variant="up" delay={idx * 100}>
              <div className="h-full rounded-2xl border-2 border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-yellow-400 hover:shadow-md">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gray-950 font-black italic text-yellow-400">
                  {item.step}
                </span>
                <h3 className="mt-4 text-xl font-black uppercase italic text-gray-950">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{item.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* CTA FINAL + TORNAR ENRERE */}
        <Reveal variant="scale" delay={100}>
          <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-3xl bg-gray-950 p-8 text-white shadow-xl md:flex-row md:items-center">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-yellow-400">
                Preparat per començar?
              </p>
              <h3 className="mt-2 text-2xl font-black uppercase italic sm:text-3xl">
                Demana informació sobre Junior Team Promoció
              </h3>
              <p className="mt-2 text-sm text-gray-300">
                Explica&apos;ns quines proves t&apos;agradaria fer i t&apos;enviarem totes les condicions sense compromís.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/contacte?motiu=Junior%20Team%20promoci%C3%B3"
                className="group inline-flex items-center gap-1.5 rounded-xl bg-yellow-400 px-6 py-3.5 text-xs font-black uppercase text-gray-950 shadow transition hover:bg-yellow-300 active:scale-[0.98]"
              >
                <span>Sol·licitar informació</span>
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                >
                  &rarr;
                </span>
              </Link>
              <Link
                href="/junior-racing-team"
                className="rounded-xl border border-white/25 px-5 py-3.5 text-xs font-black uppercase text-white transition hover:border-yellow-400 hover:text-yellow-400 active:scale-[0.98]"
              >
                &larr; Tornar enrere
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </PageShell>
  );
}
