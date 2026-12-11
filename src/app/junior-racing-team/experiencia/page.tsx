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
            Viu l&apos;experiència dels teus primers passos al <span className="text-red-600">rally</span>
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
            En què consisteix l&apos;experiència Promoció Junior Team?
          </h2>
          <p className="mt-4 text-base leading-relaxed text-gray-700">
            Ets jove, vols iniciar-te en el món dels rallys amb pocs recursos i no saps com fer-ho? Nosaltres t&apos;ajudem!
          </p>
        </Reveal>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {[
            {
              step: "01",
              title: "Prova de selecció",
              desc: "Presenta't a la nostra prova de selecció per formar part d'una experiència en un circuit privat amb un cotxe de competició i amb un pilot professional com a instructor.",
            },
            {
              step: "02",
              title: "Selecció",
              desc: "Un cop finalitzada la prova de selecció i has estat el més ràpid i esportiu, adquireixes l'oportunitat de córrer una temporada del campionat de promoció de rally amb un cotxe preparat i un equip d'assistència a un preu MOLT competitiu.",
            },
            {
              step: "03",
              title: "Temporada de rallys",
              desc: "Fes-te al volant d'un Ford Focus 1.6 preparat per a rally per competir en el Campionat de Catalunya de Promoció amb tres proves d'asfalt i tres de terra i amb un equip d'assistència que et dona suport en totes elles.",
              highlight: "Tot això amb un preu fix de 600 € per carrera.",
            },
            {
              step: "04",
              title: "ANIMA'T!!!",
              desc: "Anima't a participar en aquesta divertida experiència en la que provaràs un cotxe de carreres i rebràs coneixements de conducció d'un vertader pilot de carreres. Intenta-ho i et podràs convertir en un vertader pilot de carreres!!",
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
                {item.highlight && (
                  <p className="mt-3 inline-block rounded-lg bg-yellow-400/25 px-3 py-1.5 text-sm font-black text-gray-950">
                    {item.highlight}
                  </p>
                )}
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
