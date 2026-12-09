import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "../../components/PageShell";
import JoinTeamForm from "../../components/JoinTeamForm";
import { supabase } from "../../utils/supabase";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Corre amb nosaltres | Escuderia VelociCAT",
  description:
    "Vols competir en ral·lis, ral·li-sprints o pujades en costa? Descobreix com córrer sota el nom de l'escuderia VelociCAT per impulsar i donar visibilitat al teu talent.",
  alternates: { canonical: "/uneix-te" },
  openGraph: {
    title: "Corre sota el nom de VelociCAT | Escuderia de Ral·lis",
    description:
      "Per participar en ral·lis oficials necessites una escuderia. VelociCAT t'obre les portes per competir sota el nostre nom i donar visibilitat al talent del motor.",
  },
};

export default async function UneixTePage() {
  const { data: profile } = await supabase
    .from("team_profile")
    .select("phone,email")
    .limit(1)
    .maybeSingle();

  const rawDigits = (profile?.phone || "").replace(/\D/g, "");
  const cleanPhone =
    rawDigits.length === 9 && (rawDigits.startsWith("6") || rawDigits.startsWith("7"))
      ? `34${rawDigits}`
      : rawDigits;
  const whatsappText = encodeURIComponent(
    "Hola VelociCAT! M'agradaria informar-me sobre com córrer sota el nom de l'escuderia aquesta temporada."
  );
  const whatsappHref = cleanPhone ? `https://wa.me/${cleanPhone}?text=${whatsappText}` : null;

  return (
    <PageShell>
      {/* HERO */}
      <section className="relative overflow-hidden bg-gray-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(220,38,38,.45),transparent_50%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-yellow-400/40 bg-yellow-400/10 px-4 py-1.5 text-xs font-black uppercase tracking-[.25em] text-yellow-400">
              Escuderia VelociCAT · Talent al Motor
            </span>
            <h1 className="mt-6 text-5xl font-black uppercase italic leading-none sm:text-7xl">
              Corre sota el nom de <span className="text-red-600">VelociCAT.</span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-gray-300 sm:text-xl">
              Per inscriure&apos;t i competir oficialment en ral·lis, ral·li-sprints o pujades en costa necessites formar part d&apos;una escuderia. A VelociCAT t&apos;oferim la possibilitat de córrer sota el nostre nom amb un objectiu molt clar: <strong className="text-white">impulsar i donar visibilitat al talent de l&apos;esport del motor.</strong>
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <a
                href="#solicitud"
                className="rounded-xl bg-yellow-400 px-7 py-4 text-sm font-black uppercase text-red-700 shadow-lg transition hover:bg-yellow-300"
              >
                Demana córrer amb nosaltres &darr;
              </a>
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border-2 border-white/25 bg-white/5 px-7 py-4 text-sm font-black uppercase text-white transition hover:border-yellow-400 hover:bg-white/10"
                >
                  Consultar per WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CONTEXT: PER QUÈ CAL UNA ESCUDERIA I QUÈ OFEREIX VELOCICAT */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="font-black uppercase tracking-[.25em] text-red-600 text-sm">
            Com funciona la competició
          </p>
          <h2 className="mt-2 text-4xl font-black uppercase italic text-gray-900 sm:text-5xl">
            El teu pont cap als trams oficials
          </h2>
          <p className="mt-5 text-lg leading-8 text-gray-600">
            Molts pilots i copilots tenen les ganes, la preparació o fins i tot el vehicle, però es troben amb el requisit imprescindible de necessitar una escuderia per poder-se inscriure a les proves del campionat. VelociCAT neix també per fer aquesta porta accessible i construir una estructura que doni ressò a cada equip que surt al tram.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              tag: "01 · Cobertura",
              title: "Inscripció sota escuderia",
              desc: "Competeix oficialment sota el nom de VelociCAT en ral·lis, ral·li-sprints i pujades en costa federades.",
            },
            {
              tag: "02 · Projecció",
              title: "Visibilitat real",
              desc: "Aparició a la nostra web oficial, seguiment tram a tram a Rally LIVE, historial de resultats, galeria i xarxes socials.",
            },
            {
              tag: "03 · Flexibilitat",
              title: "Cotxe propi o de lloguer",
              desc: "Pots defensar els colors de VelociCAT tant amb el teu propi vehicle de competició com llogant una màquina de la nostra flota.",
            },
            {
              tag: "04 · Equip",
              title: "Esperit d'escuderia",
              desc: "Comparteix parc d'assistència, experiència i passió pel crono amb la direcció i tota la família de VelociCAT.",
            },
          ].map((item) => (
            <div
              key={item.tag}
              className="flex flex-col rounded-2xl border-2 border-gray-100 bg-white p-6 shadow-sm transition hover:border-yellow-400 hover:shadow-md"
            >
              <span className="text-xs font-black uppercase tracking-wider text-red-600">{item.tag}</span>
              <h3 className="mt-3 text-xl font-black uppercase italic text-gray-950">{item.title}</h3>
              <p className="mt-3 text-sm leading-6 text-gray-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PASSOS + FORMULARI DEDICAT */}
      <section id="solicitud" className="border-t-2 border-gray-200 bg-gray-100 py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-start lg:px-8">
          <div className="space-y-8">
            <div>
              <p className="font-black uppercase tracking-[.25em] text-red-600 text-sm">
                Tres passos senzills
              </p>
              <h2 className="mt-2 text-4xl font-black uppercase italic text-gray-900">
                Com unir-te a l&apos;escuderia
              </h2>
              <p className="mt-4 text-gray-600 leading-relaxed">
                Tant si debutes aquesta temporada com si ja tens experiència en campionats, escoltem cada proposta de manera personalitzada.
              </p>
            </div>

            <div className="space-y-4">
              {[
                {
                  num: "1",
                  title: "Envia'ns la teva sol·licitud",
                  text: "Omple el formulari indicant el teu rol (pilot, copilot o equip complet), si tens vehicle propi i quines proves tens previstes.",
                },
                {
                  num: "2",
                  title: "Parlem amb direcció",
                  text: "Els propietaris de VelociCAT revisaran el teu perfil i et contactaran per resoldre dubtes i encaixar el calendari.",
                },
                {
                  num: "3",
                  title: "A córrer sota el nom de VelociCAT",
                  text: "Un cop acordat, ja formes part de l'escuderia per sortir als trams amb suport i visibilitat a totes les nostres plataformes.",
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className="flex gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-950 font-black text-yellow-400">
                    {step.num}
                  </div>
                  <div>
                    <h3 className="font-black uppercase italic text-gray-900">{step.title}</h3>
                    <p className="mt-1 text-sm text-gray-600">{step.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-gray-950 p-6 text-white">
              <p className="text-xs font-black uppercase tracking-wider text-yellow-400">
                També busques vehicle?
              </p>
              <p className="mt-2 text-sm text-gray-300">
                Pots combinar la inscripció sota l&apos;escuderia amb el lloguer d&apos;un dels nostres cotxes preparats sota normativa FIA.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href="/flota"
                  className="rounded-lg bg-yellow-400 px-4 py-2 text-xs font-black uppercase text-red-700 hover:bg-yellow-300 transition"
                >
                  Veure la flota &rarr;
                </Link>
                <Link
                  href="/rallys"
                  className="rounded-lg border border-white/25 px-4 py-2 text-xs font-black uppercase text-white hover:border-yellow-400 transition"
                >
                  Veure calendari
                </Link>
              </div>
            </div>
          </div>

          <JoinTeamForm whatsappHref={whatsappHref} />
        </div>
      </section>
    </PageShell>
  );
}
