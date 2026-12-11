import { CSSProperties } from "react";
import Link from "next/link";
import PageShell from "../components/PageShell";
import Reveal from "../components/Reveal";

export const revalidate = 30;

export default async function Home() {
  return (
    <PageShell>
      {/* HERO PRINCIPAL CENTRAT VERTICALMENT I SENSE ESPAI BUIT EXCESSIU */}
      <section className="relative flex min-h-[calc(100svh-76px)] items-center overflow-hidden bg-gray-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_35%,rgba(220,38,38,.42),transparent_48%)]" />
        <div className="relative mx-auto grid w-full max-w-7xl gap-10 px-4 py-10 sm:px-6 sm:py-12 lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:py-14 lg:px-8">
          <div>
            <p
              style={{ "--vc-delay": "20ms" } as CSSProperties}
              className="vc-hero-left font-display text-sm font-extrabold uppercase italic tracking-[.28em] text-yellow-400 sm:text-base"
            >
              VELOCICAT JUNIOR TEAM
            </p>
            <h1 className="mt-3 font-display text-4xl font-black uppercase italic leading-[1.03] tracking-tight sm:text-5xl xl:text-[3.35rem]">
              <span
                style={{ "--vc-delay": "100ms" } as CSSProperties}
                className="vc-hero-up block text-white"
              >
                Vols convertir-te en pilot?
              </span>
              <span
                style={{ "--vc-delay": "200ms" } as CSSProperties}
                className="vc-hero-up mt-1 block text-[#e11d24]"
              >
                Nosaltres t&apos;ho posem fàcil!
              </span>
            </h1>

            <div
              style={{ "--vc-delay": "300ms" } as CSSProperties}
              className="vc-hero-up mt-8 flex flex-wrap gap-3.5 sm:gap-4"
            >
              <Link
                href="/junior-racing-team"
                className="rounded-xl bg-yellow-400 px-7 py-3.5 text-sm font-black uppercase tracking-wide text-red-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-yellow-300 active:scale-[0.98]"
              >
                Corre amb nosaltres
              </Link>
              <Link
                href="/rallys"
                className="rounded-xl border-2 border-white px-7 py-3.5 text-sm font-black uppercase tracking-wide text-white transition hover:-translate-y-0.5 hover:border-yellow-400 hover:text-yellow-400 active:scale-[0.98]"
              >
                Calendari
              </Link>
              <a
                href="#escuderia"
                className="rounded-xl border-2 border-white/25 bg-white/5 px-6 py-3.5 text-sm font-black uppercase tracking-wide text-gray-200 transition hover:-translate-y-0.5 hover:border-white hover:text-white active:scale-[0.98]"
              >
                L&apos;escuderia
              </a>
            </div>
          </div>

          {/* TARGETA DRETA: CORRE SOTA EL NOM DE VELOCICAT */}
          <div
            style={{ "--vc-delay": "200ms" } as CSSProperties}
            className="vc-hero-right rounded-3xl border-2 border-yellow-400/50 bg-white/5 p-6 shadow-2xl backdrop-blur sm:p-8"
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-red-600 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white">
              Escuderia oberta al talent
            </span>
            <h2 className="mt-4 font-display text-3xl font-black uppercase italic leading-tight sm:text-4xl">
              Corre sota el nom de <span className="text-yellow-400">VelociCAT</span>
            </h2>
            <p className="mt-3.5 text-sm leading-relaxed text-gray-300 sm:text-base">
              Per participar en ral·lis oficials necessites formar part d&apos;una escuderia. A VelociCAT t&apos;oferim competir sota el nostre nom —amb cotxe propi o mitjançant cessió del vehicle— per impulsar i donar visibilitat al talent de l&apos;esport.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold text-yellow-300">
              <span className="rounded-lg bg-white/10 px-3 py-1.5">Cobertura d&apos;escuderia</span>
              <span className="rounded-lg bg-white/10 px-3 py-1.5">Visibilitat web i Rally LIVE</span>
              <span className="rounded-lg bg-white/10 px-3 py-1.5">Vehicle propi o cessió</span>
            </div>
            <Link
              href="/contacte?motiu=Sol%C2%B7licitud%20d%27escuderia"
              className="group mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 px-6 py-3.5 text-sm font-black uppercase tracking-wide text-red-700 shadow transition hover:bg-yellow-300 active:scale-[0.98]"
            >
              <span>Descobreix com unir-te</span>
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-200 group-hover:translate-x-1"
              >
                &rarr;
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECCIÓ L'ESCUDERIA (ESPAI PREPARAT PER AL TEXT DEFINITIU) */}
      <section
        id="escuderia"
        className="scroll-mt-24 overflow-x-clip border-t-4 border-yellow-400 bg-white py-20 sm:py-28"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Reveal variant="up">
            <p className="font-display text-sm font-extrabold uppercase italic tracking-[.22em] text-red-600">
              VelociCAT Junior Team
            </p>
            <h2 className="mt-1.5 font-display text-4xl font-black uppercase italic text-gray-950 sm:text-5xl">
              L&apos;escuderia
            </h2>
          </Reveal>
          <Reveal variant="line-x" delay={140} className="mt-3 h-1.5 w-20 bg-red-600" />

          {/* AFEGEIX AQUÍ EL TEXT DEFINITIU SOBRE L'ESCUDERIA */}
          <div className="mt-8 min-h-[140px] space-y-4 text-lg leading-relaxed text-gray-700" />
        </div>
      </section>
    </PageShell>
  );
}
