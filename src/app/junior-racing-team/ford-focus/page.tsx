import { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "../../../components/PageShell";
import Reveal from "../../../components/Reveal";
import { supabase } from "../../../utils/supabase";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "Fitxa Tècnica · Ford Focus de Competició | VelociCAT Junior Team",
  description:
    "Consulta la fitxa tècnica del Ford Focus de competició de VelociCAT Junior Team. Cessió del vehicle sempre amb servei d'assistència inclòs per a rally sprint, Promoció de Focus i pujades en costa.",
  alternates: { canonical: "/junior-racing-team/ford-focus" },
};

const FALLBACK_FOCUS_PHOTO = "/images/focus-banner.jpg?v=2";

export default async function FordFocusTechSheetPage() {
  const { data: focusCar } = await supabase
    .from("rally_cars")
    .select("*")
    .ilike("model", "%focus%")
    .limit(1)
    .maybeSingle();

  const model = focusCar?.model || "FORD FOCUS MK1 1.6 16V";
  const category = focusCar?.fia_group || "CAMPIONAT CATALUNYA PROMOCIÓ";
  const photos: string[] = focusCar?.photos?.length ? focusCar.photos : [FALLBACK_FOCUS_PHOTO];
  const dailyRate = Number(focusCar?.daily_rate || 0);
  const sprintRate = Number(focusCar?.sprint_rate || 0);
  const rentableRally = focusCar?.rentable_rally !== false;
  const rentableSprint = Boolean(focusCar?.rentable_sprint);

  return (
    <PageShell>
      {/* CAPÇALERA */}
      <section className="overflow-hidden bg-gray-950 text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <Link
            href="/junior-racing-team"
            style={{ "--vc-delay": "0ms" } as CSSProperties}
            className="vc-hero-left inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-black uppercase text-yellow-400 transition hover:border-yellow-400 hover:bg-white/10 active:scale-[0.98]"
          >
            &larr; Tornar a Junior Team
          </Link>

          <div
            style={{ "--vc-delay": "80ms" } as CSSProperties}
            className="vc-hero-up mt-6 flex flex-wrap items-center gap-2"
          >
            <span className="rounded bg-red-600 px-3 py-1 text-xs font-black uppercase text-white">
              {category}
            </span>
            <span className="rounded bg-yellow-400 px-3 py-1 text-xs font-black uppercase text-gray-950">
              Cessió amb assistència inclosa
            </span>
          </div>

          <h1
            style={{ "--vc-delay": "160ms" } as CSSProperties}
            className="vc-hero-up mt-4 text-4xl font-black uppercase italic sm:text-6xl"
          >
            {model}
          </h1>
          <p
            style={{ "--vc-delay": "240ms" } as CSSProperties}
            className="vc-hero-up mt-3 max-w-2xl text-base text-gray-300 sm:text-lg"
          >
            Vehicle de competició versàtil, fiable i preparat integralment per VelociCAT Junior Team. La cessió del vehicle sempre inclou el servei complet d&apos;assistència tècnica i mecànica.
          </p>
        </div>
      </section>

      {/* GALERIA + FITXA TÈCNICA */}
      <section className="mx-auto max-w-6xl overflow-x-clip px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-start">
          {/* Fotos */}
          <div className="space-y-4">
            <Reveal variant="left">
              <div className="overflow-hidden rounded-2xl border-2 border-gray-950 bg-gray-100 shadow-lg">
                <img
                  src={photos[0]}
                  alt={model}
                  className="aspect-[16/10] w-full object-cover transition duration-500 hover:scale-[1.03]"
                />
              </div>
            </Reveal>
            {photos.length > 1 && (
              <div className="grid grid-cols-2 gap-4">
                {photos.slice(1).map((photoUrl, idx) => (
                  <Reveal key={photoUrl} variant="up" delay={100 + idx * 80}>
                    <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-100 shadow-sm">
                      <img
                        src={photoUrl}
                        alt={model}
                        loading="lazy"
                        decoding="async"
                        className="aspect-[16/10] w-full object-cover transition duration-300 hover:scale-105"
                      />
                    </div>
                  </Reveal>
                ))}
              </div>
            )}
          </div>

          {/* Especificacions i cessió */}
          <div className="space-y-6">
            <Reveal variant="right" delay={100}>
              <div className="rounded-2xl border-2 border-gray-950 bg-white p-6 shadow-md">
                <h2 className="text-2xl font-black uppercase italic text-gray-950">
                  Fitxa tècnica
                </h2>
                <dl className="mt-5 divide-y divide-gray-200 text-sm">
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="font-bold uppercase text-gray-500">Model</dt>
                    <dd className="text-right font-black text-gray-950">{model}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="font-bold uppercase text-gray-500">Categoria / Grup</dt>
                    <dd className="text-right font-black text-gray-950">{category}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="font-bold uppercase text-gray-500">Motorització</dt>
                    <dd className="text-right font-black text-gray-950">1.6 16V Competició</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="font-bold uppercase text-gray-500">Especialitats</dt>
                    <dd className="text-right font-black text-gray-950">
                      Rally sprint · Promoció de Focus · Pujades en costa
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="font-bold uppercase text-gray-500">Servei inclòs</dt>
                    <dd className="text-right font-black text-red-600">
                      Assistència tècnica i mecànica inclosa
                    </dd>
                  </div>
                </dl>
              </div>
            </Reveal>

            {/* Tarifes de cessió */}
            <Reveal variant="right" delay={200}>
              <div className="rounded-2xl bg-gray-950 p-6 text-white shadow-lg">
                <p className="text-xs font-black uppercase tracking-widest text-yellow-400">
                  Cessió del vehicle (assistència sempre inclosa)
                </p>
                <div className="mt-4 space-y-2">
                  {rentableRally && dailyRate > 0 && (
                    <p className="text-3xl font-black text-white">
                      {dailyRate.toLocaleString("ca-ES")} €{" "}
                      <span className="text-sm font-medium text-gray-400">/ ral·li</span>
                    </p>
                  )}
                  {rentableSprint && sprintRate > 0 && (
                    <p className="text-2xl font-black text-yellow-400">
                      {sprintRate.toLocaleString("ca-ES")} €{" "}
                      <span className="text-sm font-medium text-gray-400">
                        / rally-sprint o pujada en costa
                      </span>
                    </p>
                  )}
                  {(!rentableRally || dailyRate === 0) && (!rentableSprint || sprintRate === 0) && (
                    <p className="text-sm font-semibold text-gray-300">
                      Condicions de cessió a consultar segons la prova del calendari.
                    </p>
                  )}
                </div>
                <p className="mt-4 text-xs leading-relaxed text-gray-300">
                  Inclou preparació prèvia, transport, estructura de parc d&apos;assistència i equip tècnic durant tota la competició.
                </p>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/rallys"
                    className="group inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-yellow-400 px-5 py-3.5 text-center text-xs font-black uppercase text-gray-950 shadow transition hover:bg-yellow-300 active:scale-[0.98]"
                  >
                    <span>Veure calendari i reservar</span>
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                    >
                      &rarr;
                    </span>
                  </Link>
                  <Link
                    href="/contacte?motiu=Reserva%20vehicle"
                    className="flex-1 rounded-xl border border-white/25 px-5 py-3.5 text-center text-xs font-black uppercase text-white transition hover:border-yellow-400 hover:text-yellow-400 active:scale-[0.98]"
                  >
                    Sol·licitar informació
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
