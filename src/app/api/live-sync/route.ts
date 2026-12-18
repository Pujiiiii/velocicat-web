import { NextRequest, NextResponse } from "next/server";
import { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "../../../utils/supabase";
import { getSupabaseAdminClient, getSupabaseClientWithToken } from "../../../utils/supabaseAdmin";
import {
  extractPdeRacingMultiDriverTimes,
  fetchPdeRacingCatalog,
  isPdeRacingUrl,
  matchBestPdeCatalogEvent,
  parsePdeRacingUrl,
} from "../../../utils/pdeRacing";

export const maxDuration = 30;

const SYNC_INTERVAL_MS = 90_000; // Màxim 1 sincronització automàtica cada 90 segons per sessió

interface TrackingSessionRow {
  id: number;
  event_id: number;
  source_mode: string;
  source_url: string | null;
  pde_event_id: number | null;
  pde_event_title: string | null;
  pde_category_mode: string | null;
  driver_ids: number[] | null;
  is_active: boolean;
  last_synced_at: string | null;
  last_sync_summary: string | null;
  last_error: string | null;
  rally_events?: { name?: string | null } | Array<{ name?: string | null }> | null;
}

interface SyncStagePayload {
  driverId: number | null;
  stage: string;
  time: string | null;
  gap: string | null;
  position: number | null;
  category_position: number | null;
  category_name: string | null;
  entry_type: "stage" | "final";
  message: string | null;
}

function isMissingTableError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const msg = String(err.message || "").toLowerCase();
  return (
    err.code === "42P01" ||
    err.code === "PGRST205" ||
    msg.includes("live_tracking_sessions") && (msg.includes("does not exist") || msg.includes("schema cache"))
  );
}

function isFinalStageLabel(stage?: string | null): boolean {
  return /classificaci[oó]\s*(?:final|provisional)|^final\b/i.test(String(stage || "").trim());
}

async function verifyAdminBearer(req: NextRequest): Promise<{ token: string } | NextResponse> {
  const authHeader = req.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    return NextResponse.json({ error: "Sessió no vàlida o no autenticada." }, { status: 401 });
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);
  if (error || !user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Accés restringit només a administradors." }, { status: 403 });
  }
  return { token };
}

async function runSyncForSession(
  db: SupabaseClient,
  session: TrackingSessionRow
): Promise<{
  eventId: number;
  inserted: number;
  updated: number;
  totalDetected: number;
  summary: string;
  pdeEventId: number | null;
  pdeEventTitle: string | null;
}> {
  const evRel = Array.isArray(session.rally_events) ? session.rally_events[0] : session.rally_events;
  const rallyName = evRel?.name?.trim() || "";

  // 1. Resoldre pilots a rastrejar
  const wantedIds = Array.isArray(session.driver_ids)
    ? session.driver_ids.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0)
    : [];

  let driverQuery = db.from("drivers").select("id,name,timing_name");
  if (wantedIds.length > 0) {
    driverQuery = driverQuery.in("id", wantedIds);
  } else {
    driverQuery = driverQuery.eq("published", true);
  }

  let { data: driverRows, error: drvErr } = await driverQuery;
  if (drvErr && /timing_name/i.test(drvErr.message)) {
    let fallbackQuery = db.from("drivers").select("id,name");
    fallbackQuery = wantedIds.length > 0 ? fallbackQuery.in("id", wantedIds) : fallbackQuery.eq("published", true);
    const fb = await fallbackQuery;
    driverRows = (fb.data || []).map((d) => ({ ...d, timing_name: null }));
    drvErr = fb.error;
  }
  if (drvErr) throw new Error(`Error carregant pilots: ${drvErr.message}`);

  const targetDrivers = (driverRows || [])
    .map((d: { id: number; name: string; timing_name?: string | null }) => ({
      id: Number(d.id),
      name: String(d.name || "").trim(),
      timingName: d.timing_name ? String(d.timing_name).trim() : null,
    }))
    .filter((d) => d.name.length > 0);

  if (targetDrivers.length === 0) {
    throw new Error("No hi ha cap pilot seleccionat per rastrejar.");
  }

  // 2. Extreure temps (PDE-Racing natiu)
  const stagesToUpsert: SyncStagePayload[] = [];
  let resolvedPdeId = session.pde_event_id ? Number(session.pde_event_id) : null;
  let resolvedPdeTitle = session.pde_event_title || null;

  const isPde =
    session.source_mode === "pde" ||
    Boolean(resolvedPdeId) ||
    Boolean(session.source_url && isPdeRacingUrl(session.source_url));

  if (isPde) {
    const parsedUrl = session.source_url
      ? parsePdeRacingUrl(session.source_url)
      : { eventId: null, trophyId: null, stageNum: null };

    if (!resolvedPdeId) {
      resolvedPdeId = parsedUrl.eventId;
    }

    if (!resolvedPdeId) {
      const catalog = await fetchPdeRacingCatalog();
      const best = matchBestPdeCatalogEvent(catalog.events, catalog.featuredEventId, rallyName);
      if (!best) {
        throw new Error("No s'ha trobat cap rally disponible a PDE-Racing.");
      }
      resolvedPdeId = best.id;
    }

    const catMode =
      session.pde_category_mode?.trim() ||
      (parsedUrl.trophyId ? String(parsedUrl.trophyId) : "auto");

    const pdeResult = await extractPdeRacingMultiDriverTimes({
      eventId: resolvedPdeId,
      drivers: targetDrivers,
      categoryMode: catMode,
    });

    resolvedPdeTitle = pdeResult.eventTitle;

    for (const st of pdeResult.stages) {
      const baseMsg = String(st.message || "").trim();
      const catTag = st.category_name?.trim() || "";
      const finalMsg =
        catTag && !/categoria\s*:/i.test(baseMsg)
          ? baseMsg
            ? `${baseMsg} · Categoria: ${catTag}`
            : `Categoria: ${catTag}`
          : baseMsg || null;

      stagesToUpsert.push({
        driverId: st.driverId ?? null,
        stage: st.stage,
        time: st.time,
        gap: st.gap,
        position: null,
        category_position: st.category_position,
        category_name: st.category_name || null,
        entry_type: st.entry_type,
        message: finalMsg,
      });
    }
  } else {
    throw new Error(
      "El seguiment automàtic en segon pla requereix PDE-Racing (mode PDE-Racing o URL de pde-racing.com)."
    );
  }

  // 3. Upsert intel·ligent a live_updates (actualitzant Provisional -> Final sense duplicats)
  const { data: existingRows, error: exErr } = await db
    .from("live_updates")
    .select("id,driver_id,stage,time,gap,position,category_position,message,is_live")
    .eq("event_id", session.event_id);

  if (exErr) throw new Error(`Error consultant live_updates: ${exErr.message}`);

  const currentRows = (existingRows || []) as Array<{
    id: number;
    driver_id: number | null;
    stage: string | null;
    time: string | null;
    gap: string | null;
    position: number | null;
    category_position: number | null;
    message: string | null;
    is_live: boolean;
  }>;

  let inserted = 0;
  let updated = 0;

  for (const st of stagesToUpsert) {
    const isFinal = st.entry_type === "final" || isFinalStageLabel(st.stage);
    const normStage = st.stage.trim().toUpperCase();

    const existing = currentRows.find((r) => {
      const sameDriver =
        st.driverId != null ? Number(r.driver_id) === st.driverId : r.driver_id == null;
      if (!sameDriver) return false;
      if (isFinal) return isFinalStageLabel(r.stage);
      return String(r.stage || "").trim().toUpperCase() === normStage;
    });

    const payload = {
      event_id: session.event_id,
      driver_id: st.driverId,
      stage: st.stage,
      time: st.time,
      gap: st.gap,
      position: st.position,
      category_position: st.category_position,
      message: st.message || "Temps registrat",
      is_live: true,
    };

    if (existing) {
      const changed =
        existing.stage !== payload.stage ||
        existing.time !== payload.time ||
        existing.gap !== payload.gap ||
        existing.category_position !== payload.category_position ||
        existing.position !== payload.position ||
        existing.message !== payload.message ||
        !existing.is_live;

      if (changed) {
        const { error: updErr } = await db
          .from("live_updates")
          .update(payload)
          .eq("id", existing.id);
        if (updErr) throw new Error(`Error actualitzant tram ${st.stage}: ${updErr.message}`);
        existing.stage = payload.stage;
        existing.time = payload.time;
        existing.gap = payload.gap;
        existing.category_position = payload.category_position;
        existing.position = payload.position;
        existing.message = payload.message;
        existing.is_live = true;
        updated++;
      }
    } else {
      const { data: insRow, error: insErr } = await db
        .from("live_updates")
        .insert(payload)
        .select("id")
        .single();
      if (insErr) throw new Error(`Error inserint tram ${st.stage}: ${insErr.message}`);
      currentRows.push({
        id: Number(insRow?.id || 0),
        ...payload,
      });
      inserted++;
    }
  }

  const stageOnlyCount = stagesToUpsert.filter((s) => s.entry_type !== "final").length;
  const finalCount = stagesToUpsert.filter((s) => s.entry_type === "final").length;
  const summary =
    stagesToUpsert.length === 0
      ? `Esperant primers trams cronometrats a ${resolvedPdeTitle || "PDE-Racing"}`
      : inserted > 0 || updated > 0
        ? `Actualitzat (${inserted} nous, ${updated} modificats) · ${stageOnlyCount} trams + ${finalCount} finals`
        : `Al dia · ${stageOnlyCount} trams + ${finalCount} finals`;

  const nowIso = new Date().toISOString();
  await db
    .from("live_tracking_sessions")
    .update({
      pde_event_id: resolvedPdeId,
      pde_event_title: resolvedPdeTitle,
      last_synced_at: nowIso,
      last_sync_summary: summary,
      last_error: null,
      updated_at: nowIso,
    })
    .eq("id", session.id);

  return {
    eventId: session.event_id,
    inserted,
    updated,
    totalDetected: stagesToUpsert.length,
    summary,
    pdeEventId: resolvedPdeId,
    pdeEventTitle: resolvedPdeTitle,
  };
}

/**
 * GET /api/live-sync
 * Endpoint públic amb throttle (cada 90s) que sincronitza automàticament en segon pla
 * qualsevol sessió de seguiment activa sense necessitat que l'admin tingui la pestanya oberta.
 * També admet un ping extern opcional (?secret=<LIVE_SYNC_SECRET> o Authorization: Bearer <LIVE_SYNC_SECRET>).
 */
export async function GET(req: NextRequest) {
  try {
    const adminClient = getSupabaseAdminClient();
    const readClient = adminClient || supabase;

    const { data: sessions, error } = await readClient
      .from("live_tracking_sessions")
      .select("*,rally_events(name)")
      .eq("is_active", true);

    if (error) {
      if (isMissingTableError(error)) {
        return NextResponse.json({
          active: false,
          synced: false,
          tableMissing: true,
        });
      }
      console.error("Error llegint live_tracking_sessions a GET /api/live-sync:", error);
      return NextResponse.json({ active: false, synced: false, error: "Error consultant el seguiment en directe." }, { status: 500 });
    }

    const activeSessions = (sessions || []) as unknown as TrackingSessionRow[];
    if (activeSessions.length === 0) {
      return NextResponse.json({ active: false, synced: false });
    }

    if (!adminClient) {
      return NextResponse.json({
        active: true,
        synced: false,
        needsServiceRoleKey: true,
        activeCount: activeSessions.length,
      });
    }

    // Comprovem si arriba un cron secret explícit per capçalera Authorization (evita secrets en URL/logs)
    const cronSecret = process.env.LIVE_SYNC_SECRET?.trim();
    const providedSecret = req.headers.get("authorization")?.startsWith("Bearer ")
      ? req.headers.get("authorization")!.slice(7).trim()
      : "";
    const bypassThrottle =
      Boolean(cronSecret && providedSecret && cronSecret === providedSecret) &&
      req.nextUrl.searchParams.get("force") === "1";

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const cutoffIso = new Date(nowMs - SYNC_INTERVAL_MS).toISOString();

    const results: Array<{
      eventId: number;
      synced: boolean;
      throttled?: boolean;
      inserted?: number;
      updated?: number;
      summary?: string;
      error?: string;
    }> = [];

    for (const session of activeSessions) {
      if (!bypassThrottle) {
        // Adquirim el lock atòmicament a Supabase perquè 50 visitants simultanis no dupliquin peticions
        const { data: claimed } = await adminClient
          .from("live_tracking_sessions")
          .update({ last_synced_at: nowIso, updated_at: nowIso })
          .eq("id", session.id)
          .eq("is_active", true)
          .or(`last_synced_at.is.null,last_synced_at.lt.${cutoffIso}`)
          .select("id");

        if (!claimed || claimed.length === 0) {
          results.push({ eventId: session.event_id, synced: false, throttled: true });
          continue;
        }
      }

      try {
        const res = await runSyncForSession(adminClient, session);
        results.push({
          eventId: session.event_id,
          synced: true,
          inserted: res.inserted,
          updated: res.updated,
          summary: res.summary,
        });
      } catch (syncErr: unknown) {
        const msg = syncErr instanceof Error ? syncErr.message : "Error desconegut sincronitzant.";
        await adminClient
          .from("live_tracking_sessions")
          .update({
            last_error: msg,
            updated_at: new Date().toISOString(),
          })
          .eq("id", session.id);
        results.push({ eventId: session.event_id, synced: false, error: msg });
      }
    }

    return NextResponse.json({
      active: true,
      synced: results.some((r) => r.synced),
      results,
    });
  } catch (err: unknown) {
    console.error("Error a GET /api/live-sync:", err);
    return NextResponse.json(
      { active: false, synced: false, error: "Error intern del servidor." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/live-sync (només administradors)
 * Accions:
 *  - status: retorna la sessió activa + si SUPABASE_SERVICE_ROLE_KEY està configurada
 *  - activate: activa el seguiment automàtic d'un rally i executa la primera sincronització
 *  - sync: força una sincronització immediata de la sessió activa
 *  - stop: atura el seguiment automàtic
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await verifyAdminBearer(req);
    if (auth instanceof NextResponse) return auth;

    const adminClient = getSupabaseAdminClient();
    const db = adminClient || getSupabaseClientWithToken(auth.token);
    if (!db) {
      return NextResponse.json({ error: "Configuració de Supabase incompleta." }, { status: 500 });
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "status");

    if (action === "status") {
      const { data, error } = await db
        .from("live_tracking_sessions")
        .select("*,rally_events(name)")
        .eq("is_active", true)
        .order("updated_at", { ascending: false })
        .limit(1);

      if (error) {
        if (isMissingTableError(error)) {
          return NextResponse.json({
            success: true,
            tableMissing: true,
            serviceRoleConfigured: Boolean(adminClient),
            activeSession: null,
          });
        }
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        tableMissing: false,
        serviceRoleConfigured: Boolean(adminClient),
        activeSession: (data && data[0]) || null,
      });
    }

    if (action === "stop") {
      const eventId = body.eventId ? Number(body.eventId) : null;
      let q = db
        .from("live_tracking_sessions")
        .update({ is_active: false, updated_at: new Date().toISOString() });
      q = eventId ? q.eq("event_id", eventId) : q.eq("is_active", true);

      const { error } = await q;
      if (error && !isMissingTableError(error)) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({
        success: true,
        serviceRoleConfigured: Boolean(adminClient),
      });
    }

    if (action === "activate") {
      const eventId = Number(body.eventId);
      if (!Number.isInteger(eventId) || eventId <= 0) {
        return NextResponse.json({ error: "Selecciona un rally vàlid." }, { status: 400 });
      }

      const driverIds = Array.isArray(body.driverIds)
        ? body.driverIds.map((v: unknown) => Number(v)).filter((n: number) => Number.isInteger(n) && n > 0)
        : [];

      if (driverIds.length === 0) {
        return NextResponse.json(
          { error: "Marca com a mínim un pilot per rastrejar." },
          { status: 400 }
        );
      }

      // Desactivem altres sessions actives anteriors per mantenir 1 rally actiu net
      await db
        .from("live_tracking_sessions")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("is_active", true)
        .neq("event_id", eventId);

      const nowIso = new Date().toISOString();
      const upsertPayload = {
        event_id: eventId,
        source_mode: body.sourceMode === "url" ? "url" : "pde",
        source_url: typeof body.sourceUrl === "string" && body.sourceUrl.trim() ? body.sourceUrl.trim() : null,
        pde_event_id:
          body.pdeEventId != null && Number.isInteger(Number(body.pdeEventId)) && Number(body.pdeEventId) > 0
            ? Number(body.pdeEventId)
            : null,
        pde_event_title:
          typeof body.pdeEventTitle === "string" && body.pdeEventTitle.trim()
            ? body.pdeEventTitle.trim()
            : null,
        pde_category_mode:
          typeof body.pdeCategoryMode === "string" && body.pdeCategoryMode.trim()
            ? body.pdeCategoryMode.trim()
            : "auto",
        driver_ids: driverIds,
        is_active: true,
        last_error: null,
        updated_at: nowIso,
      };

      const { data: savedRow, error: saveErr } = await db
        .from("live_tracking_sessions")
        .upsert(upsertPayload, { onConflict: "event_id" })
        .select("*,rally_events(name)")
        .single();

      if (saveErr) {
        if (isMissingTableError(saveErr)) {
          return NextResponse.json(
            {
              tableMissing: true,
              error:
                "Cal executar el fitxer supabase/live-tracking-sessions.sql a Supabase abans d'activar el seguiment automàtic.",
            },
            { status: 400 }
          );
        }
        return NextResponse.json({ error: saveErr.message }, { status: 500 });
      }

      // Primera sincronització immediata
      let syncResult = null;
      let syncError: string | null = null;
      try {
        syncResult = await runSyncForSession(db, savedRow as unknown as TrackingSessionRow);
      } catch (e: unknown) {
        syncError = e instanceof Error ? e.message : "Error en la primera sincronització.";
        await db
          .from("live_tracking_sessions")
          .update({ last_error: syncError, updated_at: new Date().toISOString() })
          .eq("id", savedRow.id);
      }

      const { data: refreshed } = await db
        .from("live_tracking_sessions")
        .select("*,rally_events(name)")
        .eq("id", savedRow.id)
        .single();

      return NextResponse.json({
        success: true,
        serviceRoleConfigured: Boolean(adminClient),
        activeSession: refreshed || savedRow,
        syncResult,
        syncError,
      });
    }

    if (action === "sync") {
      const eventId = body.eventId ? Number(body.eventId) : null;
      let q = db.from("live_tracking_sessions").select("*,rally_events(name)").eq("is_active", true);
      if (eventId) q = q.eq("event_id", eventId);

      const { data: rows, error } = await q.limit(1);
      if (error) {
        if (isMissingTableError(error)) {
          return NextResponse.json({ tableMissing: true, error: "Falta executar live-tracking-sessions.sql" }, { status: 400 });
        }
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      const target = rows?.[0] as unknown as TrackingSessionRow | undefined;
      if (!target) {
        return NextResponse.json({ error: "No hi ha cap seguiment automàtic actiu." }, { status: 404 });
      }

      try {
        const syncResult = await runSyncForSession(db, target);
        const { data: refreshed } = await db
          .from("live_tracking_sessions")
          .select("*,rally_events(name)")
          .eq("id", target.id)
          .single();

        return NextResponse.json({
          success: true,
          serviceRoleConfigured: Boolean(adminClient),
          activeSession: refreshed || target,
          syncResult,
        });
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Error sincronitzant.";
        await db
          .from("live_tracking_sessions")
          .update({ last_error: msg, updated_at: new Date().toISOString() })
          .eq("id", target.id);
        return NextResponse.json({ error: msg }, { status: 502 });
      }
    }

    return NextResponse.json({ error: "Acció no reconeguda." }, { status: 400 });
  } catch (err: unknown) {
    console.error("Error a POST /api/live-sync:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error intern del servidor." },
      { status: 500 }
    );
  }
}
