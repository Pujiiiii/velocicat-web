import Link from "next/link";
import PageShell from "../components/PageShell";

export const revalidate = 30;

export default async function Home() {
  return (
    <PageShell>
      {/* HERO PRINCIPAL */}
      <section className="relative overflow-hidden bg-gray-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(220,38,38,.45),transparent_48%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-24 sm:px-6 lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:py-32 lg:px-8">
          <div>
            <p className="font-black uppercase tracking-[.35em] text-yellow-400 text-xs sm:text-sm">
              VELOCICAT JUNIOR TEAM
            </p>
            <h1 className="mt-5 text-5xl font-black uppercase italic leading-[1.02] sm:text-6xl md:text-7xl">
              Vols convertir-te en pilot?
              <br />
              <span className="text-red-600">Nosaltres t&apos;ho posem fàcil!</span>
            </h1>

            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="/junior-racing-team"
                className="rounded-xl bg-yellow-400 px-7 py-4 text-sm font-black uppercase text-red-700 shadow-lg transition hover:bg-yellow-300"
              >
                Corre amb nosaltres
              </Link>
              <Link
                href="/rallys"
                className="rounded-xl border-2 border-white px-7 py-4 text-sm font-black uppercase text-white transition hover:border-yellow-400 hover:text-yellow-400"
              >
                Calendari
              </Link>
              <a
                href="#escuderia"
                className="rounded-xl border-2 border-white/25 bg-white/5 px-6 py-4 text-sm font-black uppercase text-gray-200 transition hover:border-white hover:text-white"
              >
                L&apos;escuderia
              </a>
            </div>
          </div>

          {/* TARGETA DRETA: CORRE SOTA EL NOM DE VELOCICAT */}
          <div className="rounded-3xl border-2 border-yellow-400/50 bg-white/5 p-7 shadow-2xl backdrop-blur sm:p-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-red-600 px-3 py-1 text-xs font-black uppercase tracking-wider text-white">
              Escuderia oberta al talent
            </span>
            <h2 className="mt-4 text-3xl font-black uppercase italic leading-tight sm:text-4xl">
              Corre sota el nom de <span className="text-yellow-400">VelociCAT</span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-gray-300 sm:text-base">
              Per participar en ral·lis oficials necessites formar part d&apos;una escuderia. A VelociCAT t&apos;oferim competir sota el nostre nom —amb cotxe propi o mitjançant cessió del vehicle— per impulsar i donar visibilitat al talent de l&apos;esport.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold text-yellow-300">
              <span className="rounded-lg bg-white/10 px-3 py-1.5">Cobertura d&apos;escuderia</span>
              <span className="rounded-lg bg-white/10 px-3 py-1.5">Visibilitat web i Rally LIVE</span>
              <span className="rounded-lg bg-white/10 px-3 py-1.5">Vehicle propi o cessió</span>
            </div>
            <Link
              href="/contacte?motiu=Sol%C2%B7licitud%20d%27escuderia"
              className="mt-7 inline-flex w-full items-center justify-center rounded-xl bg-yellow-400 px-6 py-3.5 text-sm font-black uppercase text-red-700 shadow transition hover:bg-yellow-300"
            >
              Descobreix com unir-te &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* SECCIÓ L'ESCUDERIA (ESPACIO PREPARAT PER AL TEXT DEFINITIU) */}
      <section
        id="escuderia"
        className="scroll-mt-24 border-t-4 border-yellow-400 bg-white py-20 sm:py-28"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <p className="font-black uppercase tracking-[.25em] text-red-600 text-xs sm:text-sm">
            VelociCAT Junior Team
          </p>
          <h2 className="mt-2 text-4xl font-black uppercase italic text-gray-950 sm:text-5xl">
            L&apos;escuderia
          </h2>
          <div className="mt-4 h-1.5 w-20 bg-red-600" />

          {/* AFEGEIX AQUÍ EL TEXT DEFINITIU SOBRE L'ESCUDERIA */}
          <div className="mt-8 min-h-[140px] space-y-4 text-lg leading-relaxed text-gray-700" />
        </div>
      </section>
    </PageShell>
  );
}
