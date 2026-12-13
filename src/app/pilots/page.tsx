import { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "../../components/PageShell";
import Reveal from "../../components/Reveal";
import LaurelBadge from "../../components/LaurelBadge";
import { supabase } from "../../utils/supabase";
import { isRacingMember } from "../../utils/teamRoles";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Pilots | VelociCAT Junior Team",
  description:
    "Descobreix els pilots i copilots de VelociCAT Junior Team i els seus vehicles de competició.",
  alternates: { canonical: "/pilots" },
};

interface DriverRow {
  id: number;
  name: string;
  role?: string | null;
  photo_url?: string | null;
  car_id?: number | null;
  owned_car_ids?: Array<number | string> | null;
  sort_order?: number | null;
}

function compareDriversOrder(a: DriverRow, b: DriverRow): number {
  const aHasOrder = a.sort_order !== null && a.sort_order !== undefined && Number.isFinite(Number(a.sort_order));
  const bHasOrder = b.sort_order !== null && b.sort_order !== undefined && Number.isFinite(Number(b.sort_order));

  if (aHasOrder && bHasOrder) {
    const diff = Number(a.sort_order) - Number(b.sort_order);
    if (diff !== 0) return diff;
  } else if (aHasOrder) {
    return -1;
  } else if (bHasOrder) {
    return 1;
  }

  return a.name.localeCompare(b.name, "ca", { sensitivity: "base" });
}

interface CarRow {
  id: number;
  model: string;
  photos?: string[] | null;
}

interface RawPodiumRow {
  id: number;
  driver_id?: number | null;
  copilot_id?: number | null;
  category?: string | null;
  category_position?: number | null;
  status?: string | null;
  season?: number | null;
  rally_events?: { name?: string | null; start_date?: string | null } | Array<{ name?: string | null; start_date?: string | null }> | null;
}

interface DriverPodium {
  id: number;
  position: 1 | 2 | 3;
  eventName: string;
  category: string | null;
  startDate: string;
  season: number;
}

function getOrderedOwnedCarIds(driver: DriverRow): number[] {
  const ordered: number[] = [];
  const seen = new Set<number>();

  const pushId = (raw: unknown) => {
    const n = Number(raw);
    if (Number.isInteger(n) && n > 0 && !seen.has(n)) {
      seen.add(n);
      ordered.push(n);
    }
  };

  // El cotxe principal (car_id) sempre encapçala la llista
  if (driver.car_id != null) pushId(driver.car_id);
  if (Array.isArray(driver.owned_car_ids)) {
    for (const rawId of driver.owned_car_ids) pushId(rawId);
  }
  return ordered;
}

export default async function Page() {
  const [driversRes, carsRes, podiumsRes] = await Promise.all([
    supabase
      .from("drivers")
      .select("id,name,role,photo_url,car_id,owned_car_ids,sort_order")
      .eq("published", true)
      .order("sort_order", { ascending: true, nullsFirst: false })
      .order("name", { ascending: true }),
    supabase.from("rally_cars").select("id,model,photos"),
    supabase
      .from("rally_results")
      .select("id,driver_id,copilot_id,category,category_position,status,season,rally_events(name,start_date)")
      .eq("published", true)
      .in("category_position", [1, 2, 3]),
  ]);

  let driversData = driversRes.data as DriverRow[] | null;

  // Fallback segur si encara no s'ha executat supabase/driver-sort-order.sql
  if (
    driversRes.error &&
    (driversRes.error.code === "42703" ||
      driversRes.error.code === "PGRST204" ||
      driversRes.error.message.toLowerCase().includes("sort_order"))
  ) {
    const fallbackRes = await supabase
      .from("drivers")
      .select("id,name,role,photo_url,car_id,owned_car_ids")
      .eq("published", true)
      .order("name", { ascending: true });
    driversData = fallbackRes.data as DriverRow[] | null;
  }

  const carsData = carsRes.data;

  const all = [...(driversData || [])].sort(compareDriversOrder);
  const racingMembers = all.filter((m) => isRacingMember(m));
  const list = racingMembers.length > 0 ? racingMembers : all;

  const carsById = new Map<number, CarRow>();
  for (const car of (carsData || []) as CarRow[]) {
    carsById.set(Number(car.id), car);
  }

  // Agrupem els podis (només 1r, 2n i 3r finalitzats) per pilot i copilot, ordenats 1r -> 2n -> 3r
  const podiumsByMemberId = new Map<number, DriverPodium[]>();
  for (const row of (podiumsRes.data || []) as unknown as RawPodiumRow[]) {
    if (row.status && row.status !== "finished") continue;
    const pos = Number(row.category_position);
    if (pos !== 1 && pos !== 2 && pos !== 3) continue;

    const evObj = Array.isArray(row.rally_events) ? row.rally_events[0] : row.rally_events;
    const eventName = evObj?.name?.trim();
    if (!eventName) continue;

    const podium: DriverPodium = {
      id: Number(row.id),
      position: pos,
      eventName,
      category: row.category?.trim() || null,
      startDate: evObj?.start_date || "",
      season: Number(row.season || 0),
    };

    const memberIds = Array.from(
      new Set(
        [row.driver_id, row.copilot_id]
          .map((v) => Number(v))
          .filter((id) => Number.isInteger(id) && id > 0)
      )
    );

    for (const memberId of memberIds) {
      const current = podiumsByMemberId.get(memberId) || [];
      if (!current.some((p) => p.id === podium.id)) {
        current.push(podium);
        podiumsByMemberId.set(memberId, current);
      }
    }
  }

  for (const [, podiums] of podiumsByMemberId) {
    podiums.sort((a, b) => {
      if (a.position !== b.position) return a.position - b.position;
      if (b.startDate !== a.startDate) return b.startDate.localeCompare(a.startDate);
      if (b.season !== a.season) return b.season - a.season;
      return a.eventName.localeCompare(b.eventName, "ca", { sensitivity: "base" });
    });
  }

  return (
    <PageShell>
      <section className="mx-auto max-w-6xl overflow-x-clip px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div style={{ "--vc-delay": "0ms" } as CSSProperties} className="vc-hero-up">
            <p className="font-black uppercase tracking-wider text-red-600 text-xs sm:text-sm">
              Equip esportiu
            </p>
            <h1 className="mt-1.5 text-4xl font-black italic uppercase text-gray-950 sm:text-5xl">
              Pilots
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-600 sm:text-base">
              Coneix els pilots i copilots de VelociCAT Junior Team i els vehicles amb què competeixen.
            </p>
          </div>
          <Link
            href="/junior-racing-team"
            style={{ "--vc-delay": "120ms" } as CSSProperties}
            className="vc-hero-right group inline-flex items-center gap-1.5 rounded-xl bg-yellow-400 px-4 py-2.5 text-xs font-black uppercase text-red-700 shadow-sm transition hover:bg-yellow-300 active:scale-[0.98]"
          >
            <span>Junior Team</span>
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-200 group-hover:translate-x-1"
            >
              &rarr;
            </span>
          </Link>
        </div>

        {/* Llista d'1 carta ampla per fila, alternant esquerra/dreta amb la foto del pilot sempre al centre */}
        {list.length ? (
          <div className="mt-10 space-y-6 sm:space-y-8">
            {list.map((p, idx) => {
              const ownedCars = getOrderedOwnedCarIds(p)
                .map((id) => carsById.get(id))
                .filter((c): c is CarRow => Boolean(c));
              const primaryCar = ownedCars[0] || null;
              const primaryCarPhoto = primaryCar?.photos?.[0] || null;
              const driverPodiums = podiumsByMemberId.get(Number(p.id)) || [];
              const isCarOnLeft = idx % 2 === 0;
              const initials = p.name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase() || "")
                .join("");

              return (
                <Reveal key={p.id} variant={isCarOnLeft ? "left" : "right"} delay={Math.min(idx, 3) * 60}>
                  <article className="overflow-hidden rounded-2xl border-2 border-gray-950 bg-gray-950 text-white shadow-xl">
                    <div className="grid md:grid-cols-[1.15fr_230px_1.15fr] lg:grid-cols-[1.2fr_270px_1.2fr] md:min-h-[270px]">
                      {/* BLOC 1: FOTO DEL COTXE PRINCIPAL (esquerra en imparells, dreta en parells; sota en mòbil) */}
                      <div
                        className={`relative order-3 overflow-hidden bg-gray-900 ${
                          isCarOnLeft ? "md:order-1" : "md:order-3"
                        }`}
                      >
                        {primaryCarPhoto ? (
                          <img
                            src={primaryCarPhoto}
                            alt={primaryCar?.model || `Vehicle de ${p.name}`}
                            loading="lazy"
                            decoding="async"
                            className="h-52 w-full object-cover md:h-full"
                          />
                        ) : (
                          <div className="flex h-44 w-full flex-col items-center justify-center gap-2.5 bg-gradient-to-br from-gray-900 via-gray-950 to-black p-6 text-center md:h-full">
                            <img
                              src="/images/icons/icon-car.png"
                              alt=""
                              aria-hidden="true"
                              className="h-10 w-12 object-contain opacity-60"
                            />
                            <span className="text-[11px] font-bold uppercase tracking-widest text-gray-500">
                              {primaryCar ? primaryCar.model : "Sense foto de vehicle"}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* BLOC 2 (SEMPRE AL CENTRE): FOTO DEL PILOT */}
                      <div className="relative order-1 border-b-4 border-yellow-400 bg-gray-900 md:order-2 md:border-b-0 md:border-x-4">
                        {p.photo_url ? (
                          <img
                            src={p.photo_url}
                            alt={p.name}
                            loading="lazy"
                            decoding="async"
                            className="h-64 w-full object-cover object-top md:h-full"
                          />
                        ) : (
                          <div className="flex h-56 w-full flex-col items-center justify-center bg-gradient-to-br from-gray-800 via-gray-900 to-black p-6 text-center md:h-full">
                            <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-yellow-400/50 bg-white/5 font-display text-2xl font-black italic text-yellow-400">
                              {initials || "VC"}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* BLOC 3: NOM + ETIQUETA DE ROL + LLISTA DE COTXES */}
                      <div
                        className={`order-2 flex flex-col justify-center bg-gradient-to-br from-gray-950 via-gray-950 to-gray-900 p-6 sm:p-8 ${
                          isCarOnLeft ? "md:order-3" : "md:order-1"
                        }`}
                      >
                        {/* 1. Nom del pilot */}
                        <h2 className="font-display text-2xl font-black uppercase italic leading-tight tracking-tight text-white sm:text-3xl">
                          {p.name}
                        </h2>

                        {/* 2. Etiqueta amb el rol al mig del nom i els cotxes */}
                        <div className="mt-3">
                          <span className="inline-flex items-center rounded-md bg-red-600 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white shadow-xs">
                            {p.role || "Pilot"}
                          </span>
                        </div>

                        {/* 3. Llista de cotxes (només el nom de cada model) */}
                        <div className="mt-5 border-t border-white/10 pt-4">
                          <p className="text-[11px] font-extrabold uppercase tracking-[.2em] text-yellow-400">
                            {ownedCars.length > 1 ? "Vehicles" : "Vehicle"}
                          </p>
                          {ownedCars.length > 0 ? (
                            <ul className="mt-2.5 space-y-2">
                              {ownedCars.map((car) => (
                                <li
                                  key={car.id}
                                  className="flex items-center gap-2.5 text-sm font-bold text-gray-100 sm:text-base"
                                >
                                  <img
                                    src="/images/icons/icon-car.png"
                                    alt=""
                                    aria-hidden="true"
                                    className="h-4 w-5 shrink-0 object-contain"
                                  />
                                  <span>{car.model}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-2 text-sm font-medium text-gray-400">
                              Sense vehicle assignat
                            </p>
                          )}
                        </div>

                        {/* 4. Resultats destacats (només 1r, 2n i 3r ordenats per posició) */}
                        {driverPodiums.length > 0 && (
                          <div className="mt-5 border-t border-white/10 pt-4">
                            <p className="text-[11px] font-extrabold uppercase tracking-[.2em] text-yellow-400">
                              Resultats destacats
                            </p>
                            <ul
                              className={`mt-2.5 gap-2 ${
                                driverPodiums.length >= 4
                                  ? "grid grid-cols-1 sm:grid-cols-2"
                                  : "space-y-2"
                              }`}
                            >
                              {driverPodiums.map((pod) => (
                                <li
                                  key={pod.id}
                                  className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2 text-sm font-bold text-gray-100"
                                >
                                  <LaurelBadge position={pod.position} size="xs" />
                                  <div className="min-w-0 leading-snug">
                                    <span className="block">{pod.eventName}</span>
                                    {pod.category && (
                                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-yellow-400/90">
                                        {pod.category}
                                      </span>
                                    )}
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        ) : (
          <div className="mt-10 rounded-xl border-2 border-dashed p-12 text-center font-bold text-gray-500">
            Encara no hi ha pilots publicats.
          </div>
        )}
      </section>
    </PageShell>
  );
}
