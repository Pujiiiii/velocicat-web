import { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../components/PageShell";
import LaurelBadge from "../../../components/LaurelBadge";
import Reveal from "../../../components/Reveal";
import { supabase } from "../../../utils/supabase";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

interface OwnedCarRow {
  id: number;
  model: string;
  fia_group?: string | null;
  photos?: string[] | null;
  ownership?: string | null;
}

interface PilotResultRow {
  id: number;
  season: number;
  category?: string | null;
  overall_position?: number | null;
  category_position?: number | null;
  status?: string | null;
  time?: string | null;
  gap?: string | null;
  summary?: string | null;
  rally_events?: { name?: string | null; event_type?: string | null } | null;
  rally_cars?: { model?: string | null } | null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { data: driver } = await supabase
    .from("drivers")
    .select("name,number,role,bio,photo_url,championship")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();

  if (!driver) return { title: "Pilot no trobat" };

  const description = driver.bio || `${driver.name}, ${driver.role} de VelociCAT Junior Team.`;
  return {
    title: `${driver.name} | Pilot`,
    description,
    alternates: { canonical: `/pilots/${slug}` },
    openGraph: {
      type: "profile",
      title: `${driver.name} | VelociCAT Junior Team`,
      description,
      images: driver.photo_url ? [{ url: driver.photo_url, alt: driver.name }] : undefined,
    },
    twitter: {
      card: driver.photo_url ? "summary_large_image" : "summary",
      title: `${driver.name} | VelociCAT Junior Team`,
      description,
      images: driver.photo_url ? [driver.photo_url] : undefined,
    },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const { data: p } = await supabase
    .from("drivers")
    .select("*")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();

  if (!p) notFound();

  // Recollir tots els IDs de vehicles en propietat (suportant 1 o múltiples vehicles)
  const ownedIdsSet = new Set<number>();
  if (typeof p.car_id === "number" && Number.isInteger(p.car_id)) {
    ownedIdsSet.add(p.car_id);
  }
  if (Array.isArray(p.owned_car_ids)) {
    for (const rawId of p.owned_car_ids) {
      const n = Number(rawId);
      if (Number.isInteger(n) && n > 0) ownedIdsSet.add(n);
    }
  }
  const ownedIds = Array.from(ownedIdsSet);

  const [resultsRes, ownedCarsRes] = await Promise.all([
    supabase
      .from("rally_results")
      .select("*,rally_events(name,event_type),rally_cars(model)")
      .or(`driver_id.eq.${p.id},copilot_id.eq.${p.id}`)
      .eq("published", true)
      .order("season", { ascending: false })
      .order("id", { ascending: false }),
    ownedIds.length > 0
      ? supabase.from("rally_cars").select("id,model,fia_group,photos,ownership").in("id", ownedIds).order("model")
      : Promise.resolve({ data: [] as OwnedCarRow[] }),
  ]);

  const results = (resultsRes.data || []) as unknown as PilotResultRow[];
  const ownedCars = (ownedCarsRes.data || []) as OwnedCarRow[];

  return (
    <PageShell>
      {/* CAPÇALERA DEL PILOT */}
      <section className="overflow-hidden bg-gray-950 text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <Link
            href="/pilots"
            style={{ "--vc-delay": "0ms" } as CSSProperties}
            className="vc-hero-left mb-8 inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-black uppercase text-yellow-400 transition hover:border-yellow-400 hover:bg-white/10 active:scale-[0.98]"
          >
            &larr; Tornar a pilots
          </Link>

          <div className="grid gap-10 md:grid-cols-2 md:items-center">
            <div style={{ "--vc-delay": "80ms" } as CSSProperties} className="vc-hero-left">
              {p.photo_url ? (
                <img
                  src={p.photo_url}
                  alt={p.name}
                  className="h-[360px] sm:h-[420px] w-full rounded-2xl object-cover object-top shadow-xl"
                />
              ) : (
                <div className="flex h-[320px] sm:h-[420px] items-center justify-center rounded-2xl bg-gray-800 text-8xl font-black text-yellow-400">
                  #{p.number || "—"}
                </div>
              )}
            </div>
            <div style={{ "--vc-delay": "150ms" } as CSSProperties} className="vc-hero-right">
              <p className="font-black uppercase tracking-wider text-yellow-400">
                {p.number ? `#${p.number} · ` : ""}
                {p.role || "Pilot"}
              </p>
              <h1 className="mt-3 text-4xl font-black italic uppercase sm:text-5xl">{p.name}</h1>
              {p.bio && <p className="mt-5 text-lg leading-relaxed text-gray-300">{p.bio}</p>}
              {p.championship && (
                <p className="mt-5 inline-block rounded-lg bg-white/10 px-3.5 py-1.5 text-sm font-bold text-yellow-300">
                  {p.championship}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* PALMARÈS I COTXES */}
      <section className="mx-auto max-w-6xl overflow-x-clip px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <Reveal variant="up" className="border-b border-gray-200 pb-4">
          <p className="text-xs font-black uppercase tracking-[.25em] text-red-600">
            Trajectòria i garatge
          </p>
          <h2 className="mt-1 text-3xl font-black uppercase italic text-gray-950 sm:text-4xl">
            Palmarès i cotxes
          </h2>
        </Reveal>

        {/* 1. COTXES EN PROPIETAT */}
        <div className="mt-10">
          <Reveal variant="up" className="flex items-center justify-between gap-4">
            <h3 className="text-xl font-black uppercase italic text-gray-900">
              Cotxes en propietat
            </h3>
            {ownedCars.length > 0 && (
              <span className="rounded-full bg-gray-950 px-3 py-1 text-xs font-black uppercase text-yellow-400">
                {ownedCars.length} {ownedCars.length === 1 ? "vehicle" : "vehicles"}
              </span>
            )}
          </Reveal>

          {ownedCars.length > 0 ? (
            <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {ownedCars.map((car, idx) => (
                <Reveal key={car.id} variant="up" delay={(idx % 3) * 85}>
                  <article className="group h-full overflow-hidden rounded-2xl border-2 border-gray-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-yellow-400 hover:shadow-md">
                    {car.photos?.[0] ? (
                      <div className="overflow-hidden">
                        <img
                          src={car.photos[0]}
                          alt={car.model}
                          loading="lazy"
                          decoding="async"
                          className="h-48 w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      </div>
                    ) : (
                      <div className="flex h-48 items-center justify-center bg-gray-900 text-sm font-black uppercase text-gray-500">
                        Sense fotografia
                      </div>
                    )}
                    <div className="p-5">
                      {car.fia_group && (
                        <span className="inline-block rounded bg-red-600 px-2.5 py-0.5 text-[10px] font-black uppercase text-white">
                          {car.fia_group}
                        </span>
                      )}
                      <h4 className="mt-2 text-xl font-black uppercase italic text-gray-950">
                        {car.model}
                      </h4>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 p-6 text-sm font-semibold text-gray-500">
              Encara no s&apos;ha assignat cap vehicle en propietat a aquest pilot.
            </div>
          )}
        </div>

        {/* 2. RESULTATS DESTACABLES AMB CORONES DE LLAURER (OR, PLATA, BRONZE) */}
        <div className="mt-14">
          <Reveal variant="up" className="flex items-center justify-between gap-4">
            <h3 className="text-xl font-black uppercase italic text-gray-900">
              Resultats destacables
            </h3>
            {results.length > 0 && (
              <span className="rounded-full bg-yellow-400 px-3 py-1 text-xs font-black uppercase text-red-800">
                {results.length} {results.length === 1 ? "resultat" : "resultats"}
              </span>
            )}
          </Reveal>

          <div className="mt-5 space-y-4">
            {results.length ? (
              results.map((x, idx) => {
                const isFinished = !x.status || x.status === "finished";
                const podiumPosition = isFinished
                  ? x.category_position && x.category_position <= 3
                    ? x.category_position
                    : x.overall_position && x.overall_position <= 3
                    ? x.overall_position
                    : null
                  : null;
                const rowDelay = Math.min(idx, 5) * 65;

                return (
                  <Reveal key={x.id} variant="up" delay={rowDelay}>
                    <article className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-gray-950 px-2 py-0.5 text-xs font-black uppercase text-yellow-400">
                            {x.season}
                          </span>
                          {x.category && (
                            <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-bold text-gray-700">
                              {x.category}
                            </span>
                          )}
                        </div>
                        <h4 className="text-lg font-black uppercase italic text-gray-950 sm:text-xl">
                          {x.rally_events?.name || "Rally"}
                        </h4>
                        {x.rally_cars?.model && (
                          <p className="text-xs font-bold uppercase text-gray-500">
                            {x.rally_cars.model}
                          </p>
                        )}
                        {(x.time || x.gap) && (
                          <p className="text-xs font-mono font-bold text-gray-600">
                            ⏱️ {x.time || "—"}
                            {x.gap ? ` · Dif: ${x.gap}` : ""}
                          </p>
                        )}
                        {x.summary && <p className="pt-1 text-sm italic text-gray-600">{x.summary}</p>}
                      </div>

                      <div className="flex items-center gap-3">
                        {podiumPosition && (
                          <Reveal variant="crown" delay={rowDelay + 170}>
                            <LaurelBadge position={podiumPosition} size="md" />
                          </Reveal>
                        )}
                        <div className="text-right">
                          <span className="block text-2xl font-black text-red-600 sm:text-3xl">
                            {x.status === "dnf"
                              ? "DNF"
                              : x.status === "dsq"
                              ? "DSQ"
                              : x.status === "dns"
                              ? "DNS"
                              : x.category_position
                              ? `P${x.category_position}`
                              : x.overall_position
                              ? `P${x.overall_position}`
                              : "Classificat"}
                          </span>
                          {x.category_position && x.overall_position && (
                            <span className="block text-xs font-bold uppercase text-gray-500">
                              P{x.overall_position} general
                            </span>
                          )}
                          {!x.category_position && x.overall_position && (
                            <span className="block text-xs font-bold uppercase text-gray-500">
                              General
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })
            ) : (
              <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 p-6 text-sm font-semibold text-gray-500">
                Encara no hi ha resultats publicats per a aquest pilot.
              </div>
            )}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
