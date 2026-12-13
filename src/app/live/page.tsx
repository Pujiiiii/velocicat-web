import { CSSProperties } from "react";
import type { Metadata } from "next";
import PageShell from "../../components/PageShell";
import LiveFeedClient, { ActiveTrackingInfo, LiveItem } from "../../components/LiveFeedClient";
import { supabase } from "../../utils/supabase";

export const revalidate = 15;

export const metadata: Metadata = {
  title: "Rally LIVE en Directe | VelociCAT Junior Team",
  description:
    "Seguiment en directe dels temps, trams i posicions de VelociCAT Junior Team a les proves del Campionat de Catalunya de Rallys. S'actualitza automàticament.",
  alternates: { canonical: "/live" },
  openGraph: {
    title: "Rally LIVE en Directe | VelociCAT Junior Team",
    description: "Temps tram a tram i posicions oficials en viu de l'equip VelociCAT Junior Team.",
  },
};

export default async function LivePage() {
  const [activeResult, recentResult, trackingResult] = await Promise.all([
    supabase
      .from("live_updates")
      .select("*,rally_events(name),drivers(name)")
      .eq("is_live", true)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("live_updates")
      .select("*,rally_events(name),drivers(name)")
      .eq("is_live", false)
      .order("created_at", { ascending: false })
      .limit(60),
    supabase
      .from("live_tracking_sessions")
      .select("event_id,pde_event_title,last_synced_at,last_sync_summary,rally_events(name)")
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(1),
  ]);

  const initialActive = (activeResult.data || []) as unknown as LiveItem[];
  const initialRecent = (recentResult.data || []) as unknown as LiveItem[];

  let initialTracking: ActiveTrackingInfo | null = null;
  if (!trackingResult.error && trackingResult.data && trackingResult.data[0]) {
    const row = trackingResult.data[0] as unknown as {
      event_id: number;
      pde_event_title?: string | null;
      last_synced_at?: string | null;
      last_sync_summary?: string | null;
      rally_events?: { name?: string | null } | Array<{ name?: string | null }> | null;
    };
    const ev = Array.isArray(row.rally_events) ? row.rally_events[0] : row.rally_events;
    initialTracking = {
      eventId: Number(row.event_id),
      eventName: ev?.name?.trim() || row.pde_event_title?.trim() || "Rally en directe",
      lastSyncedAt: row.last_synced_at || null,
      lastSyncSummary: row.last_sync_summary || null,
    };
  }

  return (
    <PageShell>
      <section className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
        <div>
          <div
            style={{ "--vc-delay": "0ms" } as CSSProperties}
            className="vc-hero-up flex flex-wrap items-center gap-3"
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-red-100 px-4 py-2 text-sm font-black uppercase text-red-700">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" />
              En directe
            </span>
            <span className="text-sm font-bold text-gray-500">
              Cronometratge i seguiment oficial
            </span>
          </div>
          <h1
            style={{ "--vc-delay": "90ms" } as CSSProperties}
            className="vc-hero-up mt-5 text-5xl font-black italic uppercase sm:text-6xl text-gray-900"
          >
            Rally <span className="text-red-600">LIVE</span>
          </h1>
          <p
            style={{ "--vc-delay": "170ms" } as CSSProperties}
            className="vc-hero-up mt-4 max-w-2xl text-lg text-gray-600"
          >
            Seguiment automàtic en temps real, tram a tram, de tots els pilots de VelociCAT. La informació s&apos;actualitza sola sense haver de recarregar la pàgina.
          </p>
        </div>

        <div style={{ "--vc-delay": "220ms" } as CSSProperties} className="vc-hero-up mt-10">
          <LiveFeedClient
            initialActive={initialActive}
            initialRecent={initialRecent}
            initialTracking={initialTracking}
          />
        </div>
      </section>
    </PageShell>
  );
}
