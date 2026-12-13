"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { supabase } from "../utils/supabase";
import RallyStageBoard from "./RallyStageBoard";

export type LiveItem = {
  id: number;
  event_id: number | null;
  driver_id: number | null;
  stage: string | null;
  position: number | null;
  category_position: number | null;
  time: string | null;
  gap: string | null;
  message: string | null;
  is_live: boolean;
  created_at: string;
  rally_events: { name: string } | null;
  drivers: { name: string } | null;
};

export interface ActiveTrackingInfo {
  eventId: number;
  eventName: string;
  lastSyncedAt: string | null;
  lastSyncSummary: string | null;
}

interface Props {
  initialActive: LiveItem[];
  initialRecent: LiveItem[];
  initialTracking?: ActiveTrackingInfo | null;
}

const ACTIVE_REFRESH_SECONDS = 25;
const IDLE_REFRESH_SECONDS = 60;

export default function LiveFeedClient({
  initialActive,
  initialRecent,
  initialTracking = null,
}: Props) {
  const [active, setActive] = useState<LiveItem[]>(initialActive);
  const [recent, setRecent] = useState<LiveItem[]>(initialRecent);
  const [activeTracking, setActiveTracking] = useState<ActiveTrackingInfo | null>(initialTracking);
  const [loading, setLoading] = useState(false);

  const isLiveNow = active.length > 0 || activeTracking !== null;
  const intervalDuration = isLiveNow ? ACTIVE_REFRESH_SECONDS : IDLE_REFRESH_SECONDS;

  const [secondsLeft, setSecondsLeft] = useState(intervalDuration);
  const [lastRefreshedLabel, setLastRefreshedLabel] = useState<string | null>(null);
  const fetchingRef = useRef(false);
  const secondsRef = useRef(intervalDuration);

  const fetchLiveUpdates = useCallback(async (triggerSync = true) => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setLoading(true);
    try {
      // Dispara una comprovació automàtica amb throttle (90s al servidor) perquè els nous trams es publiquin sols
      if (triggerSync) {
        await fetch("/api/live-sync", { cache: "no-store" }).catch(() => null);
      }

      const [activeRes, recentRes, trackRes] = await Promise.all([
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

      const nextActive = (activeRes.data || []) as unknown as LiveItem[];
      if (activeRes.data) setActive(nextActive);
      if (recentRes.data) setRecent(recentRes.data as unknown as LiveItem[]);

      let nextTracking: ActiveTrackingInfo | null = null;
      if (!trackRes.error && trackRes.data && trackRes.data[0]) {
        const row = trackRes.data[0] as unknown as {
          event_id: number;
          pde_event_title?: string | null;
          last_synced_at?: string | null;
          last_sync_summary?: string | null;
          rally_events?: { name?: string | null } | Array<{ name?: string | null }> | null;
        };
        const ev = Array.isArray(row.rally_events) ? row.rally_events[0] : row.rally_events;
        nextTracking = {
          eventId: Number(row.event_id),
          eventName: ev?.name?.trim() || row.pde_event_title?.trim() || "Rally en directe",
          lastSyncedAt: row.last_synced_at || null,
          lastSyncSummary: row.last_sync_summary || null,
        };
      }
      setActiveTracking(nextTracking);

      setLastRefreshedLabel(
        new Date().toLocaleTimeString("ca-ES", { timeZone: "Europe/Madrid" })
      );
      const nextDuration =
        nextActive.length > 0 || nextTracking !== null
          ? ACTIVE_REFRESH_SECONDS
          : IDLE_REFRESH_SECONDS;
      secondsRef.current = nextDuration;
      setSecondsLeft(nextDuration);
    } catch (err) {
      console.error("Error refreshing live updates:", err);
    } finally {
      fetchingRef.current = false;
      setLoading(false);
    }
  }, []);

  // Primera comprovació automàtica en entrar a /live (dins callback per evitar setState síncron a l'efecte)
  useEffect(() => {
    const t = setTimeout(() => {
      void fetchLiveUpdates(true);
    }, 0);
    return () => clearTimeout(t);
  }, [fetchLiveUpdates]);

  // Compte enrere segur dins el callback del temporitzador
  useEffect(() => {
    const timer = setInterval(() => {
      if (secondsRef.current <= 1) {
        secondsRef.current = intervalDuration;
        setSecondsLeft(intervalDuration);
        void fetchLiveUpdates(true);
      } else {
        secondsRef.current -= 1;
        setSecondsLeft(secondsRef.current);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [fetchLiveUpdates, intervalDuration]);

  // Agrupem els registres actius per esdeveniment
  const activeEventsMap = new Map<string, { eventId: number | null; eventName: string; items: LiveItem[] }>();
  for (const item of active) {
    const key = String(item.event_id ?? "live");
    const existing = activeEventsMap.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      activeEventsMap.set(key, {
        eventId: item.event_id,
        eventName: item.rally_events?.name || activeTracking?.eventName || "Rally en directe",
        items: [item],
      });
    }
  }
  const activeEventGroups = Array.from(activeEventsMap.values());

  // Agrupem l'històric recent per esdeveniment per enllaçar a la fitxa completa de cada prova
  const recentEventsMap = new Map<
    string,
    { eventId: number | null; eventName: string; stageCount: number; lastDate: string }
  >();
  for (const item of recent) {
    const key = String(item.event_id ?? item.rally_events?.name ?? item.id);
    const existing = recentEventsMap.get(key);
    if (existing) {
      existing.stageCount += 1;
    } else {
      recentEventsMap.set(key, {
        eventId: item.event_id,
        eventName: item.rally_events?.name || "Rally finalitzat",
        stageCount: 1,
        lastDate: item.created_at,
      });
    }
  }
  const recentEvents = Array.from(recentEventsMap.values()).slice(0, 6);

  return (
    <div className="space-y-10">
      {/* Barra d'estat de connexió en viu */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gray-950 p-4 text-white shadow-md">
        <div className="flex items-center gap-3">
          {isLiveNow ? (
            <span className="flex h-3.5 w-3.5 items-center justify-center">
              <span className="h-3 w-3 animate-ping rounded-full bg-red-500 opacity-75" />
              <span className="relative h-2.5 w-2.5 rounded-full bg-red-600" />
            </span>
          ) : (
            <span className="h-2.5 w-2.5 rounded-full bg-gray-500" />
          )}
          <span className="text-xs font-black uppercase tracking-wider text-white">
            {isLiveNow ? "Canal de Temps en Directe" : "En espera de la propera prova"}
          </span>
          <span className="hidden sm:inline-block text-xs font-semibold text-gray-400">
            · Comprovació automàtica en{" "}
            <b className="text-yellow-400 font-mono">{secondsLeft}s</b>
          </span>
        </div>

        <div className="flex items-center gap-3">
          {lastRefreshedLabel && (
            <span className="text-xs text-gray-400 font-medium hidden md:inline-block">
              Última actualització: {lastRefreshedLabel}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              secondsRef.current = intervalDuration;
              setSecondsLeft(intervalDuration);
              void fetchLiveUpdates(true);
            }}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-gray-800 px-3.5 py-1.5 text-xs font-black uppercase text-white transition hover:bg-gray-700 disabled:opacity-50"
          >
            <svg
              className={`h-4 w-4 ${loading ? "animate-spin text-yellow-400" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            {loading ? "Actualitzant..." : "Refrescar ara"}
          </button>
        </div>
      </div>

      {/* Contingut principal: agrupat per prova i per trams (TC1 -> TC2 -> ... -> Resultats Finals) */}
      {activeEventGroups.length > 0 ? (
        <div className="space-y-12">
          {activeEventGroups.map((evGroup) => (
            <div key={evGroup.eventName} className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-gray-200 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-[11px] font-black uppercase text-white">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-yellow-300" />
                    Seguiment en directe
                  </span>
                  <h2 className="mt-2 text-3xl sm:text-4xl font-black italic uppercase text-gray-950">
                    {evGroup.eventName}
                  </h2>
                </div>
                {evGroup.eventId && (
                  <Link
                    href={`/rallys/${evGroup.eventId}`}
                    className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-black uppercase text-gray-800 shadow-xs transition hover:border-gray-950 hover:bg-gray-950 hover:text-yellow-400"
                  >
                    Fitxa de la prova &rarr;
                  </Link>
                )}
              </div>

              <RallyStageBoard
                items={evGroup.items}
                isLive={true}
                eventName={evGroup.eventName}
              />
            </div>
          ))}
        </div>
      ) : activeTracking ? (
        <div className="rounded-3xl bg-gradient-to-br from-red-600 via-red-700 to-gray-950 p-8 text-white shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-yellow-400 px-3 py-1 text-xs font-black uppercase text-red-950">
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
                Seguiment automàtic activat
              </span>
              <h2 className="mt-3 text-3xl sm:text-4xl font-black italic uppercase">
                {activeTracking.eventName}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-red-100 max-w-2xl">
                El sistema està connectat al cronometratge oficial i publicarà automàticament cada tram (`TC1`, `TC2`…) i la classificació tan bon punt surtin els primers temps.
              </p>
            </div>
            <Link
              href={`/rallys/${activeTracking.eventId}`}
              className="rounded-xl bg-yellow-400 px-5 py-2.5 text-xs font-black uppercase text-red-800 shadow transition hover:bg-yellow-300"
            >
              Veure fitxa de la prova &rarr;
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border-2 border-dashed border-gray-300 p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-2xl">
            🏁
          </div>
          <h3 className="mt-4 text-xl font-black text-gray-900">
            Ara mateix no hi ha cap seguiment en directe actiu
          </h3>
          <p className="mt-2 text-sm text-gray-500 max-w-md mx-auto">
            Quan l&apos;equip estigui competint, veuràs tots els trams cronometrats i els resultats aquí automàticament sense haver de refrescar.
          </p>
        </div>
      )}

      {/* Proves anteriors amb històric tram a tram desat dins la seva fitxa */}
      {recentEvents.length > 0 && (
        <div className="mt-14 border-t pt-10">
          <h2 className="text-xl font-black uppercase text-gray-900">
            Històric de proves anteriors
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Tots els temps tram a tram queden arxivats dins la fitxa de cada esdeveniment.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentEvents.map((ev) => {
              const cardContent = (
                <article className="flex h-full flex-col justify-between rounded-xl border border-gray-200 bg-gray-50 p-4 transition hover:border-gray-950 hover:bg-white hover:shadow-sm">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-red-600">
                      Prova finalitzada
                    </span>
                    <h3 className="mt-1 text-base font-black italic uppercase text-gray-950">
                      {ev.eventName}
                    </h3>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs font-bold text-gray-500">
                    <span>{ev.stageCount} registres arxivats</span>
                    <span className="text-red-600">Veure temps &rarr;</span>
                  </div>
                </article>
              );

              return ev.eventId ? (
                <Link key={ev.eventId} href={`/rallys/${ev.eventId}`}>
                  {cardContent}
                </Link>
              ) : (
                <div key={ev.eventName}>{cardContent}</div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
