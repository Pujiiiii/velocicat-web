"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../utils/supabase";
import LaurelBadge from "./LaurelBadge";

export interface EventLiveUpdate {
  id: number;
  stage: string | null;
  position: number | null;
  category_position: number | null;
  time: string | null;
  gap: string | null;
  message: string | null;
  is_live: boolean;
  created_at: string;
  drivers: { name: string } | null;
}

interface EventLivePanelProps {
  eventId: number;
  isPastEvent: boolean;
  initialLive: EventLiveUpdate[];
  initialArchived: EventLiveUpdate[];
}

export default function EventLivePanel({
  eventId,
  isPastEvent,
  initialLive,
  initialArchived,
}: EventLivePanelProps) {
  const [live, setLive] = useState<EventLiveUpdate[]>(initialLive);
  const [archived, setArchived] = useState<EventLiveUpdate[]>(initialArchived);
  const [refreshing, setRefreshing] = useState(false);
  const fetchingRef = useRef(false);

  const isActiveLive = live.length > 0;
  const shouldPoll = isActiveLive || !isPastEvent;

  const refresh = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setRefreshing(true);
    try {
      const { data } = await supabase
        .from("live_updates")
        .select("id,stage,position,category_position,time,gap,message,is_live,created_at,drivers(name)")
        .eq("event_id", eventId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (data) {
        const rows = data as unknown as EventLiveUpdate[];
        setLive(rows.filter((u) => u.is_live));
        setArchived(rows.filter((u) => !u.is_live));
      }
    } catch (err) {
      console.error("Error refreshing event live updates:", err);
    } finally {
      fetchingRef.current = false;
      setRefreshing(false);
    }
  }, [eventId]);

  useEffect(() => {
    if (!shouldPoll) return;
    const ms = isActiveLive ? 20000 : 45000;
    const timer = setInterval(refresh, ms);
    return () => clearInterval(timer);
  }, [shouldPoll, isActiveLive, refresh]);

  const itemsToShow = isActiveLive ? live : archived;
  const headingTitle = isActiveLive
    ? "En directe"
    : archived.length > 0
      ? "Resum tram a tram"
      : isPastEvent
        ? "Seguiment finalitzat"
        : "En directe";

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-7 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4">
        <div className="flex items-center gap-2.5">
          {isActiveLive ? (
            <span className="flex h-3 w-3 items-center justify-center">
              <span className="h-2.5 w-2.5 animate-ping rounded-full bg-red-500 opacity-75" />
              <span className="relative h-2 w-2 rounded-full bg-red-600" />
            </span>
          ) : (
            <span className="h-2.5 w-2.5 rounded-full bg-gray-400" />
          )}
          <h2 className="text-2xl font-black uppercase italic text-gray-900">{headingTitle}</h2>
          {isActiveLive && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-black uppercase text-red-700">
              Auto 20s
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {shouldPoll && (
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="rounded-lg bg-gray-100 px-2.5 py-1 text-[11px] font-black uppercase text-gray-700 transition hover:bg-gray-200 disabled:opacity-50"
            >
              {refreshing ? "Actualitzant..." : "Refrescar"}
            </button>
          )}
          <Link href="/live" className="text-xs font-black uppercase text-red-600 hover:underline">
            Veure tot el Live &rarr;
          </Link>
        </div>
      </div>

      {itemsToShow.length > 0 ? (
        <div className="mt-5 space-y-3">
          {!isActiveLive && archived.length > 0 && (
            <p className="text-xs font-semibold text-gray-500">
              Historial dels trams registrats durant el seguiment en directe d&apos;aquesta prova:
            </p>
          )}
          {itemsToShow.map((u) => {
            const isFinal = /classificaci[oó]\s*(?:final|provisional)|^final\b/i.test(String(u.stage || ""));
            const displayPos = u.category_position ?? u.position;
            const hasMedal = displayPos === 1 || displayPos === 2 || displayPos === 3;

            return (
              <div
                key={u.id}
                className={`rounded-xl p-4 shadow-xs transition ${
                  isFinal
                    ? isActiveLive
                      ? "bg-gradient-to-r from-red-700 to-gray-950 text-white border border-yellow-400/70"
                      : "border-2 border-yellow-400 bg-yellow-50/50 text-gray-900"
                    : isActiveLive
                      ? "bg-gray-950 text-white hover:bg-gray-900"
                      : "border border-gray-200 bg-gray-50 text-gray-900"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-black">
                  <span className={isActiveLive ? "text-yellow-400" : "text-gray-900"}>
                    {isFinal ? `🏁 ${u.stage}` : u.stage || "Tram"} · {u.drivers?.name || "VelociCAT"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {hasMedal ? (
                      <LaurelBadge position={displayPos} size={isFinal ? "sm" : "xs"} />
                    ) : !isFinal && displayPos != null ? (
                      <span className="rounded bg-yellow-400 px-2 py-0.5 text-xs font-black text-gray-950">
                        P{displayPos}
                      </span>
                    ) : null}
                  </div>
                </div>
                {(u.time || u.gap || u.message) && (
                  <p className={`mt-2 text-sm ${isActiveLive ? "text-gray-300" : "text-gray-700"}`}>
                    {u.message && (
                      <span
                        className={`block ${
                          isFinal
                            ? isActiveLive
                              ? "font-bold text-white"
                              : "font-bold text-gray-900"
                            : isActiveLive
                              ? "text-gray-300"
                              : "text-gray-600"
                        }`}
                      >
                        {u.message}
                      </span>
                    )}
                    {(u.time || u.gap) && (
                      <span
                        className={`mt-1 inline-block font-mono ${
                          isFinal ? "text-xs opacity-80" : "text-sm font-bold"
                        }`}
                      >
                        {u.time && <>⏱️ {u.time}</>}
                        {u.gap && (
                          <span className={isActiveLive ? "text-gray-400" : "text-gray-500"}>
                            {" "}
                            (dif: {u.gap})
                          </span>
                        )}
                      </span>
                    )}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-5 rounded-xl border-2 border-dashed border-gray-200 p-8 text-center">
          <p className="font-bold text-gray-500">
            {isPastEvent
              ? "Aquesta prova ja ha finalitzat i no té registres de seguiment en directe."
              : "El seguiment en directe s'activarà durant la prova."}
          </p>
          {!isPastEvent && (
            <p className="mt-1 text-xs text-gray-400">
              Les actualitzacions de temps tram a tram es publicaran automàticament aquí i a Rally LIVE.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
