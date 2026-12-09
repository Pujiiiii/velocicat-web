import Link from "next/link";
import { supabase } from "../utils/supabase";
import PageShell from "../components/PageShell";
import RallyCalendar from "../components/RallyCalendar";
import { splitTeamMembers } from "../utils/teamRoles";

export const revalidate = 30;

interface TeamMember {
  id: number;
  name: string;
  slug: string;
  number?: string | null;
  role?: string | null;
  bio?: string | null;
  photo_url?: string | null;
  championship?: string | null;
}

interface RallyResultRow {
  id: number;
  category?: string | null;
  category_position?: number | null;
  status?: string | null;
  rally_events?: { name?: string | null } | null;
  driver?: { name?: string | null } | null;
}

interface NewsRow {
  id: number;
  slug: string;
  title: string;
  category?: string | null;
  excerpt?: string | null;
}

interface SponsorRow {
  id: number;
  name: string;
  website_url?: string | null;
  logo_url?: string | null;
}

export default async function Home() {
  const [
    { data: cars },
    { data: events },
    { data: results },
    { count: totalResultsCount },
    { data: news },
    { data: allMembers },
    { data: profile },
    { data: sponsors },
    { data: bookings },
  ] = await Promise.all([
    supabase.from("rally_cars").select("*").order("model"),
    supabase.from("rally_events").select("*").order("start_date", { ascending: true }),
    supabase
      .from("rally_results")
      .select("*,rally_events(name),driver:drivers!driver_id(name),copilot:drivers!copilot_id(name)")
      .eq("published", true)
      .order("season", { ascending: false })
      .order("id", { ascending: false })
      .limit(3),
    supabase.from("rally_results").select("id", { count: "exact", head: true }).eq("published", true),
    supabase
      .from("news_posts")
      .select("*")
      .eq("published", true)
      .order("published_at", { ascending: false })
      .limit(3),
    supabase.from("drivers").select("*").eq("published", true).order("id", { ascending: true }),
    supabase.from("team_profile").select("*").limit(1).maybeSingle(),
    supabase.from("sponsors").select("*").eq("published", true).order("sort_order").limit(8),
    supabase.rpc("get_public_booking_status"),
  ]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const { owners, others } = splitTeamMembers((allMembers || []) as TeamMember[]);
  const typedResults = (results || []) as unknown as RallyResultRow[];
  const typedNews = (news || []) as unknown as NewsRow[];
  const typedSponsors = (sponsors || []) as unknown as SponsorRow[];

  const ownerGridClass =
    owners.length === 1
      ? "max-w-xl"
      : owners.length === 2
      ? "md:grid-cols-2"
      : owners.length === 3
      ? "md:grid-cols-3"
      : "md:grid-cols-2 lg:grid-cols-4";

  return (
    <PageShell>
      {/* HERO AMB DESTACAT DE "CORRE SOTA EL NOM DE VELOCICAT" */}
      <section className="relative overflow-hidden bg-gray-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(220,38,38,.45),transparent_45%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-24 sm:px-6 lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:py-28 lg:px-8">
          <div>
            <p className="font-black uppercase tracking-[.35em] text-yellow-400">
              VELOCICAT RACING TEAM
            </p>
            <h1 className="mt-5 text-6xl font-black uppercase italic leading-none md:text-8xl">
              Portem la passió
              <br />
              <span className="text-red-600">al límit.</span>
            </h1>
            <p className="mt-7 max-w-2xl text-xl text-gray-300">
              {profile?.tagline ||
                "Escuderia de rally, competició i vehicles preparats per devorar el crono."}
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="/uneix-te"
                className="rounded-xl bg-yellow-400 px-7 py-4 font-black uppercase text-red-700 shadow-lg transition hover:bg-yellow-300"
              >
                Corre amb nosaltres
              </Link>
              <a
                href="#calendari"
                className="rounded-xl border-2 border-white px-7 py-4 font-black uppercase transition hover:border-yellow-400 hover:text-yellow-400"
              >
                Calendari
              </a>
              <Link
                href="/escuderia"
                className="rounded-xl border-2 border-white/25 bg-white/5 px-6 py-4 font-black uppercase text-gray-200 transition hover:border-white hover:text-white"
              >
                L&apos;escuderia
              </Link>
            </div>
          </div>

          {/* TARGETA DESTACADA: CÓRRER SOTA EL NOM DE VELOCICAT */}
          <div className="rounded-3xl border-2 border-yellow-400/50 bg-white/5 p-7 shadow-2xl backdrop-blur sm:p-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-red-600 px-3 py-1 text-xs font-black uppercase tracking-wider text-white">
              Escuderia oberta al talent
            </span>
            <h2 className="mt-4 text-3xl font-black uppercase italic leading-tight sm:text-4xl">
              Corre sota el nom de <span className="text-yellow-400">VelociCAT</span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-gray-300 sm:text-base">
              Per participar en ral·lis oficials necessites formar part d&apos;una escuderia. A VelociCAT t&apos;oferim competir sota el nostre nom —amb cotxe propi o de lloguer— per impulsar i donar visibilitat al talent de l&apos;esport.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold text-yellow-300">
              <span className="rounded-lg bg-white/10 px-3 py-1.5">Cobertura d&apos;escuderia</span>
              <span className="rounded-lg bg-white/10 px-3 py-1.5">Visibilitat web i Rally LIVE</span>
              <span className="rounded-lg bg-white/10 px-3 py-1.5">Vehicle propi o lloguer</span>
            </div>
            <Link
              href="/uneix-te"
              className="mt-7 inline-flex w-full items-center justify-center rounded-xl bg-yellow-400 px-6 py-3.5 text-sm font-black uppercase text-red-700 shadow transition hover:bg-yellow-300"
            >
              Descobreix com unir-te &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* PROPIETARIS I DIRECCIÓ DE L'ESCUDERIA (PROTAGONISME PRINCIPAL) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-black uppercase tracking-[.25em] text-red-600 text-sm">
              Al capdavant del projecte
            </p>
            <h2 className="mt-2 text-4xl font-black uppercase italic text-gray-900 sm:text-5xl">
              Propietaris de l&apos;escuderia
            </h2>
            <p className="mt-3 max-w-2xl text-gray-600 font-medium">
              Les persones que impulsen, dirigeixen i fan créixer VelociCAT Racing Team cada temporada.
            </p>
          </div>
          <Link
            href="/escuderia"
            className="rounded-xl bg-gray-950 px-5 py-3 text-xs font-black uppercase text-yellow-400 transition hover:bg-red-600 hover:text-white"
          >
            Coneix l&apos;escuderia &rarr;
          </Link>
        </div>

        {owners.length > 0 ? (
          <div className={`mt-10 grid gap-8 ${ownerGridClass}`}>
            {owners.map((owner) => (
              <article
                key={owner.id}
                className="group overflow-hidden rounded-3xl border-2 border-gray-900 bg-gray-950 text-white shadow-xl transition hover:-translate-y-1 hover:border-yellow-400"
              >
                {owner.photo_url ? (
                  <img
                    src={owner.photo_url}
                    alt={owner.name}
                    loading="lazy"
                    decoding="async"
                    className="h-80 w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-64 items-center justify-center bg-gradient-to-br from-gray-800 to-gray-950 text-5xl font-black italic text-yellow-400/80">
                    VELOCICAT
                  </div>
                )}
                <div className="p-7">
                  <span className="inline-block rounded bg-yellow-400 px-2.5 py-1 text-xs font-black uppercase text-red-800">
                    {owner.role || "Propietari"}
                  </span>
                  <h3 className="mt-3 text-3xl font-black uppercase italic text-white">
                    {owner.name}
                  </h3>
                  {owner.bio && (
                    <p className="mt-3 text-sm leading-relaxed text-gray-300 line-clamp-4">
                      {owner.bio}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-3xl border-2 border-gray-900 bg-gray-950 p-8 text-white shadow-xl sm:p-10">
            <div className="grid gap-8 lg:grid-cols-[1.3fr_.7fr] lg:items-center">
              <div>
                <span className="inline-block rounded bg-yellow-400 px-3 py-1 text-xs font-black uppercase text-red-800">
                  Direcció VelociCAT
                </span>
                <h3 className="mt-4 text-3xl font-black uppercase italic">
                  {profile?.name || "VelociCAT Racing Team"}
                </h3>
                <p className="mt-4 text-base leading-relaxed text-gray-300 whitespace-pre-line">
                  {profile?.story ||
                    "Escuderia impulsada per apassionats del ral·li compromesos amb la preparació rigorosa de vehicles i el suport directe a nous talents del motor."}
                </p>
              </div>
              <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-6">
                <p className="text-xs font-black uppercase tracking-wider text-yellow-400">
                  La nostra missió
                </p>
                <p className="text-sm text-gray-300">
                  Apropar la competició federada als pilots, cuidar cada detall tècnic de la flota i donar projecció al talent del nostre esport.
                </p>
                <Link
                  href="/escuderia"
                  className="mt-2 inline-block text-xs font-black uppercase text-yellow-400 underline hover:text-white"
                >
                  Veure la història completa &rarr;
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ESTADÍSTIQUES COMPACTES I ACCÉS SECUNDARI A PILOTS/EQUIP */}
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          <Stat n={String(cars?.length || 0)} t="Vehicles a la flota" />
          <Stat n={String(events?.length || 0)} t="Proves al calendari" />
          <Stat n={String(totalResultsCount ?? typedResults.length)} t="Resultats oficials" />
        </div>

        {others.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-gray-50 px-6 py-4">
            <p className="text-sm font-bold text-gray-700">
              També competeixen i treballen amb l&apos;escuderia{" "}
              <span className="font-black text-gray-950">
                {others.length} {others.length === 1 ? "membre esportiu" : "membres esportius"}
              </span>{" "}
              (pilots, copilots i assistència).
            </p>
            <Link
              href="/pilots"
              className="text-xs font-black uppercase text-red-600 hover:underline"
            >
              Veure pilots i equip &rarr;
            </Link>
          </div>
        )}
      </section>

      {/* CALENDARI MENSUAL INTERACTIU DE RALLYS */}
      <RallyCalendar
        events={events || []}
        cars={cars || []}
        bookings={bookings || []}
        todayIso={todayIso}
        sectionId="calendari"
      />

      {/* ÚLTIMS RESULTATS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <p className="font-black uppercase text-red-600">Competició</p>
            <h2 className="mt-2 text-4xl font-black italic uppercase">
              Últims resultats
            </h2>
          </div>
          <Link href="/resultats" className="font-black uppercase hover:text-red-600 transition">
            Tots &rarr;
          </Link>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {typedResults.length ? (
            typedResults.map((r) => (
              <div key={r.id} className="rounded-2xl bg-gray-950 p-6 text-white shadow-lg">
                <p className="text-sm font-black text-yellow-400">
                  {r.rally_events?.name || "Rally"}
                </p>
                <h3 className="mt-2 text-2xl font-black italic">
                  {r.driver?.name || "VelociCAT"}
                </h3>
                <p className="mt-5 text-3xl font-black">
                  {r.status === "dnf"
                    ? "DNF"
                    : r.status === "dsq"
                    ? "DSQ"
                    : r.status === "dns"
                    ? "DNS"
                    : r.category_position
                    ? "P" + r.category_position
                    : "—"}
                </p>
                <p className="text-gray-400">{r.category || "Classificació"}</p>
              </div>
            ))
          ) : (
            <p className="text-gray-500">Afegeix resultats des del panell d&apos;administració.</p>
          )}
        </div>
      </section>

      {/* ÚLTIMES NOTÍCIES */}
      <section className="bg-gray-950 py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-black uppercase text-yellow-400">Actualitat</p>
              <h2 className="mt-2 text-4xl font-black italic uppercase">
                Últimes notícies
              </h2>
            </div>
            <Link href="/noticies" className="font-black uppercase hover:text-yellow-400 transition">
              Totes &rarr;
            </Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {typedNews.length ? (
              typedNews.map((n) => (
                <Link
                  href={"/noticies/" + n.slug}
                  key={n.id}
                  className="rounded-2xl bg-white/5 p-6 transition hover:bg-white/10"
                >
                  <p className="text-xs font-black uppercase text-yellow-400">
                    {n.category}
                  </p>
                  <h3 className="mt-2 text-2xl font-black italic">{n.title}</h3>
                  <p className="mt-3 text-gray-400">{n.excerpt}</p>
                </Link>
              ))
            ) : (
              <p className="text-gray-500">Les notícies de l&apos;equip apareixeran aquí.</p>
            )}
          </div>
        </div>
      </section>

      {/* PATROCINADORS */}
      {typedSponsors.length > 0 && (
        <section className="border-t py-14">
          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <p className="font-black uppercase text-gray-500">Amb el suport de</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-10">
              {typedSponsors.map((s) => (
                <a
                  key={s.id}
                  href={s.website_url || "#"}
                  target="_blank"
                  rel="noreferrer"
                >
                  {s.logo_url ? (
                    <img
                      src={s.logo_url}
                      alt={s.name}
                      loading="lazy"
                      decoding="async"
                      className="h-14 max-w-40 object-contain grayscale transition hover:grayscale-0"
                    />
                  ) : (
                    <b>{s.name}</b>
                  )}
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </PageShell>
  );
}

function Stat({ n, t }: { n: string; t: string }) {
  return (
    <div className="rounded-2xl border-2 border-gray-100 bg-white p-7 shadow-xs">
      <div className="text-5xl font-black text-red-600">{n}</div>
      <p className="mt-2 font-black uppercase text-gray-500">{t}</p>
    </div>
  );
}
