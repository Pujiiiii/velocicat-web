import { CSSProperties } from "react";
import type { Metadata } from "next";
import PageShell from "../../components/PageShell";
import RallyCalendar from "../../components/RallyCalendar";
import Reveal from "../../components/Reveal";
import { supabase } from "../../utils/supabase";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "Calendari de Rallys | VelociCAT Junior Team",
  description:
    "Calendari mensual oficial de ral·lis, ral·li-sprints i pujades en costa de VelociCAT Junior Team. Consulta dates i disponibilitat de vehicles.",
  alternates: { canonical: "/rallys" },
  openGraph: {
    title: "Calendari de Rallys | VelociCAT Junior Team",
    description: "Consulta el calendari mensual de competicions i reserva vehicle amb VelociCAT Junior Team.",
  },
};

export default async function Page() {
  const [{ data: events }, { data: cars }, { data: bookings }] = await Promise.all([
    supabase.from("rally_events").select("*").order("start_date", { ascending: true }),
    supabase.from("rally_cars").select("*").order("model"),
    supabase.rpc("get_public_booking_status"),
  ]);

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <PageShell>
      <section className="overflow-hidden bg-gray-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <p
            style={{ "--vc-delay": "0ms" } as CSSProperties}
            className="vc-hero-up font-black uppercase tracking-[.25em] text-yellow-400"
          >
            Temporada VelociCAT
          </p>
          <h1
            style={{ "--vc-delay": "90ms" } as CSSProperties}
            className="vc-hero-up mt-3 text-5xl font-black uppercase italic sm:text-6xl"
          >
            Calendari de <span className="text-red-600">rallys</span>
          </h1>
          <p
            style={{ "--vc-delay": "180ms" } as CSSProperties}
            className="vc-hero-up mt-4 max-w-2xl text-lg text-gray-300"
          >
            Navega mes a mes o selecciona directament el mes i l&apos;any i fes clic sobre qualsevol prova per consultar-ne els detalls, els serveis disponibles o sol·licitar informació.
          </p>
        </div>
      </section>

      <div className="overflow-x-clip bg-gray-100 py-14 sm:py-16">
        <Reveal variant="up" delay={60}>
          <RallyCalendar
            events={events || []}
            cars={cars || []}
            bookings={bookings || []}
            todayIso={todayIso}
            embedded
          />
        </Reveal>
      </div>
    </PageShell>
  );
}
