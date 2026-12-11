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
                href="#qui-som"
                className="rounded-xl border-2 border-white/25 bg-white/5 px-6 py-3.5 text-sm font-black uppercase tracking-wide text-gray-200 transition hover:-translate-y-0.5 hover:border-white hover:text-white active:scale-[0.98]"
              >
                Qui som?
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

      {/* SECCIÓ QUI SOM? */}
      <section
        id="qui-som"
        className="scroll-mt-24 overflow-x-clip border-t-4 border-yellow-400 bg-white py-16 sm:py-24"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Reveal variant="up">
            <p className="font-display text-sm font-extrabold uppercase italic tracking-[.22em] text-red-600">
              VelociCAT
            </p>
            <h2 className="mt-1.5 font-display text-4xl font-black uppercase italic text-gray-950 sm:text-5xl">
              Qui som?
            </h2>
          </Reveal>
          <Reveal variant="line-x" delay={140} className="mt-3 h-1.5 w-20 bg-red-600" />

          <Reveal variant="up" delay={160} className="mt-8">
            <h3 className="font-display text-xl font-black uppercase italic tracking-tight text-gray-950 sm:text-2xl">
              QUÈ ÉS VELOCICAT?
            </h3>

            <div className="mt-5 space-y-4 text-base leading-relaxed text-gray-700 sm:text-lg">
              <p>
                És una Associació de règim general, inscrita al departament de Justícia de la Generalitat de Catalunya, que permet a persones a títol Individual o Jurídiques (entitats, associacions, clubs, escuderies, col·lectius, empreses, fundacions) associar-se per treballar conjuntament per la &quot;velocitat&quot; oberta a totes les disciplines esportives de l&apos;automobilisme a Catalunya.
              </p>

              <p>
                Amb una secció esportiva registrada a la Secretaria General de l&apos;Esport i a la{" "}
                <a
                  href="https://www.facebook.com/federacio.catalana.automobilisme.fca"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-red-600 underline decoration-red-600/40 underline-offset-4 transition hover:text-red-700 hover:decoration-red-700"
                >
                  Federació Catalana d&apos;Automobilisme
                </a>
                , que ens permet poder organitzar curses federades i de tipus social, entre els socis individuals i de totes les escuderies o clubs, associats a VELOCIcat.
              </p>

              <p>
                També permet unificar criteris organitzatius, treballar per compartir materials organitzatius i la recerca de patrocinadors globals o conjunts per totes les proves del campionat.
              </p>

              <p>
                La intenció és ser un espai de trobada de tota la gent que treballa per mantenir viva l&apos;esperit de la velocitat en les competicions esportives de motor a Catalunya.
              </p>
            </div>
          </Reveal>

          <Reveal variant="scale" delay={220} className="mt-8">
            <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border-l-4 border-red-600 bg-gray-950 p-6 text-white shadow-lg sm:flex-row sm:items-center sm:p-7">
              <p className="text-sm leading-relaxed text-gray-200 sm:text-base">
                Ja siguis una persona a títol individual com un club pots formar part de la família{" "}
                <strong className="font-bold text-yellow-400">VelociCat</strong>, posa&apos;t en contacte amb nosaltres via email{" "}
                <a
                  href="mailto:info@veloci.cat"
                  className="font-bold text-yellow-400 underline decoration-yellow-400/50 underline-offset-4 transition hover:text-yellow-300"
                >
                  info@veloci.cat
                </a>
              </p>
              <a
                href="mailto:info@veloci.cat"
                className="group inline-flex shrink-0 items-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 text-xs font-black uppercase tracking-wide text-red-700 shadow transition hover:bg-yellow-300 active:scale-[0.98]"
              >
                <span>info@veloci.cat</span>
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                >
                  &rarr;
                </span>
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </PageShell>
  );
}
