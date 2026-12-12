"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "../utils/supabase";
import LaurelBadge from "./LaurelBadge";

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

interface Props {
  initialActive: LiveItem[];
  initialRecent: LiveItem[];
}

const ACTIVE_REFRESH_SECONDS = 20;
const IDLE_REFRESH_SECONDS = 60;

export default function LiveFeedClient({ initialActive, initialRecent }: Props) {
  const [active, setActive] = useState<LiveItem[]>(initialActive);
  const [recent, setRecent] = useState<LiveItem[]>(initialRecent);
  const [loading, setLoading] = useState(false);
  const isLiveNow = active.length > 0;
  const intervalDuration = isLiveNow ? ACTIVE_REFRESH_SECONDS : IDLE_REFRESH_SECONDS;

  const [secondsLeft, setSecondsLeft] = useState(intervalDuration);
  const [lastRefreshedLabel, setLastRefreshedLabel] = useState<string | null>(null);
  const fetchingRef = useRef(false);
  const secondsRef = useRef(intervalDuration);

  const fetchLiveUpdates = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setLoading(true);
    try {
      const [activeRes, recentRes] = await Promise.all([
        supabase
          .from("live_updates")
          .select("*,rally_events(name),drivers(name)")
          .eq("is_live", true)
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("live_updates")
          .select("*,rally_events(name),drivers(name)")
          .eq("is_live", false)
          .order("created_at", { ascending: false })
          .limit(10),
      ]);

      const nextActive = (activeRes.data || []) as unknown as LiveItem[];
      if (activeRes.data) setActive(nextActive);
      if (recentRes.data) setRecent(recentRes.data as unknown as LiveItem[]);
      setLastRefreshedLabel(
        new Date().toLocaleTimeString("ca-ES", { timeZone: "Europe/Madrid" })
      );
      const nextDuration = nextActive.length > 0 ? ACTIVE_REFRESH_SECONDS : IDLE_REFRESH_SECONDS;
      secondsRef.current = nextDuration;
      setSecondsLeft(nextDuration);
    } catch (err) {
      console.error("Error refreshing live updates:", err);
    } finally {
      fetchingRef.current = false;
      setLoading(false);
    }
  }, []);

  // Compte enrere segur dins el callback del temporitzador (sense setState dins useEffect ni dins updater)
  useEffect(() => {
    const timer = setInterval(() => {
      if (secondsRef.current <= 1) {
        secondsRef.current = intervalDuration;
        setSecondsLeft(intervalDuration);
        void fetchLiveUpdates();
      } else {
        secondsRef.current -= 1;
        setSecondsLeft(secondsRef.current);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [fetchLiveUpdates, intervalDuration]);

  const isFinalStageName = (stage?: string | null) =>
    /classificaci[oó]\s*(?:final|provisional)|^final\b/i.test(String(stage || ""));

  const isPodiumPos = (pos: number | null | undefined): pos is 1 | 2 | 3 =>
    pos === 1 || pos === 2 || pos === 3;

  const latestActive = active.find((item) => isFinalStageName(item.stage)) || active[0];
  const latestIsFinal = latestActive ? isFinalStageName(latestActive.stage) : false;
  const latestDisplayPos = latestActive
    ? latestActive.category_position ?? latestActive.position
    : null;
  const latestHasMedal = isPodiumPos(latestDisplayPos);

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
              void fetchLiveUpdates();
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

      {/* Hero destacat de l'últim tram si hi ha rally en directe */}
      {latestActive && (
        <div className="rounded-3xl bg-gradient-to-br from-red-600 via-red-700 to-red-900 p-6 sm:p-8 text-white shadow-2xl relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 rounded-full bg-white/5 pointer-events-none" />
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-red-500/50 pb-5">
            <div>
              <span className="inline-block rounded-full bg-yellow-400 px-3 py-1 text-xs font-black uppercase text-red-950">
                {latestIsFinal ? "🏁 Classificació" : "Últim Tram Registrat"}
              </span>
              <h2 className="mt-2 text-3xl sm:text-4xl font-black italic uppercase">
                {latestActive.rally_events?.name || "Rally en Directe"}
              </h2>
              <p className="text-red-100 font-bold mt-1 text-base">
                {latestActive.stage ? latestActive.stage : "Actualització d'etapa"} · Pilot:{" "}
                <span className="text-white font-black">{latestActive.drivers?.name || "VelociCAT"}</span>
              </p>
            </div>

            <div className="flex items-center gap-4">
              {latestHasMedal ? (
                <div className="rounded-2xl bg-white/10 px-5 py-3 text-center border border-white/20 backdrop-blur-sm">
                  <LaurelBadge position={latestDisplayPos} size="lg" className="!h-16" />
                </div>
              ) : !latestIsFinal && latestDisplayPos != null ? (
                <div className="rounded-2xl bg-gray-950/80 px-5 py-3 text-center border border-white/10 backdrop-blur-sm">
                  <div className="text-3xl sm:text-4xl font-black leading-none text-yellow-400">
                    P{latestDisplayPos}
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {(latestActive.time || latestActive.gap || latestActive.message) && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                {latestActive.message && (
                  <p className={`${latestIsFinal ? "text-lg font-black text-white" : "text-base text-red-50 font-medium"}`}>
                    {latestActive.message}
                  </p>
                )}
                {(latestActive.time || latestActive.gap) && (
                  <p
                    className={
                      latestIsFinal
                        ? "text-sm font-mono font-bold text-red-100/90"
                        : "text-xl font-mono font-bold tracking-tight"
                    }
                  >
                    {latestActive.time && (
                      <span>
                        ⏱️ {latestIsFinal ? "Temps acumulat:" : "Temps:"}{" "}
                        <span className={latestIsFinal ? "font-bold text-yellow-200" : "font-black text-yellow-300"}>
                          {latestActive.time}
                        </span>
                      </span>
                    )}
                    {latestActive.gap && <span className="text-red-200"> · Dif: {latestActive.gap}</span>}
                  </p>
                )}
              </div>
              <span className="text-xs text-red-200 font-mono">
                {new Date(latestActive.created_at).toLocaleTimeString("ca-ES", { timeZone: "Europe/Madrid" })}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Llistat complet de trams actius */}
      <div>
        <div className="flex items-center justify-between border-b pb-4">
          <h2 className="text-2xl font-black uppercase text-gray-900 flex items-center gap-2">
            Cronometratge Tram a Tram
            {active.length > 0 && (
              <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-xs text-white font-black">
                {active.length} {active.length === 1 ? "tram" : "trams"}
              </span>
            )}
          </h2>
        </div>

        {active.length ? (
          <div className="mt-6 space-y-4">
            {active.map((item, idx) => {
              const isFinal = isFinalStageName(item.stage);
              const displayPos = item.category_position ?? item.position;
              const hasMedal = isPodiumPos(displayPos);

              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-5 shadow-sm transition hover:shadow-md ${
                    isFinal
                      ? "border-yellow-400 bg-yellow-50/40 ring-2 ring-yellow-300/60"
                      : idx === 0
                        ? "border-red-400 bg-white ring-2 ring-red-100"
                        : "border-gray-200 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-black uppercase text-red-600">
                          {item.rally_events?.name || "Rally"}
                        </span>
                        {item.stage && (
                          <span
                            className={`rounded px-2 py-0.5 text-xs font-black ${
                              isFinal
                                ? "bg-gray-950 text-yellow-400 uppercase"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {isFinal ? `🏁 ${item.stage}` : item.stage}
                          </span>
                        )}
                        {idx === 0 && !isFinal && (
                          <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-black text-red-700 uppercase animate-pulse">
                            Més recent
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-2xl font-black italic text-gray-900">
                        {item.drivers?.name || "VelociCAT"}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      {hasMedal ? (
                        <LaurelBadge position={displayPos} size={isFinal ? "lg" : "md"} />
                      ) : !isFinal && displayPos != null ? (
                        <div className="rounded-xl bg-gray-950 px-4 py-2 text-center font-black text-yellow-400">
                          <div className="text-2xl font-black leading-tight">P{displayPos}</div>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {item.message && (
                    <p
                      className={`mt-3 whitespace-pre-wrap ${
                        isFinal ? "text-gray-900 text-sm font-bold" : "text-gray-700 text-sm font-medium"
                      }`}
                    >
                      {item.message}
                    </p>
                  )}

                  {(item.time || item.gap) && (
                    <div
                      className={`mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t pt-3 font-bold ${
                        isFinal ? "text-xs text-gray-500" : "text-sm text-gray-600"
                      }`}
                    >
                      {item.time && (
                        <span className="font-mono">
                          ⏱️ {isFinal ? "Temps acumulat:" : "Temps:"}{" "}
                          <b className={isFinal ? "text-gray-700" : "text-gray-950"}>{item.time}</b>
                        </span>
                      )}
                      {item.gap && (
                        <span className="font-mono text-gray-500">
                          Diferència: <b className="text-gray-700">{item.gap}</b>
                        </span>
                      )}
                    </div>
                  )}

                  <p className="mt-3 text-xs text-gray-400">
                    {new Date(item.created_at).toLocaleString("ca-ES", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Europe/Madrid",
                    })}
                  </p>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border-2 border-dashed border-gray-300 p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-2xl">
              🏁
            </div>
            <h3 className="mt-4 text-xl font-black text-gray-900">
              Ara mateix no hi ha cap seguiment en directe actiu
            </h3>
            <p className="mt-2 text-sm text-gray-500 max-w-md mx-auto">
              Quan l&apos;equip estigui competint i el cronometratge oficial s&apos;actualitzi, veuràs els temps tram a tram aquí automàticament sense haver de refrescar.
            </p>
          </div>
        )}
      </div>

      {/* Històric d'actualitzacions arxivades */}
      {recent.length > 0 && (
        <div className="mt-14 border-t pt-10">
          <h2 className="text-xl font-black uppercase text-gray-800">
            Últimes actualitzacions d&apos;etapes anteriors
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {recent.map((item) => (
              <article key={item.id} className="rounded-xl bg-gray-100 p-4 border border-gray-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-red-600">
                    {item.rally_events?.name || "Rally"}
                  </span>
                  {item.stage && (
                    <span className="text-xs font-bold text-gray-700 font-mono">{item.stage}</span>
                  )}
                </div>
                <p className="mt-2 text-sm text-gray-800 font-medium">
                  {item.message || item.drivers?.name || "Actualització de tram"}
                </p>
                <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                  <span>{item.time ? `⏱️ ${item.time}` : ""}</span>
                  <span>
                    {new Date(item.created_at).toLocaleDateString("ca-ES", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
