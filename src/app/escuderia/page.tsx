import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "../../components/PageShell";
import { supabase } from "../../utils/supabase";
import { splitTeamMembers } from "../../utils/teamRoles";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "L'Escuderia i Propietaris | VelociCAT Racing Team",
  description:
    "Coneix els propietaris, la història i la filosofia de VelociCAT Racing Team, escuderia catalana de ral·lis oberta a impulsar el talent del motor.",
  alternates: { canonical: "/escuderia" },
};

interface MemberRow {
  id: number;
  name: string;
  slug: string;
  number?: string | null;
  role?: string | null;
  bio?: string | null;
  photo_url?: string | null;
  championship?: string | null;
}

export default async function Page() {
  const [{ data: profile }, { data: team }] = await Promise.all([
    supabase.from("team_profile").select("*").limit(1).maybeSingle(),
    supabase.from("drivers").select("*").eq("published", true).order("id", { ascending: true }),
  ]);

  const { owners, others } = splitTeamMembers((team || []) as MemberRow[]);

  const ownerGridClass =
    owners.length === 1
      ? "max-w-xl"
      : owners.length === 2
      ? "md:grid-cols-2"
      : "md:grid-cols-2 lg:grid-cols-3";

  return (
    <PageShell>
      {/* HERO */}
      <section className="relative overflow-hidden bg-gray-950 text-white">
        {profile?.hero_image && (
          <img
            src={profile.hero_image}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-30"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-gray-950/70 via-gray-950/80 to-gray-950" />
        <div className="relative mx-auto max-w-5xl px-4 py-24 text-center">
          {profile?.logo_url && (
            <img
              src={profile.logo_url}
              alt={profile.name || "VelociCAT"}
              className="mx-auto mb-8 h-24 max-w-64 object-contain"
            />
          )}
          <p className="font-black uppercase tracking-[.3em] text-yellow-400">
            VELOCICAT RACING TEAM
          </p>
          <h1 className="mt-4 text-5xl font-black italic uppercase md:text-7xl">
            {profile?.name || "VelociCAT"}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-xl text-gray-300">
            {profile?.tagline || "Competició, precisió i passió pel rally."}
          </p>
        </div>
      </section>

      {/* PROPIETARIS I DIRECCIÓ (SECCIÓ PRINCIPAL) */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="font-black uppercase tracking-[.25em] text-red-600">
            Direcció i propietat
          </p>
          <h2 className="mt-2 text-4xl font-black uppercase italic md:text-5xl text-gray-950">
            Els propietaris de l&apos;escuderia
          </h2>
          <p className="mt-5 text-lg leading-8 text-gray-700">
            VelociCAT és un projecte impulsat amb dedicació i visió esportiva. Al capdavant de l&apos;escuderia hi ha les persones encarregades de dirigir l&apos;estructura, vetllar per cada vehicle i obrir portes a nous pilots i copilots.
          </p>
        </div>

        {owners.length > 0 ? (
          <div className={`mt-12 grid gap-8 ${ownerGridClass}`}>
            {owners.map((owner) => (
              <article
                key={owner.id}
                className="overflow-hidden rounded-3xl border-2 border-gray-900 bg-gray-950 text-white shadow-xl transition hover:border-yellow-400"
              >
                {owner.photo_url ? (
                  <img
                    src={owner.photo_url}
                    alt={owner.name}
                    loading="lazy"
                    decoding="async"
                    className="h-80 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-72 items-center justify-center bg-gradient-to-br from-gray-800 to-gray-950 text-4xl font-black italic text-yellow-400">
                    VELOCICAT
                  </div>
                )}
                <div className="p-7">
                  <span className="inline-block rounded bg-yellow-400 px-3 py-1 text-xs font-black uppercase tracking-wider text-red-800">
                    {owner.role || "Propietari"}
                  </span>
                  <h3 className="mt-3 text-3xl font-black italic uppercase text-white">
                    {owner.name}
                  </h3>
                  {owner.bio && (
                    <p className="mt-4 text-sm leading-7 text-gray-300 whitespace-pre-line">
                      {owner.bio}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 p-10 text-center">
            <p className="font-bold text-gray-600">
              Els perfils dels propietaris apareixeran destacats aquí tan bon punt s&apos;afegeixin amb el rol &ldquo;Propietari&rdquo;, &ldquo;Fundador&rdquo; o &ldquo;Director&rdquo; des del panell d&apos;administració.
            </p>
          </div>
        )}
      </section>

      {/* HISTÒRIA I VALORS */}
      <section className="border-y border-gray-200 bg-gray-50 py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <p className="font-black uppercase tracking-[.25em] text-red-600 text-sm">
            Qui som
          </p>
          <h2 className="mt-2 text-4xl font-black uppercase italic text-gray-950">
            Història i filosofia
          </h2>
          <p className="mt-6 whitespace-pre-line text-lg leading-8 text-gray-700">
            {profile?.story ||
              "Escuderia catalana dedicada a la competició de ral·lis, la preparació de vehicles i el suport a pilots que volen fer el salt als trams oficials."}
          </p>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              ["ESCUDERIA", "Estructura oficial per competir i créixer dins del campionat."],
              ["TALENT", "Obre les portes a pilots i copilots per donar visibilitat al seu esforç."],
              ["PASSIÓ", "Una cultura construïda al voltant del crono i la mecànica rigorosa."],
            ].map(([title, text]) => (
              <div key={title} className="rounded-2xl bg-gray-950 p-7 text-white shadow-md">
                <b className="text-2xl font-black italic text-yellow-400">{title}</b>
                <p className="mt-2 text-sm leading-relaxed text-gray-300">{text}</p>
              </div>
            ))}
          </div>

          {/* BANNER CTA CORRE SOTA EL NOM DE VELOCICAT */}
          <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-3xl border-2 border-yellow-400 bg-gray-950 p-8 text-white shadow-xl md:flex-row md:items-center">
            <div className="max-w-2xl">
              <span className="text-xs font-black uppercase tracking-widest text-yellow-400">
                Vols competir oficialment?
              </span>
              <h3 className="mt-2 text-3xl font-black uppercase italic">
                Corre sota el nom de VelociCAT
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-300">
                Per disputar proves de ral·li necessites formar part d&apos;una escuderia. T&apos;oferim competir sota la nostra bandera —amb vehicle propi o de lloguer— per donar visibilitat al teu talent.
              </p>
            </div>
            <Link
              href="/uneix-te"
              className="shrink-0 rounded-xl bg-yellow-400 px-6 py-4 text-sm font-black uppercase text-red-700 shadow transition hover:bg-yellow-300"
            >
              Més informació &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* RESTA DE L'EQUIP (PILOTS, COPILOTS, MECÀNICS - SEGON PLA) */}
      {others.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[.25em] text-gray-500">
                Equip esportiu i tècnic
              </p>
              <h2 className="mt-1 text-3xl font-black uppercase italic text-gray-900">
                Pilots, copilots i col·laboradors
              </h2>
            </div>
            <Link
              href="/pilots"
              className="text-xs font-black uppercase text-red-600 hover:underline"
            >
              Veure fitxes i palmarès &rarr;
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((member) => (
              <Link
                key={member.id}
                href={`/pilots/${member.slug}`}
                className="group overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-gray-900 hover:shadow-md"
              >
                {member.photo_url ? (
                  <img
                    src={member.photo_url}
                    alt={member.name}
                    loading="lazy"
                    decoding="async"
                    className="h-52 w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-52 items-center justify-center bg-gray-900 text-3xl font-black text-yellow-400">
                    #{member.number || "—"}
                  </div>
                )}
                <div className="p-4">
                  <p className="text-[11px] font-black uppercase tracking-wider text-red-600">
                    {member.role || "Equip"}
                  </p>
                  <h3 className="mt-1 text-lg font-black italic uppercase text-gray-950">
                    {member.name}
                  </h3>
                  {member.championship && (
                    <p className="mt-1 text-xs text-gray-500 truncate">{member.championship}</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </PageShell>
  );
}
