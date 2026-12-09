import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "../../components/PageShell";
import { supabase } from "../../utils/supabase";
import { isRacingMember } from "../../utils/teamRoles";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Pilots i Equip Esportiu | VelociCAT Racing Team",
  description:
    "Descobreix els pilots i copilots que competeixen sota el nom de VelociCAT Racing Team.",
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
    .select("*,rally_cars(model,fia_group)")
    .eq("published", true)
    .order("name");

  const all = (data || []) as DriverRow[];
  const racingMembers = all.filter((m) => isRacingMember(m));

  return (
    <PageShell>
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-black uppercase tracking-wider text-red-600">Equip esportiu</p>
            <h1 className="mt-2 text-5xl font-black italic uppercase text-gray-950">
              Pilots i copilots
            </h1>
            <p className="mt-3 max-w-2xl text-gray-600">
              Els esportistes que surten als trams defensant els colors de VelociCAT. Coneix també la direcció i propietaris a{" "}
              <Link href="/escuderia" className="font-bold text-red-600 underline">
                L&apos;escuderia
              </Link>
              .
            </p>
          </div>
          <Link
            href="/uneix-te"
            className="rounded-xl bg-yellow-400 px-5 py-3 text-xs font-black uppercase text-red-700 shadow-sm transition hover:bg-yellow-300"
          >
            Vols córrer amb nosaltres? &rarr;
          </Link>
        </div>

        {racingMembers.length ? (
          <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {racingMembers.map((p) => (
              <Link
                href={"/pilots/" + p.slug}
                key={p.id}
                className="group overflow-hidden rounded-2xl bg-gray-950 text-white shadow-xl transition hover:-translate-y-1"
              >
                {p.photo_url ? (
                  <img
                    src={p.photo_url}
                    alt={p.name}
                    loading="lazy"
                    decoding="async"
                    className="h-72 w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-72 items-center justify-center bg-gray-800 text-6xl font-black text-yellow-400">
                    #{p.number || "—"}
                  </div>
                )}
                <div className="p-6">
                  <span className="text-sm font-black uppercase text-yellow-400">
                    #{p.number || "—"} · {p.role}
                  </span>
                  <h2 className="mt-2 text-3xl font-black italic uppercase">{p.name}</h2>
                  <p className="mt-2 text-gray-400">{p.championship || "Temporada VelociCAT"}</p>
                </div>
              </Link>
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
