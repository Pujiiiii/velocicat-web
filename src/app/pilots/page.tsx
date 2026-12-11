import { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "../../components/PageShell";
import Reveal from "../../components/Reveal";
import { supabase } from "../../utils/supabase";
import { isRacingMember } from "../../utils/teamRoles";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Pilots | VelociCAT Junior Team",
  description:
    "Descobreix els pilots i copilots de VelociCAT Junior Team, el seu palmarès i els seus vehicles de competició.",
  alternates: { canonical: "/pilots" },
};

interface DriverRow {
  id: number;
  name: string;
  slug: string;
  number?: string | null;
  role?: string | null;
  photo_url?: string | null;
  championship?: string | null;
}

export default async function Page() {
  const { data } = await supabase
    .from("drivers")
    .select("id,name,slug,number,role,photo_url,championship")
    .eq("published", true)
    .order("name");

  const all = (data || []) as DriverRow[];
  const racingMembers = all.filter((m) => isRacingMember(m));
  const list = racingMembers.length > 0 ? racingMembers : all;

  return (
    <PageShell>
      <section className="mx-auto max-w-7xl overflow-x-clip px-3 py-12 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div style={{ "--vc-delay": "0ms" } as CSSProperties} className="vc-hero-up">
            <p className="font-black uppercase tracking-wider text-red-600 text-xs sm:text-sm">
              Equip esportiu
            </p>
            <h1 className="mt-1.5 text-4xl font-black italic uppercase text-gray-950 sm:text-5xl">
              Pilots
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-600 sm:text-base">
              Consulta el palmarès destacat i els vehicles en propietat de cada pilot de VelociCAT Junior Team.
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

        {/* Graella compacta de 2 per fila en mòbil (4 visibles en 2x2), fins a 4 en escriptori */}
        {list.length ? (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {list.map((p, idx) => (
              <Reveal key={p.id} variant="up" delay={(idx % 4) * 70} className="flex">
                <Link
                  href={"/pilots/" + p.slug}
                  className="group flex w-full flex-col overflow-hidden rounded-xl bg-gray-950 text-white shadow-md transition hover:-translate-y-1 hover:shadow-xl sm:rounded-2xl"
                >
                  {p.photo_url ? (
                    <img
                      src={p.photo_url}
                      alt={p.name}
                      loading="lazy"
                      decoding="async"
                      className="h-32 w-full object-cover object-top transition duration-300 group-hover:scale-105 sm:h-52 lg:h-60"
                    />
                  ) : (
                    <div className="flex h-32 items-center justify-center bg-gray-800 text-3xl font-black text-yellow-400 sm:h-52 sm:text-5xl lg:h-60">
                      #{p.number || "—"}
                    </div>
                  )}
                  <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-5">
                    <div>
                      <span className="block truncate text-[10px] font-black uppercase text-yellow-400 sm:text-xs">
                        {p.number ? `#${p.number} · ` : ""}
                        {p.role || "Pilot"}
                      </span>
                      <h2 className="mt-1 text-sm font-black italic uppercase leading-tight sm:text-xl lg:text-2xl line-clamp-2">
                        {p.name}
                      </h2>
                    </div>
                    <p className="mt-1.5 truncate text-[11px] text-gray-400 sm:mt-2 sm:text-xs">
                      {p.championship || "VelociCAT Junior Team"}
                    </p>
                  </div>
                </Link>
              </Reveal>
            ))}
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
