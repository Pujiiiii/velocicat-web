"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { supabase } from "../../utils/supabase";
import EventRecommendationsModal from "../../components/admin/EventRecommendationsModal";
import LaurelBadge from "../../components/LaurelBadge";
import { CONTACT_SUBJECTS, resolveContactSubject } from "../../utils/contactSubjects";

type Row = Record<string, any>;
type Option = {
  id: number;
  label: string;
  timingName?: string;
  eventType?: string;
  slug?: string;
  carId?: number;
  ownedCarIds?: number[];
  role?: string;
  fiaGroup?: string;
  startDate?: string;
};
type Relations = { events: Option[]; drivers: Option[]; cars: Option[] };

type Tab =
  | "vehicles"
  | "events"
  | "bookings"
  | "contacts"
  | "drivers"
  | "results"
  | "live"
  | "profile";

const tabMeta: Record<Tab, { label: string; icon: string; subtitle: string }> = {
  vehicles: {
    label: "Vehicles",
    icon: "🏎️",
    subtitle: "Gestiona el Ford Focus de cessió, els cotxes en propietat dels pilots i les fotografies",
  },
  events: {
    label: "Calendari",
    icon: "📅",
    subtitle: "Proves oficials, dates del calendari mensual, assignació de vehicles i recomanacions IA",
  },
  bookings: {
    label: "Cessió / Reserves",
    icon: "📋",
    subtitle: "Sol·licituds de cessió dels vehicles de competició des del calendari",
  },
  contacts: {
    label: "Missatges",
    icon: "💬",
    subtitle: "Consultes rebudes del formulari web, consentiments RGPD i estat de sincronització amb Brevo",
  },
  drivers: {
    label: "Pilots",
    icon: "👥",
    subtitle: "Perfils públics, fotografia d'en Pau Riera (Junior Team) i cotxes en propietat",
  },
  results: {
    label: "Palmarès",
    icon: "🏆",
    subtitle: "Resultats oficials vinculats al palmarès de cada pilot (amb corones de podi) i fitxes de rally",
  },
  live: {
    label: "Rally LIVE",
    icon: "🔴",
    subtitle: "Seguiment en directe, extracció automàtica de cronos i consolidació al palmarès",
  },
  profile: {
    label: "Xarxes / Footer",
    icon: "⚙️",
    subtitle: "Enllaços de xarxes socials que apareixen al peu de pàgina de tota la web",
  },
};

const cmsTableOf: Record<string, string> = {
  profile: "team_profile",
  drivers: "drivers",
  results: "rally_results",
  live: "live_updates",
  contacts: "contact_messages",
};

const requiredFields: Partial<Record<Tab, string[]>> = {
  drivers: ["name", "role"],
  results: ["season"],
  live: ["event_id", "message"],
};

function sortDriverRows(rows: Row[]): Row[] {
  return [...rows].sort((a, b) => {
    const aHas = a.sort_order !== null && a.sort_order !== undefined && Number.isFinite(Number(a.sort_order));
    const bHas = b.sort_order !== null && b.sort_order !== undefined && Number.isFinite(Number(b.sort_order));
    if (aHas && bHas) {
      const diff = Number(a.sort_order) - Number(b.sort_order);
      if (diff !== 0) return diff;
    } else if (aHas) {
      return -1;
    } else if (bHas) {
      return 1;
    }
    return String(a.name || "").localeCompare(String(b.name || ""), "ca", { sensitivity: "base" });
  });
}

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [activeTab, setActiveTab] = useState<Tab>("vehicles");

  // Dades principals
  const [cotxes, setCotxes] = useState<any[]>([]);
  const [esdeveniments, setEsdeveniments] = useState<any[]>([]);
  const [reserves, setReserves] = useState<any[]>([]);
  const [contactesNousCount, setContactesNousCount] = useState(0);
  const [resultatsTotalCount, setResultatsTotalCount] = useState(0);

  // CMS
  const [cmsRows, setCmsRows] = useState<Row[]>([]);
  const [editingItem, setEditingItem] = useState<Row | null>(null);
  const [relations, setRelations] = useState<Relations>({ events: [], drivers: [], cars: [] });
  const [driverOrderStatus, setDriverOrderStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [draggedDriverId, setDraggedDriverId] = useState<number | null>(null);
  const [dragOverDriverId, setDragOverDriverId] = useState<number | null>(null);
  const activeTabRef = useRef<Tab>(activeTab);
  const driverSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const driverSavedBadgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const driverSaveSeqRef = useRef(0);
  const driverRollbackRowsRef = useRef<Row[] | null>(null);
  const pendingDriversSaveRef = useRef<Row[] | null>(null);
  const [carFilterResults, setCarFilterResults] = useState<number | "all">("all");
  const [driverFilterResults, setDriverFilterResults] = useState<number | "all">("all");
  const [liveStatusFilter, setLiveStatusFilter] = useState<"active" | "archived" | "all">("active");
  const [liveEventFilter, setLiveEventFilter] = useState<number | "all">("all");
  const [cleaningLive, setCleaningLive] = useState(false);
  const [contactSubjectFilter, setContactSubjectFilter] = useState<string>("all");
  const [contactStatusFilter, setContactStatusFilter] = useState<"all" | "new">("all");
  const [mostrarModalConsolidar, setMostrarModalConsolidar] = useState(false);
  const [mostrarGuiaLive, setMostrarGuiaLive] = useState(false);
  const [consolidarEventId, setConsolidarEventId] = useState<number | null>(null);
  const [recomanacionsEvent, setRecomanacionsEvent] = useState<any | null>(null);
  const [allContacts, setAllContacts] = useState<any[]>([]);

  // ESTATS MODAL COTXES
  const [mostrarModalCotxe, setMostrarModalCotxe] = useState(false);
  const [cotxeEditant, setCotxeEditant] = useState<any>(null);
  const [formCotxe, setFormCotxe] = useState<{
    model: string;
    fia_group: string;
    rentable_rally: boolean;
    rentable_sprint: boolean;
    status: string;
    ownership: string;
    photos: string[];
  }>({
    model: "",
    fia_group: "",
    rentable_rally: true,
    rentable_sprint: false,
    status: "disponible",
    ownership: "escuderia",
    photos: [],
  });
  const [arxiusFotos, setArxiusFotos] = useState<FileList | null>(null);
  const [pujantFotos, setPujantFotos] = useState(false);
  const [errorModalCotxe, setErrorModalCotxe] = useState("");

  // ESTATS MODAL ESDEVENIMENTS
  const [mostrarModalEvent, setMostrarModalEvent] = useState(false);
  const [eventEditant, setEventEditant] = useState<any>(null);
  const [formEvent, setFormEvent] = useState<{
    name: string;
    start_date: string;
    end_date: string;
    event_type: string;
    assigned_cars: number[];
  }>({
    name: "",
    start_date: "",
    end_date: "",
    event_type: "rally",
    assigned_cars: [],
  });

  // Carregar relations
  const loadRelations = useCallback(async () => {
    const [eventsRes, driversRes, carsRes] = await Promise.all([
      supabase.from("rally_events").select("id,name,start_date,event_type").order("start_date", { ascending: false }),
      supabase.from("drivers").select("id,name,timing_name,slug,car_id,owned_car_ids,role").order("name"),
      supabase.from("rally_cars").select("id,model,fia_group").order("model"),
    ]);

    setRelations({
      events: (eventsRes.data || []).map((e: any) => ({
        id: Number(e.id),
        label: String(e.name) + (e.start_date ? " · " + e.start_date : ""),
        eventType: e.event_type,
        startDate: e.start_date,
      })),
      drivers: (driversRes.data || []).map((d: any) => {
        const ownedCarIds = Array.from(
          new Set([
            ...(d.car_id ? [Number(d.car_id)] : []),
            ...(Array.isArray(d.owned_car_ids) ? d.owned_car_ids.map((id: unknown) => Number(id)) : []),
          ])
        ).filter((id) => Number.isInteger(id));
        return {
          id: Number(d.id),
          label: String(d.name),
          timingName: d.timing_name ? String(d.timing_name).trim() : undefined,
          slug: d.slug ? String(d.slug) : undefined,
          carId: d.car_id ? Number(d.car_id) : undefined,
          ownedCarIds,
          role: d.role,
        };
      }),
      cars: (carsRes.data || []).map((c: any) => ({
        id: Number(c.id),
        label: String(c.model) + (c.fia_group ? " · " + c.fia_group : ""),
        fiaGroup: c.fia_group,
      })),
    });
  }, []);

  const carregarCotxes = useCallback(async () => {
    const { data } = await supabase.from("rally_cars").select("*").order("model");
    if (data) setCotxes(data);
  }, []);

  const carregarEsdeveniments = useCallback(async () => {
    const { data } = await supabase.from("rally_events").select("*").order("start_date", { ascending: true });
    if (data) setEsdeveniments(data);
  }, []);

  const carregarReserves = useCallback(async () => {
    const { data } = await supabase
      .from("event_bookings")
      .select("*, customers(*), rally_cars(model), rally_events(name, start_date)")
      .order("id", { ascending: false });
    if (data) setReserves(data);
  }, []);

  const carregarComptadors = useCallback(async () => {
    const [msgRes, resRes] = await Promise.all([
      supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new"),
      supabase.from("rally_results").select("id", { count: "exact", head: true }),
    ]);
    if (msgRes.count !== null) setContactesNousCount(msgRes.count);
    if (resRes.count !== null) setResultatsTotalCount(resRes.count);
  }, []);

  const carregarContactes = useCallback(async () => {
    const { data } = await supabase.from("contact_messages").select("*").order("created_at", { ascending: false });
    if (data) setAllContacts(data);
  }, []);

  // Carregar CMS Rows
  const carregarCmsRows = useCallback(async (tabName: Tab) => {
    const table = cmsTableOf[tabName];
    if (!table) return;

    let q = supabase.from(table).select("*");
    if (tabName === "profile") q = q.order("id").limit(1);
    else if (tabName === "results") q = q.order("season", { ascending: false }).order("id", { ascending: false });
    else if (tabName === "live" || tabName === "contacts") q = q.order("created_at", { ascending: false });
    else q = q.order("id", { ascending: false });

    const { data, error: qErr } = await q;
    if (qErr) {
      setError("No s’ha pogut carregar les dades: " + qErr.message);
    } else {
      const rows = (data || []) as Row[];
      setCmsRows(tabName === "drivers" ? sortDriverRows(rows) : rows);
    }
  }, []);

  const persistDriversOrder = useCallback(async (orderedRows: Row[], resetToAlphabetical = false) => {
    const seq = ++driverSaveSeqRef.current;
    const rollbackSnapshot = driverRollbackRowsRef.current;
    pendingDriversSaveRef.current = null;

    if (driverSavedBadgeTimerRef.current) {
      clearTimeout(driverSavedBadgeTimerRef.current);
      driverSavedBadgeTimerRef.current = null;
    }

    setDriverOrderStatus("saving");
    setError("");

    const prevById = new Map<number, number | null>();
    if (rollbackSnapshot) {
      for (const row of rollbackSnapshot) {
        const parsed =
          row.sort_order !== null && row.sort_order !== undefined && Number.isFinite(Number(row.sort_order))
            ? Number(row.sort_order)
            : null;
        prevById.set(Number(row.id), parsed);
      }
    }

    const updates = orderedRows
      .map((row, idx) => ({
        id: Number(row.id),
        targetOrder: resetToAlphabetical ? null : idx + 1,
      }))
      .filter(({ id, targetOrder }) => !prevById.has(id) || prevById.get(id) !== targetOrder);

    try {
      if (updates.length > 0) {
        const results = await Promise.all(
          updates.map(({ id, targetOrder }) =>
            supabase.from("drivers").update({ sort_order: targetOrder }).eq("id", id)
          )
        );
        const failed = results.find((r) => r.error);
        if (failed?.error) throw failed.error;
      }

      if (seq !== driverSaveSeqRef.current) return;
      driverRollbackRowsRef.current = null;
      setDriverOrderStatus("saved");
      driverSavedBadgeTimerRef.current = setTimeout(() => {
        setDriverOrderStatus((curr) => (curr === "saved" ? "idle" : curr));
      }, 2600);
    } catch (err: any) {
      if (seq !== driverSaveSeqRef.current) return;
      if (rollbackSnapshot && activeTabRef.current === "drivers") {
        setCmsRows(rollbackSnapshot);
      }
      driverRollbackRowsRef.current = null;
      setDriverOrderStatus("error");
      const msg = String(err?.message || "Error desconegut");
      if (err?.code === "42703" || err?.code === "PGRST204" || msg.toLowerCase().includes("sort_order")) {
        setError(
          "Cal executar el fitxer supabase/driver-sort-order.sql a Supabase abans de poder desar l'ordre dels pilots."
        );
      } else {
        setError("No s'ha pogut desar l'ordre dels pilots: " + msg);
      }
    }
  }, []);

  const applyDriversReorder = useCallback(
    (nextOrdered: Row[], immediate = false) => {
      if (driverSaveTimerRef.current) {
        clearTimeout(driverSaveTimerRef.current);
        driverSaveTimerRef.current = null;
      }
      if (!driverRollbackRowsRef.current) {
        driverRollbackRowsRef.current = cmsRows;
      }

      const normalized = nextOrdered.map((row, idx) => ({
        ...row,
        sort_order: idx + 1,
      }));

      setCmsRows(normalized);

      if (immediate) {
        void persistDriversOrder(normalized, false);
      } else {
        pendingDriversSaveRef.current = normalized;
        setDriverOrderStatus("saving");
        driverSaveTimerRef.current = setTimeout(() => {
          driverSaveTimerRef.current = null;
          void persistDriversOrder(normalized, false);
        }, 420);
      }
    },
    [cmsRows, persistDriversOrder]
  );

  const moveDriverByOffset = useCallback(
    (driverId: number, delta: -1 | 1) => {
      const idx = cmsRows.findIndex((r) => Number(r.id) === driverId);
      const targetIdx = idx + delta;
      if (idx < 0 || targetIdx < 0 || targetIdx >= cmsRows.length) return;
      const next = [...cmsRows];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      applyDriversReorder(next, false);
    },
    [cmsRows, applyDriversReorder]
  );

  const handleDriverDrop = useCallback(
    (targetDriverId: number) => {
      if (draggedDriverId === null || draggedDriverId === targetDriverId) {
        setDraggedDriverId(null);
        setDragOverDriverId(null);
        return;
      }
      const fromIdx = cmsRows.findIndex((r) => Number(r.id) === draggedDriverId);
      const toIdx = cmsRows.findIndex((r) => Number(r.id) === targetDriverId);
      setDraggedDriverId(null);
      setDragOverDriverId(null);
      if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;

      const next = [...cmsRows];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      applyDriversReorder(next, true);
    },
    [cmsRows, draggedDriverId, applyDriversReorder]
  );

  const resetDriversOrderAlphabetical = useCallback(() => {
    if (driverSaveTimerRef.current) {
      clearTimeout(driverSaveTimerRef.current);
      driverSaveTimerRef.current = null;
    }
    if (!driverRollbackRowsRef.current) {
      driverRollbackRowsRef.current = cmsRows;
    }

    const cleared = sortDriverRows(
      cmsRows.map((row) => ({
        ...row,
        sort_order: null,
      }))
    );

    setCmsRows(cleared);
    void persistDriversOrder(cleared, true);
  }, [cmsRows, persistDriversOrder]);

  useEffect(() => {
    const prevTab = activeTabRef.current;
    activeTabRef.current = activeTab;
    if (prevTab === "drivers" && activeTab !== "drivers") {
      if (driverSaveTimerRef.current) {
        clearTimeout(driverSaveTimerRef.current);
        driverSaveTimerRef.current = null;
      }
      if (pendingDriversSaveRef.current) {
        void persistDriversOrder(pendingDriversSaveRef.current, false);
      }
      setDraggedDriverId(null);
      setDragOverDriverId(null);
    }
  }, [activeTab, persistDriversOrder]);

  useEffect(() => {
    return () => {
      if (driverSaveTimerRef.current) clearTimeout(driverSaveTimerRef.current);
      if (driverSavedBadgeTimerRef.current) clearTimeout(driverSavedBadgeTimerRef.current);
    };
  }, []);

  // Auth initialization
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      const admin = s?.user?.app_metadata?.role === "admin";
      setSession(s);
      setIsAdmin(admin);
      setLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      const admin = s?.user?.app_metadata?.role === "admin";
      setSession(s);
      setIsAdmin(admin);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Dades quan entra admin
  useEffect(() => {
    if (session && isAdmin) {
      carregarCotxes();
      carregarEsdeveniments();
      carregarReserves();
      carregarContactes();
      carregarComptadors();
      loadRelations();
    }
  }, [session, isAdmin, carregarCotxes, carregarEsdeveniments, carregarReserves, carregarContactes, carregarComptadors, loadRelations]);

  // Canvi de pestanya CMS
  useEffect(() => {
    if (session && isAdmin && cmsTableOf[activeTab]) {
      carregarCmsRows(activeTab);
    }
  }, [session, isAdmin, activeTab, carregarCmsRows]);

  // LOGIN & LOGOUT
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) setError("Correu o contrasenya incorrectes.");
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  // --- COTXES ---
  const obrirModalNouCotxe = () => {
    setCotxeEditant(null);
    setFormCotxe({
      model: "",
      fia_group: "",
      rentable_rally: true,
      rentable_sprint: false,
      status: "disponible",
      ownership: "escuderia",
      photos: [],
    });
    setArxiusFotos(null);
    setErrorModalCotxe("");
    setMostrarModalCotxe(true);
  };

  const obrirModalEditarCotxe = (cotxe: any) => {
    setCotxeEditant(cotxe);
    setFormCotxe({
      model: cotxe.model,
      fia_group: cotxe.fia_group,
      rentable_rally: cotxe.rentable_rally ?? true,
      rentable_sprint: cotxe.rentable_sprint ?? false,
      status: cotxe.status,
      ownership: cotxe.ownership || "escuderia",
      photos: cotxe.photos || [],
    });
    setArxiusFotos(null);
    setErrorModalCotxe("");
    setMostrarModalCotxe(true);
  };

  const desenllacarFoto = (index: number) => {
    const novesFotos = [...formCotxe.photos];
    novesFotos.splice(index, 1);
    setFormCotxe({ ...formCotxe, photos: novesFotos });
  };

  const moureFoto = (index: number, direccio: "esquerra" | "dreta") => {
    const novesFotos = [...formCotxe.photos];
    if (direccio === "esquerra" && index > 0) {
      const temp = novesFotos[index - 1];
      novesFotos[index - 1] = novesFotos[index];
      novesFotos[index] = temp;
    } else if (direccio === "dreta" && index < novesFotos.length - 1) {
      const temp = novesFotos[index + 1];
      novesFotos[index + 1] = novesFotos[index];
      novesFotos[index] = temp;
    }
    setFormCotxe({ ...formCotxe, photos: novesFotos });
  };

  const pujarFotosStorage = async (): Promise<string[] | null> => {
    if (!arxiusFotos || arxiusFotos.length === 0) return [];
    setErrorModalCotxe("");

    for (let i = 0; i < arxiusFotos.length; i++) {
      if (arxiusFotos[i].size > 8 * 1024 * 1024) {
        setErrorModalCotxe(`La imatge "${arxiusFotos[i].name}" supera el límit permès de 8 MB.`);
        return null;
      }
    }

    const {
      data: { session: s },
    } = await supabase.auth.getSession();
    if (!s?.access_token) {
      setErrorModalCotxe("Cal iniciar sessió per poder pujar imatges.");
      return null;
    }

    const urls: string[] = [];
    for (let i = 0; i < arxiusFotos.length; i++) {
      const formData = new FormData();
      formData.append("image", arxiusFotos[i]);

      try {
        const res = await fetch("/api/upload-image", {
          method: "POST",
          headers: { Authorization: `Bearer ${s.access_token}` },
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "No s'ha pogut pujar la imatge.");
        if (typeof data?.url !== "string") throw new Error("Resposta del servidor d'imatges no vàlida.");
        urls.push(data.url);
      } catch (e) {
        setErrorModalCotxe(e instanceof Error ? e.message : "Error desconegut pujant una imatge.");
        return null;
      }
    }
    return urls;
  };

  const guardarCotxe = async () => {
    if (!formCotxe.model.trim() || !formCotxe.fia_group.trim()) {
      setErrorModalCotxe("Omple el model i el grup FIA.");
      return;
    }
    setPujantFotos(true);
    const novesUrls = await pujarFotosStorage();
    if (novesUrls === null) {
      setPujantFotos(false);
      return;
    }
    const fotosFinals = [...formCotxe.photos, ...novesUrls];
    const dadesAGuardar = {
      model: formCotxe.model.trim(),
      fia_group: formCotxe.fia_group.trim(),
      status: formCotxe.status,
      ownership: formCotxe.ownership,
      rentable_rally: formCotxe.ownership === "escuderia" && formCotxe.rentable_rally,
      rentable_sprint: formCotxe.ownership === "escuderia" && formCotxe.rentable_sprint,
      photos: fotosFinals,
    };

    const result = cotxeEditant
      ? await supabase.from("rally_cars").update(dadesAGuardar).eq("id", cotxeEditant.id)
      : await supabase.from("rally_cars").insert([dadesAGuardar]);

    setPujantFotos(false);
    if (result.error) {
      setErrorModalCotxe("No s'ha pogut guardar el vehicle: " + result.error.message);
      return;
    }
    setMostrarModalCotxe(false);
    setSuccessMsg(cotxeEditant ? "Vehicle actualitzat correctament" : "Vehicle afegit correctament");
    carregarCotxes();
    loadRelations();
  };

  const eliminarCotxe = async (id: number) => {
    if (confirm("Estàs segur que vols eliminar aquest vehicle?")) {
      const { error: err } = await supabase.from("rally_cars").delete().eq("id", id);
      if (err) {
        setError("No s'ha pogut eliminar el vehicle: " + err.message);
        return;
      }
      setSuccessMsg("Vehicle eliminat correctament");
      carregarCotxes();
      loadRelations();
    }
  };

  const actualitzarEstatCotxe = async (id: number, nouEstat: string) => {
    const { error: err } = await supabase.from("rally_cars").update({ status: nouEstat }).eq("id", id);
    if (err) {
      setError("No s'ha pogut actualitzar l'estat del vehicle: " + err.message);
      return;
    }
    carregarCotxes();
  };

  // --- ESDEVENIMENTS ---
  const obrirModalNouEvent = () => {
    setEventEditant(null);
    setFormEvent({ name: "", start_date: "", end_date: "", event_type: "rally", assigned_cars: [] });
    setMostrarModalEvent(true);
  };

  const obrirModalEditarEvent = (event: any) => {
    setEventEditant(event);
    setFormEvent({
      name: event.name,
      start_date: event.start_date,
      end_date: event.end_date,
      event_type: event.event_type || "rally",
      assigned_cars: event.assigned_cars || [],
    });
    setMostrarModalEvent(true);
  };

  const guardarEsdeveniment = async () => {
    if (!formEvent.name || !formEvent.start_date || !formEvent.end_date) {
      alert("Omple els camps bàsics de la cursa.");
      return;
    }
    const result = eventEditant
      ? await supabase.from("rally_events").update(formEvent).eq("id", eventEditant.id)
      : await supabase.from("rally_events").insert([formEvent]);

    if (result.error) {
      setError("No s'ha pogut guardar l'esdeveniment: " + result.error.message);
      return;
    }
    setMostrarModalEvent(false);
    setSuccessMsg(eventEditant ? "Rally actualitzat" : "Rally creat correctament");
    carregarEsdeveniments();
    loadRelations();
  };

  const eliminarEsdeveniment = async (id: number) => {
    if (confirm("Estàs segur que vols cancel·lar i eliminar aquest esdeveniment?")) {
      const { error: err } = await supabase.from("rally_events").delete().eq("id", id);
      if (err) {
        setError("No s'ha pogut eliminar l'esdeveniment: " + err.message);
        return;
      }
      setSuccessMsg("Esdeveniment eliminat");
      carregarEsdeveniments();
      loadRelations();
    }
  };

  // --- RESERVES ---
  const actualitzarEstatReserva = async (id: number, nouEstat: string) => {
    const { error: err } = await supabase.from("event_bookings").update({ status: nouEstat }).eq("id", id);
    if (err) {
      setError("No s'ha pogut actualitzar la reserva: " + err.message);
      return;
    }
    setSuccessMsg("Estat de la reserva actualitzat a: " + nouEstat);
    carregarReserves();
  };

  const eliminarReserva = async (id: number) => {
    if (confirm("Segur que vols eliminar definitivament aquesta reserva?")) {
      const { error: err } = await supabase.from("event_bookings").delete().eq("id", id);
      if (err) {
        setError("No s'ha pogut eliminar la reserva: " + err.message);
        return;
      }
      setSuccessMsg("Reserva eliminada");
      carregarReserves();
    }
  };

  // --- CMS GENÈRIC (Resultats, Pilots, Notícies, etc.) ---
  function makeSlug(value: string) {
    return value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  const eliminarCmsItem = async (id: number) => {
    const table = cmsTableOf[activeTab];
    if (!table) return;
    if (!confirm("Vols eliminar aquest element? Aquesta acció no es pot desfer.")) return;

    if (activeTab === "drivers" && pendingDriversSaveRef.current) {
      if (driverSaveTimerRef.current) {
        clearTimeout(driverSaveTimerRef.current);
        driverSaveTimerRef.current = null;
      }
      await persistDriversOrder(
        pendingDriversSaveRef.current.filter((r) => Number(r.id) !== id),
        false
      );
    }

    const { error: err } = await supabase.from(table).delete().eq("id", id);
    if (err) {
      setError("No s’ha pogut eliminar l’element: " + err.message);
      return;
    }
    setSuccessMsg("Element eliminat correctament");
    carregarCmsRows(activeTab);
    carregarComptadors();
  };

  const guardarCmsItem = async (data: Row) => {
    const table = cmsTableOf[activeTab];
    if (!table) return;

    if (activeTab === "drivers") {
      const source = String(data.slug || data.name || "");
      data = { ...data, slug: makeSlug(source) };
    }

    for (const key of requiredFields[activeTab] || []) {
      if (data[key] === null || data[key] === undefined || String(data[key]).trim() === "") {
        const fieldLabels: Record<string, string> = {
          name: "nom",
          role: "funció",
          season: "temporada",
          event_id: "rally",
          message: "missatge",
        };
        setError("Error: el camp «" + (fieldLabels[key] || key) + "» és obligatori.");
        return;
      }
    }

    const urlFields = [
      "photo_url",
      "instagram_url",
      "facebook_url",
      "youtube_url",
      "tiktok_url",
      "social_url",
    ];
    for (const key of urlFields) {
      const value = String(data[key] || "").trim();
      if (value) {
        try {
          const url = new URL(value);
          if (!["http:", "https:"].includes(url.protocol)) throw new Error();
        } catch {
          setError(`Error: El camp «${key}» ha de ser una URL vàlida.`);
          return;
        }
      }
    }

    const allowedFields: Record<string, string[]> = {
      profile: [
        "name",
        "instagram_url",
        "facebook_url",
        "youtube_url",
        "tiktok_url",
      ],
      drivers: [
        "name",
        "timing_name",
        "slug",
        "role",
        "bio",
        "photo_url",
        "car_id",
        "owned_car_ids",
        "championship",
        "season",
        "social_url",
        "published",
      ],
      results: [
        "event_id",
        "driver_id",
        "copilot_id",
        "car_id",
        "season",
        "category",
        "overall_position",
        "category_position",
        "status",
        "time",
        "gap",
        "summary",
        "published",
      ],
      live: ["event_id", "driver_id", "stage", "position", "category_position", "time", "gap", "message", "is_live"],
      contacts: [],
    };

    const clean: Row = {};
    for (const key of allowedFields[activeTab] || []) {
      if (key in data) clean[key] = data[key];
    }

    if (activeTab === "profile" && !editingItem?.id && !clean.name) {
      clean.name = "VelociCAT Junior Team";
    }

    if (activeTab === "results") {
      // Sanejament segur de claus foranes (evita enviar 0 o IDs inexistents)
      (["event_id", "driver_id", "copilot_id", "car_id"] as const).forEach((fk) => {
        if (fk in clean) {
          const val = clean[fk];
          const n = val === "" || val === null || val === undefined ? NaN : Number(val);
          clean[fk] = Number.isInteger(n) && n > 0 ? n : null;
        }
      });
      if (clean.car_id != null && !relations.cars.some((c) => c.id === Number(clean.car_id))) {
        clean.car_id = null;
      }

      const event = relations.events.find((e) => e.id === Number(clean.event_id));
      if (clean.driver_id == null) {
        setError("Error: cal seleccionar un pilot per al resultat.");
        return;
      }
      if (event?.eventType === "pujada_costa") {
        clean.copilot_id = null;
      }
    }

    if (activeTab === "live") {
      (["event_id", "driver_id"] as const).forEach((fk) => {
        if (fk in clean) {
          const val = clean[fk];
          const n = val === "" || val === null || val === undefined ? NaN : Number(val);
          clean[fk] = Number.isInteger(n) && n > 0 ? n : null;
        }
      });
    }

    if (activeTab === "drivers") {
      if ("timing_name" in clean) {
        const trimmedTiming = typeof clean.timing_name === "string" ? clean.timing_name.trim() : "";
        clean.timing_name = trimmedTiming.length > 0 ? trimmedTiming : null;
      }
      if (Array.isArray(clean.owned_car_ids)) {
        const validIds = Array.from(
          new Set(
            clean.owned_car_ids
              .map((v: unknown) => Number(v))
              .filter((id: number) => Number.isInteger(id) && relations.cars.some((c) => c.id === id))
          )
        );
        clean.owned_car_ids = validIds;
        clean.car_id = validIds[0] ?? null;
      } else if (clean.car_id != null) {
        const cId = Number(clean.car_id);
        if (!Number.isInteger(cId) || !relations.cars.some((c) => c.id === cId)) {
          clean.car_id = null;
        }
      }
    }

    let res = editingItem?.id
      ? await supabase.from(table).update(clean).eq("id", editingItem.id)
      : await supabase.from(table).insert(clean);

    // Fallback segur si encara no s'ha executat supabase/driver-owned-cars.sql
    if (
      res.error &&
      activeTab === "drivers" &&
      (res.error.code === "PGRST204" ||
        res.error.code === "42703" ||
        res.error.message.toLowerCase().includes("owned_car_ids"))
    ) {
      const fallbackClean = { ...clean };
      delete fallbackClean.owned_car_ids;
      res = editingItem?.id
        ? await supabase.from(table).update(fallbackClean).eq("id", editingItem.id)
        : await supabase.from(table).insert(fallbackClean);
    }

    if (res.error) {
      setError("Error guardant: " + res.error.message);
      return;
    }

    if (activeTab === "drivers" && pendingDriversSaveRef.current) {
      if (driverSaveTimerRef.current) {
        clearTimeout(driverSaveTimerRef.current);
        driverSaveTimerRef.current = null;
      }
      await persistDriversOrder(pendingDriversSaveRef.current, false);
    }

    setSuccessMsg(editingItem ? "Canvis desats correctament" : "Element creat amb èxit");
    setEditingItem(null);
    carregarCmsRows(activeTab);
    carregarComptadors();
    if (activeTab === "drivers") loadRelations();
  };

  const finalitzarRallyLive = async () => {
    const activeRows = cmsRows.filter((r) => r.is_live);
    if (activeRows.length === 0) {
      alert("No hi ha cap tram actiu en directe per arxivar.");
      return;
    }

    const choice = window.confirm(
      `Vols finalitzar el rally i arxivar els ${activeRows.length} trams actius?\n\n- Prem ACCEPTAR per obrir l'assistent i publicar els Resultats Oficials a partir dels temps del Live.\n- Prem CANCEL·LAR si només vols arxivar els trams directament sense publicar resultats.`
    );

    if (choice) {
      const activeEvId = activeRows[0]?.event_id ? Number(activeRows[0].event_id) : null;
      setConsolidarEventId(activeEvId);
      setMostrarModalConsolidar(true);
      return;
    }

    const confirmJustArchive = window.confirm(
      `Segur que vols només arxivar els ${activeRows.length} trams del Live sense generar resultats oficials?`
    );
    if (!confirmJustArchive) return;

    try {
      const { error: err } = await supabase.from("live_updates").update({ is_live: false }).eq("is_live", true);
      if (err) throw err;
      const { data: { session: s } } = await supabase.auth.getSession();
      if (s?.access_token) {
        await fetch("/api/live-sync", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${s.access_token}`,
          },
          body: JSON.stringify({ action: "stop" }),
        }).catch(() => null);
      }
      setSuccessMsg(`S'han arxivat correctament els ${activeRows.length} trams i s'ha aturat el seguiment automàtic.`);
      carregarCmsRows("live");
    } catch (e: any) {
      setError("Error arxivant els trams: " + e.message);
    }
  };

  const eliminarArxivatsLive = async (eventIdToClean: number | "all") => {
    const targets = cmsRows.filter(
      (r) => !r.is_live && (eventIdToClean === "all" || Number(r.event_id) === Number(eventIdToClean))
    );
    if (targets.length === 0) {
      alert("No hi ha cap registre arxivat per eliminar.");
      return;
    }

    const evLabel =
      eventIdToClean === "all"
        ? "tots els rallys arxivats"
        : relations.events.find((e) => e.id === Number(eventIdToClean))?.label || `el rally #${eventIdToClean}`;

    const confirmed = window.confirm(
      `Vols eliminar definitivament els ${targets.length} registres arxivats de ${evLabel}?\n\nNota: això també esborrarà l'històric tram a tram de la fitxa d'aquesta prova (/rallys/[id]). Els podis ja publicats a Palmarès i /pilots NO s'esborraran.`
    );
    if (!confirmed) return;

    setCleaningLive(true);
    try {
      const ids = targets.map((r) => Number(r.id)).filter((id) => Number.isInteger(id));
      const { error: err } = await supabase.from("live_updates").delete().in("id", ids);
      if (err) throw err;
      setSuccessMsg(`Neteja completada: s'han eliminat ${ids.length} registres arxivats.`);
      if (eventIdToClean !== "all" && liveEventFilter === eventIdToClean) {
        setLiveEventFilter("all");
      }
      carregarCmsRows("live");
    } catch (e: any) {
      setError("Error netejant els registres arxivats: " + (e?.message || "Error desconegut"));
    } finally {
      setCleaningLive(false);
    }
  };

  // Filtres de palmarès (vehicle + pilot), Rally LIVE (actius/arxivats + rally) i missatges (motiu + estat)
  const filteredResults =
    activeTab === "results"
      ? cmsRows.filter((r) => {
        const matchesCar = carFilterResults === "all" || Number(r.car_id) === Number(carFilterResults);
        const matchesDriver =
          driverFilterResults === "all" ||
          Number(r.driver_id) === Number(driverFilterResults) ||
          Number(r.copilot_id) === Number(driverFilterResults);
        return matchesCar && matchesDriver;
      })
      : activeTab === "live"
        ? cmsRows.filter((r) => {
          const matchesStatus =
            liveStatusFilter === "all" ||
            (liveStatusFilter === "active" ? Boolean(r.is_live) : !r.is_live);
          const matchesEvent =
            liveEventFilter === "all" || Number(r.event_id) === Number(liveEventFilter);
          return matchesStatus && matchesEvent;
        })
        : activeTab === "contacts"
          ? cmsRows.filter((r) => {
            const matchesStatus = contactStatusFilter === "all" || r.status === "new";
            const matchesSubject =
              contactSubjectFilter === "all" ||
              resolveContactSubject(r.subject) === contactSubjectFilter ||
              String(r.subject || "").toLowerCase() === contactSubjectFilter.toLowerCase();
            return matchesStatus && matchesSubject;
          })
          : cmsRows;

  // Renderitzat de càrrega o login
  if (loading && !session) {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center text-white">
        <div className="rounded-xl bg-white px-4 py-2 shadow-lg">
          <img
            src="/images/velocicat-logo.png"
            alt="VelociCAT"
            className="h-10 w-auto object-contain"
          />
        </div>
        <p className="mt-4 font-bold text-gray-400 animate-pulse">Carregant el panell d&apos;administració...</p>
      </div>
    );
  }

  if (session && !isAdmin) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-md w-full border-t-8 border-red-600 text-center">
          <h1 className="text-3xl font-black italic text-gray-900 uppercase mb-4">
            Accés <span className="text-red-600">Restringit</span>
          </h1>
          <p className="text-gray-600 font-medium mb-6">
            Aquest compte no disposa de privilegis d'administrador. Contacta amb l'escuderia per a obtenir accés.
          </p>
          <button
            onClick={handleLogout}
            className="w-full py-3 bg-gray-900 text-white font-black uppercase rounded-lg shadow hover:bg-gray-800 transition"
          >
            Tancar Sessió
          </button>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-md w-full border-t-8 border-yellow-400">
          <div className="text-center mb-8">
            <span className="text-xs font-black uppercase tracking-wider text-red-600 bg-red-50 px-3 py-1 rounded-full">
              VelociCAT Junior Team
            </span>
            <img
              src="/images/velocicat-logo.png"
              alt="VelociCAT - El Club de la Velocitat"
              className="mx-auto mt-4 h-12 w-auto object-contain"
            />
            <h1 className="mt-2 text-sm font-black uppercase tracking-widest text-gray-900">
              Panell d&apos;Administració
            </h1>
            <p className="text-sm text-gray-500 mt-1">Gestió de vehicles, calendari, cessió, pilots, palmarès i Rally LIVE</p>
          </div>
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Correu electrònic</label>
              <input
                type="email"
                required
                placeholder="info@veloci.cat"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border-2 border-gray-200 rounded-lg px-4 py-3 focus:outline-none focus:border-red-600 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Contrasenya</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border-2 border-gray-200 rounded-lg px-4 py-3 focus:outline-none focus:border-red-600 transition"
              />
            </div>
            {error && <p className="text-red-700 font-bold text-sm bg-red-50 border border-red-200 p-3 rounded-lg">{error}</p>}
            <button
              disabled={loading}
              type="submit"
              className="mt-2 w-full py-4 bg-yellow-400 text-red-700 font-black text-lg uppercase rounded-lg shadow-md hover:bg-yellow-500 transition duration-150"
            >
              Entrar al Panell
            </button>
          </form>
          <div className="mt-6 text-center">
            <Link href="/" className="text-xs font-bold text-gray-500 hover:text-gray-900 transition">
              ← Tornar al web públic
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const reservesPendentsCount = reserves.filter((r) => r.status === "pendent").length;

  return (
    <div className="min-h-screen bg-gray-100 pb-16">
      {/* CAPÇALERA PRINCIPAL UNIFICADA */}
      <header className="sticky top-0 z-40 bg-gray-950 text-white shadow-lg border-b border-gray-800">
        <div className="mx-auto max-w-7xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <Link
                href="/"
                target="_blank"
                aria-label="VelociCAT - Inici"
                className="inline-flex items-center rounded-lg bg-white px-2.5 py-1 shadow-xs transition hover:scale-[1.02]"
              >
                <img
                  src="/images/velocicat-logo.png"
                  alt="VelociCAT"
                  className="h-7 w-auto object-contain"
                />
              </Link>
              <span className="text-xs font-black uppercase text-gray-400 bg-gray-900 px-2 py-0.5 rounded border border-gray-800">
                Junior Team · Admin
              </span>
            </div>
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-gray-400 hover:text-yellow-400 transition"
            >
              Veure web públic ↗
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-gray-400 hidden md:inline">
              Sessió: <b className="text-gray-200">{session?.user?.email}</b>
            </span>
            <button
              onClick={handleLogout}
              className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-black uppercase text-white shadow hover:bg-red-700 transition"
            >
              Tancar Sessió
            </button>
          </div>
        </div>

        {/* BARRA DE PESTANYES UNIFICADA */}
        <div className="bg-gray-900 border-t border-gray-800/80 px-4">
          <div className="mx-auto max-w-7xl flex gap-1 overflow-x-auto py-2 scrollbar-thin">
            {(Object.keys(tabMeta) as Tab[]).map((tabKey) => {
              const meta = tabMeta[tabKey];
              const isActive = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  onClick={() => {
                    setActiveTab(tabKey);
                    setEditingItem(null);
                    setError("");
                    setSuccessMsg("");
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-black uppercase whitespace-nowrap transition duration-150 ${isActive
                    ? "bg-yellow-400 text-red-700 shadow-md transform -translate-y-0.5"
                    : "text-gray-300 hover:bg-gray-800 hover:text-white"
                    }`}
                >
                  <span>{meta.icon}</span>
                  <span>{meta.label}</span>

                  {tabKey === "bookings" && reservesPendentsCount > 0 && (
                    <span className="rounded-full bg-red-600 px-1.5 py-0.2 text-[10px] font-black text-white">
                      {reservesPendentsCount}
                    </span>
                  )}
                  {tabKey === "contacts" && contactesNousCount > 0 && (
                    <span className="rounded-full bg-blue-500 px-1.5 py-0.2 text-[10px] font-black text-white">
                      {contactesNousCount}
                    </span>
                  )}
                  {tabKey === "vehicles" && cotxes.length > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${isActive ? "bg-red-700 text-yellow-300" : "bg-gray-800 text-gray-400"
                        }`}
                    >
                      {cotxes.length}
                    </span>
                  )}
                  {tabKey === "results" && resultatsTotalCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${isActive ? "bg-red-700 text-yellow-300" : "bg-gray-800 text-gray-400"
                        }`}
                    >
                      {resultatsTotalCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* MISSATGES DE NOTIFICACIÓ */}
      <div className="mx-auto max-w-7xl px-4 pt-4">
        {error && (
          <div className="mb-4 flex items-center justify-between rounded-xl bg-red-100 border border-red-300 p-4 font-bold text-red-800 shadow-sm">
            <span>{error}</span>
            <button onClick={() => setError("")} className="font-black text-red-700 hover:text-red-900 ml-4">
              ✕
            </button>
          </div>
        )}
        {successMsg && (
          <div className="mb-4 flex items-center justify-between rounded-xl bg-green-100 border border-green-300 p-4 font-bold text-green-800 shadow-sm">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg("")} className="font-black text-green-700 hover:text-green-900 ml-4">
              ✕
            </button>
          </div>
        )}
      </div>

      <main className="mx-auto max-w-7xl px-4 pt-2">
        {/* ========================================================= */}
        {/* PESTANYA: VEHICLES */}
        {/* ========================================================= */}
        {activeTab === "vehicles" && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm border">
              <div>
                <h1 className="text-3xl font-black italic uppercase text-gray-900">Vehicles de Competició</h1>
                <p className="text-sm font-medium text-gray-500 mt-1">
                  {tabMeta.vehicles.subtitle}
                </p>
              </div>
              <button
                onClick={obrirModalNouCotxe}
                className="rounded-lg bg-yellow-400 px-5 py-2.5 font-black uppercase text-red-700 shadow-sm hover:bg-yellow-500 transition duration-150 hover:-translate-y-0.5"
              >
                + Afegir Nou Vehicle
              </button>
            </div>

            {/* KPI resum dels vehicles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <span className="text-xs font-bold uppercase text-gray-500">Total Vehicles</span>
                <p className="mt-1 text-2xl font-black text-gray-950">{cotxes.length}</p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <span className="text-xs font-bold uppercase text-gray-500">Disponibles Cessió</span>
                <p className="mt-1 text-2xl font-black text-emerald-600">
                  {cotxes.filter((c) => c.ownership !== "particular" && (c.rentable_rally !== false || c.rentable_sprint)).length}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <span className="text-xs font-bold uppercase text-gray-500">Vehicles Particulars</span>
                <p className="mt-1 text-2xl font-black text-yellow-600">
                  {cotxes.filter((c) => c.ownership === "particular").length}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <span className="text-xs font-bold uppercase text-gray-500">Grups FIA</span>
                <p className="mt-1 text-2xl font-black text-gray-900">
                  {new Set(cotxes.map((c) => c.fia_group).filter(Boolean)).size}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {cotxes.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl bg-white border border-gray-200 overflow-hidden shadow-sm flex flex-col justify-between transition hover:shadow-md"
                >
                  <div>
                    {c.photos?.[0] ? (
                      <div className="relative h-48 w-full bg-gray-900">
                        <img src={c.photos[0]} alt={c.model} className="h-full w-full object-cover" />
                        <span className="absolute bottom-2 right-2 rounded bg-black/70 px-2 py-1 text-[11px] font-bold text-white">
                          {c.photos.length} {c.photos.length === 1 ? "foto" : "fotos"}
                        </span>
                      </div>
                    ) : (
                      <div className="h-48 w-full bg-gray-900 flex items-center justify-center text-gray-600 font-bold">
                        Sense fotos
                      </div>
                    )}

                    <div className="p-5">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-red-600 px-2.5 py-0.5 text-xs font-black uppercase text-white">
                          {c.fia_group}
                        </span>
                        <span className="rounded bg-yellow-100 px-2 py-0.5 text-xs font-bold uppercase text-red-700">
                          {c.ownership === "particular" ? "Particular" : "Escuderia"}
                        </span>
                      </div>

                      <h2 className="mt-3 text-2xl font-black italic uppercase text-gray-900">{c.model}</h2>

                      <div className="mt-3 space-y-1 text-xs font-medium text-gray-600">
                        <div>
                          <b className="text-gray-900">Rally:</b>{" "}
                          {c.ownership === "particular"
                            ? "Particular"
                            : c.rentable_rally !== false
                              ? "Cessió disponible (consultar condicions)"
                              : "No disponible"}
                        </div>
                        <div>
                          <b className="text-gray-900">Sprint / Pujada:</b>{" "}
                          {c.ownership === "particular"
                            ? "Particular"
                            : c.rentable_sprint
                              ? "Cessió disponible (consultar condicions)"
                              : "No disponible"}
                        </div>
                      </div>

                      {/* Enllaços ràpids per al cotxe */}
                      <div className="mt-4 pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-xs">
                        {String(c.model || "").toLowerCase().includes("focus") && c.ownership !== "particular" ? (
                          <Link
                            href="/junior-racing-team/ford-focus"
                            target="_blank"
                            className="font-bold text-gray-600 hover:text-red-600 transition flex items-center gap-1"
                          >
                            Fitxa Ford Focus ↗
                          </Link>
                        ) : (() => {
                          const owners = relations.drivers.filter((d) =>
                            d.ownedCarIds?.includes(Number(c.id))
                          );
                          if (owners.length > 0) {
                            return (
                              <span className="font-bold text-gray-600">
                                {owners[0].label}
                                {owners.length > 1 ? ` (+${owners.length - 1})` : ""}
                              </span>
                            );
                          }
                          return (
                            <span className="font-medium text-gray-400">
                              {c.ownership === "particular" ? "Sense pilot vinculat" : "Cessió al calendari"}
                            </span>
                          );
                        })()}
                        <button
                          onClick={() => {
                            setActiveTab("results");
                            setCarFilterResults(c.id);
                            setDriverFilterResults("all");
                          }}
                          className="font-black text-yellow-600 hover:text-yellow-700 transition"
                        >
                          Veure palmarès →
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 pt-0">
                    <div className="flex gap-2 border-t pt-3">
                      <button
                        onClick={() => actualitzarEstatCotxe(c.id, "disponible")}
                        className={`flex-1 text-xs font-bold uppercase py-2 rounded-lg transition ${c.status === "disponible"
                          ? "bg-green-600 text-white shadow-sm"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          }`}
                      >
                        Disponible
                      </button>
                      <button
                        onClick={() => actualitzarEstatCotxe(c.id, "manteniment")}
                        className={`flex-1 text-xs font-bold uppercase py-2 rounded-lg transition ${c.status === "manteniment"
                          ? "bg-orange-500 text-white shadow-sm"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          }`}
                      >
                        Manteniment
                      </button>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => obrirModalEditarCotxe(c)}
                        className="flex-1 rounded-lg bg-gray-900 px-3 py-2 text-xs font-black uppercase text-white hover:bg-gray-800 transition shadow-sm"
                      >
                        Editar Vehicle
                      </button>
                      <button
                        onClick={() => eliminarCotxe(c.id)}
                        className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-black uppercase text-red-700 hover:bg-red-100 transition"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ========================================================= */}
        {/* PESTANYA: RALLYS I ESDEVENIMENTS */}
        {/* ========================================================= */}
        {activeTab === "events" && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm border">
              <div>
                <h1 className="text-3xl font-black italic uppercase text-gray-900">Calendari de Rallys & Curses</h1>
                <p className="text-sm font-medium text-gray-500 mt-1">
                  Programa oficial de proves, dates i assignació de cotxes
                </p>
              </div>
              <button
                onClick={obrirModalNouEvent}
                className="rounded-lg bg-gray-950 px-5 py-2.5 font-black uppercase text-white shadow-sm hover:bg-gray-800 transition duration-150 hover:-translate-y-0.5"
              >
                + Afegir Rally
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {esdeveniments.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-2xl bg-white border border-gray-200 p-6 shadow-sm flex flex-col justify-between transition hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-yellow-400 px-2.5 py-0.5 text-xs font-black uppercase text-red-700">
                        {ev.event_type === "rally_sprint"
                          ? "Rally-sprint"
                          : ev.event_type === "pujada_costa"
                            ? "Pujada en costa"
                            : "Rally"}
                      </span>
                      <Link
                        href={`/rallys/${ev.id}`}
                        target="_blank"
                        className="text-xs font-bold text-gray-500 hover:text-red-600 transition"
                      >
                        Fitxa cursa ↗
                      </Link>
                    </div>

                    <h2 className="mt-3 text-2xl font-black uppercase text-gray-900">{ev.name}</h2>

                    <div className="mt-4 space-y-1.5 text-sm text-gray-600 font-medium">
                      <div className="flex items-center gap-2">
                        <span>🟢 Inici:</span>
                        <b>{new Date(ev.start_date).toLocaleDateString("ca-ES")}</b>
                      </div>
                      <div className="flex items-center gap-2">
                        <span>🏁 Final:</span>
                        <b>{new Date(ev.end_date).toLocaleDateString("ca-ES")}</b>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t">
                      <p className="text-xs font-bold uppercase text-gray-500">
                        Vehicles assignats: {ev.assigned_cars?.length || 0}
                      </p>
                      {ev.assigned_cars?.length ? (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {ev.assigned_cars.map((carId: number) => {
                            const found = cotxes.find((c) => c.id === carId);
                            return (
                              <span
                                key={carId}
                                className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-700"
                              >
                                {found?.model || `#${carId}`}
                              </span>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col gap-2 pt-3 border-t">
                    <button
                      onClick={() => setRecomanacionsEvent(ev)}
                      className="w-full rounded-xl bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 hover:from-yellow-300 hover:to-amber-300 text-gray-950 font-black uppercase text-xs px-3.5 py-2.5 shadow-sm transition flex items-center justify-center gap-2 border border-yellow-300 hover:shadow-md"
                    >
                      <span>🎯 Recomanacions de Cessió (IA)</span>
                      {ev.assigned_cars?.length ? (
                        <span className="rounded-full bg-gray-950/10 px-2 py-0.5 text-[10px] font-black">
                          {ev.assigned_cars.length} {ev.assigned_cars.length === 1 ? "vehicle" : "vehicles"}
                        </span>
                      ) : null}
                    </button>

                    <div className="flex gap-2">
                      <button
                        onClick={() => obrirModalEditarEvent(ev)}
                        className="flex-1 rounded-lg bg-gray-900 px-3 py-2 text-xs font-black uppercase text-white hover:bg-gray-800 transition"
                      >
                        Editar Cursa
                      </button>
                      <button
                        onClick={() => eliminarEsdeveniment(ev.id)}
                        className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-black uppercase text-red-700 hover:bg-red-100 transition"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ========================================================= */}
        {/* PESTANYA: RESERVES DE CESSIÓ */}
        {/* ========================================================= */}
        {activeTab === "bookings" && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm border">
              <div>
                <h1 className="text-3xl font-black italic uppercase text-gray-900">Sol·licituds de Cessió</h1>
                <p className="text-sm font-medium text-gray-500 mt-1">
                  Gestió de reserves dels vehicles de competició de l'equip
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-yellow-100 px-3 py-1 text-xs font-black uppercase text-yellow-800">
                  {reservesPendentsCount} pendents
                </span>
                <span className="rounded-lg bg-gray-100 px-3 py-1 text-xs font-bold uppercase text-gray-700">
                  Total: {reserves.length}
                </span>
              </div>
            </div>

            <div className="space-y-4">
              {reserves.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed bg-white p-12 text-center font-bold text-gray-500">
                  No hi ha cap reserva registrada actualment.
                </div>
              ) : (
                reserves.map((reserva) => (
                  <div
                    key={reserva.id}
                    className="rounded-2xl border bg-white p-6 shadow-sm flex flex-wrap items-center justify-between gap-4 transition hover:shadow-md"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-black uppercase ${reserva.status === "pendent"
                            ? "bg-yellow-200 text-yellow-900"
                            : reserva.status === "confirmada"
                              ? "bg-green-200 text-green-900"
                              : reserva.status === "finalitzada"
                                ? "bg-blue-100 text-blue-900"
                                : "bg-gray-200 text-gray-800"
                            }`}
                        >
                          {reserva.status}
                        </span>
                        <h2 className="text-xl font-black text-gray-900">{reserva.customers?.name || "Client"}</h2>
                        {reserva.customers?.phone && (
                          <a
                            href={`tel:${reserva.customers.phone}`}
                            className="font-mono text-xs font-bold text-blue-600 hover:underline"
                          >
                            📞 {reserva.customers.phone}
                          </a>
                        )}
                        {reserva.customers?.email && (
                          <a
                            href={`mailto:${reserva.customers.email}`}
                            className="font-mono text-xs font-bold text-gray-600 hover:underline"
                          >
                            ✉️ {reserva.customers.email}
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm text-gray-600 font-medium">
                        <div>
                          <b>Vehicle:</b> {reserva.rally_cars?.model || "—"}
                        </div>
                        <div>
                          <b>Rally:</b> {reserva.rally_events?.name || "—"}
                        </div>
                        {(reserva.customers?.postal_code || reserva.customers?.city || reserva.customers?.province) && (
                          <div>
                            <b>Ubicació:</b>{" "}
                            {[reserva.customers.postal_code, reserva.customers.city, reserva.customers.province]
                              .filter(Boolean)
                              .join(", ")}
                          </div>
                        )}
                      </div>

                      {(reserva.customers?.privacy_accepted || reserva.customers?.marketing_opt_in) && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10px] font-black uppercase">
                          {reserva.customers?.privacy_accepted && (
                            <span className="rounded bg-green-100 px-2 py-0.5 text-green-800">
                              ✓ Privacitat RGPD
                            </span>
                          )}
                          <span
                            className={`rounded px-2 py-0.5 ${reserva.customers?.marketing_opt_in
                              ? "bg-yellow-100 text-yellow-900"
                              : "bg-gray-100 text-gray-500"
                              }`}
                          >
                            {reserva.customers?.marketing_opt_in
                              ? "📧 Comercial autoritzat"
                              : "Sense comunicacions comercials"}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {reserva.status !== "confirmada" && (
                        <button
                          onClick={() => actualitzarEstatReserva(reserva.id, "confirmada")}
                          className="rounded-lg bg-green-600 px-3.5 py-2 text-xs font-black uppercase text-white hover:bg-green-700 transition shadow-sm"
                        >
                          Confirmar
                        </button>
                      )}
                      {reserva.status !== "pendent" && (
                        <button
                          onClick={() => actualitzarEstatReserva(reserva.id, "pendent")}
                          className="rounded-lg bg-yellow-400 px-3 py-2 text-xs font-black uppercase text-red-700 hover:bg-yellow-500 transition"
                        >
                          Marcar Pendent
                        </button>
                      )}
                      {reserva.status !== "finalitzada" && (
                        <button
                          onClick={() => actualitzarEstatReserva(reserva.id, "finalitzada")}
                          className="rounded-lg bg-gray-900 px-3 py-2 text-xs font-black uppercase text-white hover:bg-gray-800 transition"
                        >
                          Finalitzar
                        </button>
                      )}
                      <button
                        onClick={() => eliminarReserva(reserva.id)}
                        className="rounded-lg bg-red-100 px-3 py-2 text-xs font-black uppercase text-red-700 hover:bg-red-200 transition"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* ========================================================= */}
        {/* PESTANYES CMS: RESULTATS, PILOTS, NOTÍCIES, GALERIA, ETC. */}
        {/* ========================================================= */}
        {cmsTableOf[activeTab] && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm border">
              <div>
                <h1 className="text-3xl font-black italic uppercase text-gray-900">{tabMeta[activeTab].label}</h1>
                <p className="text-sm font-medium text-gray-500 mt-1">
                  {tabMeta[activeTab].subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {activeTab === "live" && (
                  <button
                    type="button"
                    onClick={() => setMostrarGuiaLive(true)}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-xs font-black uppercase text-gray-800 shadow-sm transition duration-150 hover:border-gray-950 hover:bg-gray-50 flex items-center gap-1.5"
                  >
                    <span>📖</span>
                    Guia d&apos;ús
                  </button>
                )}

                {activeTab === "live" && (
                  <button
                    onClick={() => {
                      const activeEvId =
                        cmsRows.find((r) => r.is_live)?.event_id ||
                        cmsRows[0]?.event_id ||
                        relations.events[0]?.id ||
                        null;
                      setConsolidarEventId(activeEvId ? Number(activeEvId) : null);
                      setMostrarModalConsolidar(true);
                    }}
                    className="rounded-lg bg-yellow-400 px-4 py-2.5 font-black uppercase text-red-700 shadow-sm hover:bg-yellow-500 transition duration-150 hover:-translate-y-0.5 text-xs flex items-center gap-1.5"
                  >
                    <span>📊</span>
                    Consolidar a Resultats
                  </button>
                )}

                {activeTab === "results" && (
                  <button
                    onClick={() => {
                      setConsolidarEventId(relations.events[0]?.id || null);
                      setMostrarModalConsolidar(true);
                    }}
                    className="rounded-lg bg-yellow-400 px-4 py-2.5 font-black uppercase text-red-700 shadow-sm hover:bg-yellow-500 transition duration-150 hover:-translate-y-0.5 text-xs flex items-center gap-1.5"
                  >
                    <span>📥</span>
                    Importar des de LIVE
                  </button>
                )}

                {activeTab === "live" && cmsRows.some((r) => r.is_live) && (
                  <button
                    onClick={finalitzarRallyLive}
                    className="rounded-lg bg-red-600 px-4 py-2.5 font-black uppercase text-white shadow-sm hover:bg-red-700 transition duration-150 hover:-translate-y-0.5 text-xs flex items-center gap-1.5"
                  >
                    <span>🏁</span>
                    Finalitzar Rally ({cmsRows.filter((r) => r.is_live).length} actius)
                  </button>
                )}

                {activeTab !== "contacts" && !(activeTab === "profile" && cmsRows.length > 0) && (
                  <button
                    onClick={() => {
                      setError("");
                      setSuccessMsg("");
                      setEditingItem(
                        activeTab === "profile"
                          ? { name: "VelociCAT Junior Team" }
                          : activeTab === "results"
                            ? {
                              published: true,
                              season: new Date().getFullYear(),
                              status: "finished",
                              car_id: carFilterResults !== "all" ? carFilterResults : null,
                              driver_id: driverFilterResults !== "all" ? driverFilterResults : null,
                            }
                            : { published: true, is_live: true, season: new Date().getFullYear() }
                      );
                    }}
                    className="rounded-lg bg-gray-950 px-5 py-2.5 font-black uppercase text-white shadow-sm hover:bg-gray-800 transition duration-150 hover:-translate-y-0.5"
                  >
                    + Crear {tabMeta[activeTab].label}
                  </button>
                )}
              </div>
            </div>

            {/* SECCIÓ ESPECIAL D'EXTRACIÓ AUTOMÀTICA PER A RALLY LIVE */}
            {activeTab === "live" && (
              <LiveSyncStation
                events={relations.events}
                drivers={relations.drivers}
                liveRows={cmsRows}
                onRefresh={() => carregarCmsRows("live")}
                onOpenConsolidar={(evId) => {
                  setConsolidarEventId(evId ?? relations.events[0]?.id ?? null);
                  setMostrarModalConsolidar(true);
                }}
                onSuccess={(msg) => setSuccessMsg(msg)}
                onError={(msg) => setError(msg)}
              />
            )}

            {/* Nota informativa per a Xarxes / Footer */}
            {activeTab === "profile" && (
              <div className="rounded-xl border border-yellow-300 bg-yellow-50 p-4 text-xs font-medium text-yellow-950">
                <b>ℹ️ Com funciona aquesta secció:</b> els enllaços de xarxes socials que desis aquí apareixen automàticament al peu de pàgina (footer) de tota la web. Els textos legals es gestionen a <code>src/content/legal.ts</code> i el text de <i>L&apos;escuderia</i> directament a la portada.
              </div>
            )}

            {/* Filtres específics per a palmarès / resultats */}
            {activeTab === "results" && (
              <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-xl border">
                <span className="text-xs font-bold uppercase text-gray-600">Filtrar per pilot:</span>
                <select
                  value={driverFilterResults}
                  onChange={(e) =>
                    setDriverFilterResults(e.target.value === "all" ? "all" : Number(e.target.value))
                  }
                  className="rounded-lg border px-3 py-1.5 text-xs font-bold text-gray-800"
                >
                  <option value="all">Tots els pilots ({cmsRows.length})</option>
                  {relations.drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label} (
                      {
                        cmsRows.filter(
                          (r) => Number(r.driver_id) === d.id || Number(r.copilot_id) === d.id
                        ).length
                      }
                      )
                    </option>
                  ))}
                </select>

                <span className="text-xs font-bold uppercase text-gray-600 ml-1">Vehicle:</span>
                <select
                  value={carFilterResults}
                  onChange={(e) =>
                    setCarFilterResults(e.target.value === "all" ? "all" : Number(e.target.value))
                  }
                  className="rounded-lg border px-3 py-1.5 text-xs font-bold text-gray-800"
                >
                  <option value="all">Tots els vehicles ({cmsRows.length})</option>
                  {relations.cars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label} ({cmsRows.filter((r) => Number(r.car_id) === c.id).length})
                    </option>
                  ))}
                </select>

                {(carFilterResults !== "all" || driverFilterResults !== "all") && (
                  <button
                    onClick={() => {
                      setCarFilterResults("all");
                      setDriverFilterResults("all");
                    }}
                    className="text-xs font-bold text-red-600 hover:underline"
                  >
                    Netejar filtres
                  </button>
                )}
              </div>
            )}

            {/* Filtres específics per a missatges (5 motius + estat) */}
            {activeTab === "contacts" && (
              <div className="flex flex-wrap items-center gap-2 bg-white p-4 rounded-xl border">
                <button
                  type="button"
                  onClick={() => setContactStatusFilter(contactStatusFilter === "new" ? "all" : "new")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-black uppercase transition ${contactStatusFilter === "new"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-blue-50 text-blue-800 hover:bg-blue-100"
                    }`}
                >
                  Només nous ({cmsRows.filter((r) => r.status === "new").length})
                </button>
                <span className="text-gray-300">|</span>
                <button
                  type="button"
                  onClick={() => setContactSubjectFilter("all")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-black uppercase transition ${contactSubjectFilter === "all"
                    ? "bg-gray-950 text-yellow-400 shadow-sm"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                >
                  Tots els motius ({cmsRows.length})
                </button>
                {CONTACT_SUBJECTS.map((subj) => {
                  const count = cmsRows.filter(
                    (r) =>
                      resolveContactSubject(r.subject) === subj ||
                      String(r.subject || "").toLowerCase() === subj.toLowerCase()
                  ).length;
                  const active = contactSubjectFilter === subj;
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => setContactSubjectFilter(subj)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${active
                        ? "bg-red-600 text-white shadow-sm"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                    >
                      {subj} ({count})
                    </button>
                  );
                })}
              </div>
            )}

            {/* Filtres i neteja per a Rally LIVE (per defecte només actius, arxivats a banda) */}
            {activeTab === "live" && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLiveStatusFilter("active")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-black uppercase transition ${
                      liveStatusFilter === "active"
                        ? "bg-red-600 text-white shadow-sm"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    🔴 En directe ({cmsRows.filter((r) => r.is_live).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiveStatusFilter("archived")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-black uppercase transition ${
                      liveStatusFilter === "archived"
                        ? "bg-gray-950 text-yellow-400 shadow-sm"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    📦 Arxivats ({cmsRows.filter((r) => !r.is_live).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiveStatusFilter("all")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase transition ${
                      liveStatusFilter === "all"
                        ? "bg-gray-800 text-white shadow-sm"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    Tots ({cmsRows.length})
                  </button>

                  {cmsRows.length > 0 && (
                    <select
                      value={liveEventFilter}
                      onChange={(e) =>
                        setLiveEventFilter(e.target.value === "all" ? "all" : Number(e.target.value))
                      }
                      className="ml-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-bold text-gray-800"
                    >
                      <option value="all">Tots els rallys</option>
                      {Array.from(
                        new Set(cmsRows.map((r) => Number(r.event_id)).filter((id) => Number.isInteger(id) && id > 0))
                      ).map((evId) => {
                        const ev = relations.events.find((e) => e.id === evId);
                        const cnt = cmsRows.filter((r) => Number(r.event_id) === evId).length;
                        return (
                          <option key={evId} value={evId}>
                            {ev ? ev.label : `Rally #${evId}`} ({cnt})
                          </option>
                        );
                      })}
                    </select>
                  )}
                </div>

                {cmsRows.some(
                  (r) => !r.is_live && (liveEventFilter === "all" || Number(r.event_id) === Number(liveEventFilter))
                ) && (
                  <button
                    type="button"
                    disabled={cleaningLive}
                    onClick={() => void eliminarArxivatsLive(liveEventFilter)}
                    className="rounded-lg bg-red-100 px-3.5 py-1.5 text-xs font-black uppercase text-red-700 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
                  >
                    {cleaningLive
                      ? "Netejant..."
                      : liveEventFilter === "all"
                        ? `🗑️ Netejar arxivats (${cmsRows.filter((r) => !r.is_live).length})`
                        : `🗑️ Netejar arxivats d'aquest rally (${
                            cmsRows.filter((r) => !r.is_live && Number(r.event_id) === Number(liveEventFilter)).length
                          })`}
                  </button>
                )}
              </div>
            )}

            <div className={`grid items-start gap-8 ${editingItem && activeTab !== "contacts" ? "lg:grid-cols-[1fr_1.3fr]" : "grid-cols-1"}`}>
              {/* FORMULARI EDITOR (si s'està editant o creant) */}
              {editingItem && activeTab !== "contacts" && (
                <CmsEditor
                  key={editingItem ? `${activeTab}-${editingItem.id ?? "nou"}` : `${activeTab}-nou`}
                  tab={activeTab}
                  row={editingItem}
                  relations={relations}
                  onSave={guardarCmsItem}
                  onCancel={() => setEditingItem(null)}
                />
              )}

              {/* LLISTA D'ITEMS */}
              <div className="rounded-2xl bg-white p-6 shadow-sm border space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-black uppercase text-gray-900">
                      Llistat de {tabMeta[activeTab].label} ({filteredResults.length})
                    </h2>
                    {activeTab === "drivers" && driverOrderStatus === "saving" && (
                      <span className="rounded-full bg-yellow-100 px-2.5 py-0.5 text-[11px] font-black uppercase text-yellow-900">
                        ⏳ Desant ordre…
                      </span>
                    )}
                    {activeTab === "drivers" && driverOrderStatus === "saved" && (
                      <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-[11px] font-black uppercase text-green-800">
                        ✓ Ordre desat
                      </span>
                    )}
                  </div>

                  {activeTab === "drivers" && filteredResults.length > 1 && (
                    <div className="flex items-center gap-2">
                      {cmsRows.some(
                        (row) =>
                          row.sort_order !== null &&
                          row.sort_order !== undefined &&
                          Number.isFinite(Number(row.sort_order))
                      ) ? (
                        <button
                          type="button"
                          onClick={resetDriversOrderAlphabetical}
                          disabled={driverOrderStatus === "saving"}
                          className="rounded-lg border border-gray-300 bg-gray-50 px-3 py-1.5 text-[11px] font-black uppercase text-gray-800 transition hover:border-gray-950 hover:bg-gray-100 disabled:opacity-50"
                        >
                          ↺ Restablir ordre A–Z
                        </button>
                      ) : (
                        <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-[11px] font-bold uppercase text-gray-500">
                          Ordre alfabètic (A–Z)
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {activeTab === "drivers" && filteredResults.length > 1 && (
                  <p className="rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-medium text-gray-600">
                    Arrossega qualsevol targeta o fes servir les fletxes <b>↑ / ↓</b> per triar l&apos;ordre en què es mostraran a <code>/pilots</code>. Els canvis es desen automàticament.
                  </p>
                )}

                {activeTab === "live" && liveStatusFilter === "archived" && filteredResults.length > 0 && (
                  <p className="rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-medium text-gray-600">
                    <b>📦 Registres arxivats:</b> queden ocults de la vista <i>En directe</i> però es mantenen a la fitxa de cada prova (<code>/rallys/[id]</code>). Si vols netejar una prova de test, prem <b>🗑️ Netejar arxivats</b> a dalt.
                  </p>
                )}

                {filteredResults.length === 0 ? (
                  <div className="rounded-xl border-2 border-dashed p-8 text-center font-bold text-gray-500">
                    {activeTab === "live" && liveStatusFilter === "active"
                      ? cmsRows.some((r) => !r.is_live)
                        ? "No hi ha cap temps actiu en directe ara mateix. Els rallys finalitzats són a la pestanya «📦 Arxivats»."
                        : "No hi ha cap temps actiu en directe."
                      : "No hi ha cap element registrat en aquest apartat."}
                  </div>
                ) : activeTab === "live" ? (
                  <AdminLiveGroupedList
                    rows={filteredResults}
                    relations={relations}
                    cleaningLive={cleaningLive}
                    onCleanArchivedEvent={(evId) => void eliminarArxivatsLive(evId)}
                    onEdit={(row) => {
                      setError("");
                      setSuccessMsg("");
                      setEditingItem(row);
                    }}
                    onDelete={(id) => eliminarCmsItem(id)}
                  />
                ) : (
                  filteredResults.map((r, index) => {
                    const isDriverTab = activeTab === "drivers";
                    const rowId = Number(r.id);
                    const isDragging = isDriverTab && draggedDriverId === rowId;
                    const isDragOver = isDriverTab && dragOverDriverId === rowId && draggedDriverId !== rowId;
                    const draggedIndex =
                      isDragOver && draggedDriverId !== null
                        ? filteredResults.findIndex((item) => Number(item.id) === draggedDriverId)
                        : -1;
                    const dropIndicatorClass = isDragOver
                      ? draggedIndex > index
                        ? "border-t-4 border-t-red-600 bg-yellow-50/40"
                        : "border-b-4 border-b-red-600 bg-yellow-50/40"
                      : "border-gray-200 hover:border-gray-300";
                    const hasManualOrder =
                      r.sort_order !== null &&
                      r.sort_order !== undefined &&
                      Number.isFinite(Number(r.sort_order));

                    return (
                      <div
                        key={r.id}
                        draggable={isDriverTab}
                        onDragStart={
                          isDriverTab
                            ? (e) => {
                                if ((e.target as HTMLElement)?.closest("button, a, input")) {
                                  e.preventDefault();
                                  return;
                                }
                                e.dataTransfer.effectAllowed = "move";
                                e.dataTransfer.setData("text/plain", String(rowId));
                                setDraggedDriverId(rowId);
                              }
                            : undefined
                        }
                        onDragOver={
                          isDriverTab
                            ? (e) => {
                                e.preventDefault();
                                e.dataTransfer.dropEffect = "move";
                                if (dragOverDriverId !== rowId) setDragOverDriverId(rowId);
                              }
                            : undefined
                        }
                        onDrop={
                          isDriverTab
                            ? (e) => {
                                e.preventDefault();
                                handleDriverDrop(rowId);
                              }
                            : undefined
                        }
                        onDragEnd={
                          isDriverTab
                            ? () => {
                                setDraggedDriverId(null);
                                setDragOverDriverId(null);
                              }
                            : undefined
                        }
                        className={`rounded-xl border p-4 shadow-sm transition ${
                          isDragging
                            ? "opacity-50 border-dashed border-yellow-400 bg-yellow-50/40"
                            : dropIndicatorClass
                        } ${isDriverTab ? "cursor-grab active:cursor-grabbing" : ""}`}
                      >
                        <div className="flex items-start justify-between gap-3 sm:gap-4">
                          {isDriverTab && (
                            <div className="flex shrink-0 items-center gap-2 self-center border-r border-gray-200 pr-3">
                              <div
                                title="Arrossega per reordenar"
                                className="flex flex-col items-center justify-center gap-1 text-gray-400 select-none"
                              >
                                <svg
                                  width="14"
                                  height="18"
                                  viewBox="0 0 14 18"
                                  fill="currentColor"
                                  aria-hidden="true"
                                >
                                  <circle cx="4" cy="3" r="1.5" />
                                  <circle cx="10" cy="3" r="1.5" />
                                  <circle cx="4" cy="9" r="1.5" />
                                  <circle cx="10" cy="9" r="1.5" />
                                  <circle cx="4" cy="15" r="1.5" />
                                  <circle cx="10" cy="15" r="1.5" />
                                </svg>
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-black leading-none ${
                                    hasManualOrder
                                      ? "bg-gray-950 text-yellow-400"
                                      : "bg-gray-100 text-gray-600"
                                  }`}
                                >
                                  #{index + 1}
                                </span>
                              </div>

                              <div className="flex flex-col gap-1">
                                <button
                                  type="button"
                                  disabled={index === 0}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveDriverByOffset(rowId, -1);
                                  }}
                                  aria-label={`Pujar ${r.name || "pilot"} una posició`}
                                  title="Pujar una posició"
                                  className="flex h-6 w-7 items-center justify-center rounded-md border border-gray-200 bg-gray-50 text-xs font-black text-gray-700 transition hover:border-gray-950 hover:bg-gray-950 hover:text-yellow-400 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-gray-200 disabled:hover:bg-gray-50 disabled:hover:text-gray-700"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  disabled={index === filteredResults.length - 1}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveDriverByOffset(rowId, 1);
                                  }}
                                  aria-label={`Baixar ${r.name || "pilot"} una posició`}
                                  title="Baixar una posició"
                                  className="flex h-6 w-7 items-center justify-center rounded-md border border-gray-200 bg-gray-50 text-xs font-black text-gray-700 transition hover:border-gray-950 hover:bg-gray-950 hover:text-yellow-400 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-gray-200 disabled:hover:bg-gray-50 disabled:hover:text-gray-700"
                                >
                                  ↓
                                </button>
                              </div>
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <CmsSummary tab={activeTab} row={r} relations={relations} />
                          </div>

                          {activeTab !== "contacts" && (
                            <div className="flex gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setError("");
                                  setSuccessMsg("");
                                  setEditingItem(r);
                                }}
                                className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-black uppercase text-gray-800 hover:bg-gray-200 transition"
                              >
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => eliminarCmsItem(r.id)}
                                className="rounded-lg bg-red-100 px-3 py-1.5 text-xs font-black uppercase text-red-700 hover:bg-red-200 transition"
                              >
                                Eliminar
                              </button>
                            </div>
                          )}
                        </div>

                        {activeTab === "contacts" && (
                          <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
                            <button
                              onClick={async () => {
                                const nouEstat = r.status === "new" ? "read" : "new";
                                const { error: err } = await supabase
                                  .from("contact_messages")
                                  .update({ status: nouEstat })
                                  .eq("id", r.id);
                                if (err) {
                                  setError("No s'ha pogut canviar l'estat: " + err.message);
                                  return;
                                }
                                setSuccessMsg("Estat actualitzat");
                                carregarCmsRows("contacts");
                                carregarComptadors();
                              }}
                              className="rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-black uppercase text-white hover:bg-gray-800 transition"
                            >
                              {r.status === "new" ? "Marcar com a llegit" : "Marcar com a nou"}
                            </button>
                            {r.email && (
                              <a
                                href={`mailto:${r.email}?subject=${encodeURIComponent(`Re: ${r.subject || "VelociCAT Junior Team"}`)}`}
                                className="rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-black uppercase text-gray-950 hover:bg-yellow-300 transition"
                              >
                                Respondre per email
                              </a>
                            )}
                            <button
                              onClick={() => eliminarCmsItem(r.id)}
                              className="rounded-lg bg-red-100 px-3 py-1.5 text-xs font-black uppercase text-red-700 hover:bg-red-200 transition"
                            >
                              Eliminar missatge
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ========================================================= */}
      {/* MODAL NOU / EDITAR COTXE */}
      {/* ========================================================= */}
      {mostrarModalCotxe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl my-8">
            <div className="flex justify-between items-center border-b pb-3">
              <h2 className="text-2xl font-black italic uppercase text-gray-900">
                {cotxeEditant ? "Editar Vehicle" : "Nou Vehicle de Competició"}
              </h2>
              <button
                onClick={() => setMostrarModalCotxe(false)}
                className="text-gray-400 hover:text-gray-900 font-black text-xl"
              >
                ✕
              </button>
            </div>

            {errorModalCotxe && (
              <div className="mt-4 p-3 bg-red-100 border border-red-300 text-red-800 rounded-lg text-sm font-bold">
                {errorModalCotxe}
              </div>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Model del Vehicle *</label>
                <input
                  type="text"
                  placeholder="p. ex. FORD FOCUS MK1 1.6 16V"
                  value={formCotxe.model}
                  onChange={(e) => setFormCotxe({ ...formCotxe, model: e.target.value })}
                  className="w-full border rounded-lg px-4 py-2 font-bold focus:border-red-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Grup FIA *</label>
                  <input
                    type="text"
                    placeholder="p. ex. Gr. A, Rally4, N..."
                    value={formCotxe.fia_group}
                    onChange={(e) => setFormCotxe({ ...formCotxe, fia_group: e.target.value })}
                    className="w-full border rounded-lg px-4 py-2 focus:border-red-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Propietat</label>
                  <select
                    value={formCotxe.ownership}
                    onChange={(e) => setFormCotxe({ ...formCotxe, ownership: e.target.value })}
                    className="w-full border rounded-lg px-4 py-2 focus:border-red-600 focus:outline-none"
                  >
                    <option value="escuderia">Vehicle de l'escuderia</option>
                    <option value="particular">Vehicle particular</option>
                  </select>
                </div>
              </div>

              {formCotxe.ownership === "escuderia" && (
                <div className="rounded-xl bg-gray-50 p-4 border space-y-3">
                  <p className="text-xs font-black uppercase text-gray-700">Modalitats de cessió disponibles</p>
                  <p className="text-xs text-gray-500">
                    Al web es mostrarà &laquo;Consultar condicions de la cessió&raquo; (sense preus públics).
                  </p>
                  <div className="flex flex-wrap gap-4 pt-1">
                    <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formCotxe.rentable_rally}
                        onChange={(e) => setFormCotxe({ ...formCotxe, rentable_rally: e.target.checked })}
                      />
                      Cessió disponible per a Rally
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formCotxe.rentable_sprint}
                        onChange={(e) => setFormCotxe({ ...formCotxe, rentable_sprint: e.target.checked })}
                      />
                      Cessió disponible per a Sprint
                    </label>
                  </div>
                </div>
              )}

              {/* FOTOGRAFIES DEL VEHICLE */}
              <div className="space-y-2 border-t pt-4">
                <label className="block text-xs font-bold uppercase text-gray-700">
                  Fotografies del Vehicle ({formCotxe.photos.length})
                </label>
                {formCotxe.photos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {formCotxe.photos.map((url, idx) => (
                      <div key={url + idx} className="relative group rounded-lg overflow-hidden border bg-gray-900">
                        <img src={url} alt="Cotxe" className="h-20 w-full object-cover" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1 transition">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => moureFoto(idx, "esquerra")}
                              className="text-white bg-gray-800 p-1 rounded text-xs hover:bg-gray-700"
                            >
                              ←
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => desenllacarFoto(idx)}
                            className="text-white bg-red-600 p-1 rounded text-xs hover:bg-red-700"
                          >
                            ✕
                          </button>
                          {idx < formCotxe.photos.length - 1 && (
                            <button
                              type="button"
                              onClick={() => moureFoto(idx, "dreta")}
                              className="text-white bg-gray-800 p-1 rounded text-xs hover:bg-gray-700"
                            >
                              →
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setArxiusFotos(e.target.files)}
                    className="block w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-black file:bg-gray-900 file:text-white hover:file:bg-gray-800 cursor-pointer"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    Pots seleccionar diverses fotos simultàniament (màxim 8 MB cadascuna).
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t pt-4">
              <button
                type="button"
                onClick={() => setMostrarModalCotxe(false)}
                className="rounded-lg px-4 py-2 font-bold text-gray-600 hover:bg-gray-100 transition"
              >
                Cancel·lar
              </button>
              <button
                type="button"
                disabled={pujantFotos}
                onClick={guardarCotxe}
                className="rounded-lg bg-yellow-400 px-6 py-2 font-black uppercase text-red-700 hover:bg-yellow-500 transition shadow-sm"
              >
                {pujantFotos ? "Pujant fotografies..." : cotxeEditant ? "Desar Canvis" : "Crear Vehicle"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL NOU / EDITAR ESDEVENIMENT */}
      {/* ========================================================= */}
      {mostrarModalEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl my-8">
            <div className="flex justify-between items-center border-b pb-3">
              <h2 className="text-2xl font-black italic uppercase text-gray-900">
                {eventEditant ? "Editar Esdeveniment" : "Nou Rally o Cursa"}
              </h2>
              <button
                onClick={() => setMostrarModalEvent(false)}
                className="text-gray-400 hover:text-gray-900 font-black text-xl"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Nom de la cursa *</label>
                <input
                  type="text"
                  placeholder="p. ex. Rally Lloret de Mar"
                  value={formEvent.name}
                  onChange={(e) => setFormEvent({ ...formEvent, name: e.target.value })}
                  className="w-full border rounded-lg px-4 py-2 font-bold focus:border-red-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Tipus de prova</label>
                <select
                  value={formEvent.event_type}
                  onChange={(e) => setFormEvent({ ...formEvent, event_type: e.target.value })}
                  className="w-full border rounded-lg px-4 py-2 focus:border-red-600 focus:outline-none"
                >
                  <option value="rally">Rally (amb copilot)</option>
                  <option value="rally_sprint">Rally-sprint (amb copilot)</option>
                  <option value="pujada_costa">Pujada en costa (individual)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Data d'inici *</label>
                  <input
                    type="date"
                    value={formEvent.start_date}
                    onChange={(e) => setFormEvent({ ...formEvent, start_date: e.target.value })}
                    className="w-full border rounded-lg px-4 py-2 focus:border-red-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Data de finalització *</label>
                  <input
                    type="date"
                    value={formEvent.end_date}
                    onChange={(e) => setFormEvent({ ...formEvent, end_date: e.target.value })}
                    className="w-full border rounded-lg px-4 py-2 focus:border-red-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Assignar vehicles disponibles per a aquesta prova:
                </label>
                <div className="space-y-1 max-h-36 overflow-y-auto border rounded-lg p-3">
                  {cotxes.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-xs font-bold text-gray-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formEvent.assigned_cars.includes(c.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFormEvent({ ...formEvent, assigned_cars: [...formEvent.assigned_cars, c.id] });
                          } else {
                            setFormEvent({
                              ...formEvent,
                              assigned_cars: formEvent.assigned_cars.filter((id) => id !== c.id),
                            });
                          }
                        }}
                      />
                      {c.model} ({c.fia_group})
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t pt-4">
              <button
                type="button"
                onClick={() => setMostrarModalEvent(false)}
                className="rounded-lg px-4 py-2 font-bold text-gray-600 hover:bg-gray-100 transition"
              >
                Cancel·lar
              </button>
              <button
                type="button"
                onClick={guardarEsdeveniment}
                className="rounded-lg bg-gray-950 px-6 py-2 font-black uppercase text-white hover:bg-gray-800 transition shadow-sm"
              >
                {eventEditant ? "Desar Canvis" : "Crear Cursa"}
              </button>
            </div>
          </div>
        </div>
      )}
      {mostrarGuiaLive && <RallyLiveGuideModal onClose={() => setMostrarGuiaLive(false)} />}
      {mostrarModalConsolidar && (
        <ConsolidarResultatsModal
          initialEventId={consolidarEventId}
          events={relations.events}
          drivers={relations.drivers}
          cars={relations.cars}
          onClose={() => setMostrarModalConsolidar(false)}
          onSuccess={(msg) => setSuccessMsg(msg)}
          onError={(msg) => setError(msg)}
          onRefreshLive={() => carregarCmsRows("live")}
          onRefreshResults={() => {
            if (activeTab === "results") carregarCmsRows("results");
            carregarComptadors();
          }}
        />
      )}
      {recomanacionsEvent && (
        <EventRecommendationsModal
          event={recomanacionsEvent}
          cars={cotxes}
          bookings={reserves}
          contacts={allContacts}
          onClose={() => setRecomanacionsEvent(null)}
          onGoToBookings={() => {
            setRecomanacionsEvent(null);
            setActiveTab("bookings");
          }}
        />
      )}
    </div>
  );
}

// =========================================================================
// MODAL GUIA D'ÚS: PAUTES PAS A PAS PER A RALLY LIVE
// =========================================================================

function RallyLiveGuideModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const steps = [
    {
      num: "01",
      title: "Abans del rally · Preparació",
      points: [
        "Comprova que la prova està creada a la pestanya Calendari amb les dates correctes.",
        "Assegura't que el pilot (o pilots) que seguiran el directe existeixen a la pestanya Pilots (això ajuda l'extractor automàtic a reconèixer-los).",
      ],
    },
    {
      num: "02",
      title: "Al principi del rally · Activar i oblidar (1 sol clic)",
      points: [
        "Tria el rally del calendari, selecciona la prova a la pestanya «🏁 PDE-Racing (Directe)» i prem «✨ Detectar pilots de VelociCAT» (o marca'ls manualment amb les caselles).",
        "Prem «🚀 Activar seguiment automàtic»: a partir d'aquest moment ja pots tancar aquesta pàgina i el navegador.",
        "Cada vegada que PDE-Racing publiqui un tram nou (TC1, TC2…) o actualitzi la classificació, el servidor el publicarà automàticament al web agrupat per trams.",
        "Si alguna prova no és a PDE-Racing, sempre tens disponibles les pestanyes «🌐 Altra URL Oficial», «📋 Enganxar taula/text (Pla B)» i «+ Crear Rally LIVE» manual.",
      ],
    },
    {
      num: "03",
      title: "On es veuen els temps al web públic?",
      points: [
        "Durant el rally: al bàner vermell superior, a /live i dins la fitxa de la prova (/rallys/[id]), tots els temps agrupats per tram (TC1 → TC2 → … → Classificació Provisional / Resultats Finals).",
        "En acabar el rally: tots els temps tram per tram queden guardats permanentment dins la fitxa del rally (/rallys/[id]). A /pilots només apareixen els podis 1r, 2n i 3r amb medalla oficial un cop confirmis els resultats finals.",
      ],
    },
    {
      num: "04",
      title: "Al final del rally · Confirmar i publicar resultats finals",
      points: [
        "Torna a /admin → Rally LIVE i prem «🏁 Finalitzar i publicar resultats finals»: el sistema fa una última comprovació automàtica contra PDE-Racing i preomple cada pilot amb la seva Classificació Final.",
        "En confirmar: s'atura el seguiment automàtic, els trams queden arxivats dins la fitxa de l'esdeveniment i els podis (1r, 2n i 3r) es publiquen automàticament amb la seva medalla a /pilots i a /rallys/[id].",
      ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rally-live-guide-title"
        className="relative my-8 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-t-8 border-yellow-400 bg-white shadow-2xl"
      >
        <div className="relative bg-gray-950 px-6 py-5 text-white sm:px-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tancar guia d'ús"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 font-black text-gray-300 transition hover:bg-red-600 hover:text-white"
          >
            ✕
          </button>
          <span className="inline-block rounded bg-red-600 px-2.5 py-0.5 text-[11px] font-black uppercase text-white">
            Manual ràpid · Admin
          </span>
          <h2
            id="rally-live-guide-title"
            className="mt-2 text-2xl font-black uppercase italic text-yellow-400 sm:text-3xl"
          >
            Guia d&apos;ús de Rally LIVE
          </h2>
          <p className="mt-1 text-xs text-gray-300 sm:text-sm">
            Pautes pas a pas per gestionar el cronometratge en directe durant una competició i consolidar-ne els resultats finals.
          </p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6 sm:p-8">
          {steps.map((step) => (
            <div key={step.num} className="rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-950 text-xs font-black italic text-yellow-400">
                  {step.num}
                </span>
                <h3 className="text-base font-black uppercase text-gray-950">{step.title}</h3>
              </div>
              <ul className="mt-3 space-y-2 pl-11 text-xs leading-relaxed text-gray-700 sm:text-sm">
                {step.points.map((point, idx) => (
                  <li key={idx} className="list-disc">
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="rounded-xl border border-yellow-300 bg-yellow-50 p-4 text-xs leading-relaxed text-yellow-950">
            <b>💡 Consell ràpid:</b> abans d&apos;un rally real, pots fer una prova creant 1 tram manual amb <i>Directe actiu (LIVE)</i>, comprovar com es veu a <code>/live</code> i a la fitxa del rally, i després eliminar el tram de prova des del llistat inferior.
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-gray-200 bg-gray-50 px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-gray-950 px-6 py-2.5 text-xs font-black uppercase text-yellow-400 shadow transition hover:bg-red-600 hover:text-white"
          >
            Entesos, tancar
          </button>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// MODAL DE CONSOLIDACIÓ: TRASPÀS DE RALLY LIVE A RESULTATS OFICIALS
// =========================================================================

function ConsolidarResultatsModal({
  initialEventId,
  events,
  drivers,
  cars,
  onClose,
  onSuccess,
  onError,
  onRefreshLive,
  onRefreshResults,
}: {
  initialEventId: number | null;
  events: Option[];
  drivers: Option[];
  cars: Option[];
  onClose: () => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
  onRefreshLive: () => void;
  onRefreshResults: () => void;
}) {
  const [selectedEventId, setSelectedEventId] = useState<number | null>(
    initialEventId || (events[0] ? events[0].id : null)
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [archiveLive, setArchiveLive] = useState(true);
  const [publishResults, setPublishResults] = useState(true);
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    if (!selectedEventId) {
      setLoading(false);
      setRows([]);
      return;
    }

    let cancel = false;
    const carregarTrams = async () => {
      setLoading(true);
      try {
        // Si aquesta prova té seguiment automàtic actiu, fem 1 última sincronització abans de llegir els resultats finals
        const {
          data: { session: authSession },
        } = await supabase.auth.getSession();
        if (authSession?.access_token) {
          await fetch("/api/live-sync", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${authSession.access_token}`,
            },
            body: JSON.stringify({ action: "sync", eventId: selectedEventId }),
          }).catch(() => null);
        }

        const { data, error } = await supabase
          .from("live_updates")
          .select("*,drivers(id,name,car_id,role)")
          .eq("event_id", selectedEventId)
          .order("id", { ascending: true });

        if (error) throw error;
        if (cancel) return;

        if (!data || data.length === 0) {
          setRows([]);
          setLoading(false);
          return;
        }

        // Agrupar per pilot (driver_id)
        const map = new Map<number, any[]>();
        data.forEach((u) => {
          const dId = u.driver_id ? Number(u.driver_id) : 0;
          if (!map.has(dId)) map.set(dId, []);
          map.get(dId)!.push(u);
        });

        const extractedRows: any[] = [];
        for (const [dId, updates] of map.entries()) {
          // Prioritzem explícitament el registre de "Classificació Final" / "Provisional" si existeix
          const finalRow = [...updates]
            .reverse()
            .find((u) => /classificaci[oó]\s*(?:final|provisional)|^final\b/i.test(String(u.stage || "")));
          const latest = finalRow || updates[updates.length - 1];
          const driverObj = drivers.find((d) => d.id === dId) || latest.drivers;
          const defaultCarId = driverObj?.carId || (cars[0] ? cars[0].id : null);
          const carObj = cars.find((c) => c.id === defaultCarId);
          const msgText = String(latest.message || "");
          const stageText = String(latest.stage || "");

          // Intentem extreure el nom de categoria del missatge de PDE-Racing/Live (prioritzant «Categoria: ...»)
          const parseCatFromText = (txt: string) =>
            txt.match(/(?:^|\s*[·|]\s*)categoria\s*:\s*([^·|]+?)(?=\s*(?:[·|]|$))/i)?.[1]?.trim() ||
            txt.match(/a\s+([^()]+?)\s*$/i)?.[1]?.trim() ||
            txt.match(/\(([^()]+)\)\s*$/)?.[1]?.trim() ||
            "";
          const catFromMsg =
            parseCatFromText(msgText) ||
            updates.map((u) => parseCatFromText(String(u.message || ""))).find(Boolean) ||
            "";
          const defaultCat = catFromMsg || carObj?.fiaGroup || "Rally";

          const isDsq = /\bdsq\b|desqualif|excl/i.test(`${stageText} ${msgText}`);
          const isDns = /\bdns\b|no pren la sortida/i.test(`${stageText} ${msgText}`);
          const isDnf = !isDsq && !isDns && /\bdnf\b|aband[oó]|avaria|accident|sortida/i.test(`${stageText} ${msgText}`);
          const resolvedStatus = isDsq ? "dsq" : isDns ? "dns" : isDnf ? "dnf" : "finished";

          extractedRows.push({
            driver_id: dId || (drivers[0] ? drivers[0].id : null),
            driver_name: driverObj?.label || (driverObj?.name ? driverObj.name : "Pilot no assignat"),
            copilot_id: null,
            car_id: defaultCarId,
            category: defaultCat,
            overall_position: latest.position != null ? String(latest.position) : "",
            category_position: latest.category_position != null ? String(latest.category_position) : "",
            time: latest.time || "",
            gap: latest.gap || "",
            status: resolvedStatus,
            summary:
              msgText ||
              (latest.stage ? `Oficialitzat des del Live (${latest.stage})` : ""),
            latestStage: latest.stage || "Últim tram",
            included: true,
          });
        }

        setRows(extractedRows);
      } catch (err: any) {
        if (!cancel) onError("Error carregant dades del Live: " + err.message);
      } finally {
        if (!cancel) setLoading(false);
      }
    };

    carregarTrams();
    return () => {
      cancel = true;
    };
  }, [selectedEventId, drivers, cars, onError]);

  const updateRow = (index: number, patch: Partial<any>) => {
    setRows((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  };

  const handleSave = async () => {
    if (!selectedEventId) {
      alert("Selecciona un rally vàlid.");
      return;
    }

    const selectedRows = rows.filter((r) => r.included && r.driver_id);
    if (selectedRows.length === 0) {
      alert("No hi ha cap pilot seleccionat per consolidar.");
      return;
    }

    setSaving(true);
    try {
      const ev = events.find((e) => e.id === Number(selectedEventId));
      const season = ev?.startDate ? new Date(ev.startDate).getFullYear() : new Date().getFullYear();

      let savedCount = 0;
      for (const row of selectedRows) {
        const { data: existing } = await supabase
          .from("rally_results")
          .select("id")
          .eq("event_id", Number(selectedEventId))
          .eq("driver_id", Number(row.driver_id))
          .maybeSingle();

        const payload = {
          event_id: Number(selectedEventId),
          driver_id: Number(row.driver_id),
          copilot_id: row.copilot_id ? Number(row.copilot_id) : null,
          car_id: row.car_id ? Number(row.car_id) : null,
          season: Number(season),
          category: row.category ? String(row.category).trim() : null,
          overall_position: row.overall_position !== "" ? Number(row.overall_position) : null,
          category_position: row.category_position !== "" ? Number(row.category_position) : null,
          status: row.status || "finished",
          time: row.time ? String(row.time).trim() : null,
          gap: row.gap ? String(row.gap).trim() : null,
          summary: row.summary ? String(row.summary).trim() : null,
          published: publishResults,
        };

        if (existing) {
          const { error: updErr } = await supabase
            .from("rally_results")
            .update(payload)
            .eq("id", existing.id);
          if (updErr) throw updErr;
        } else {
          const { error: insErr } = await supabase
            .from("rally_results")
            .insert(payload);
          if (insErr) throw insErr;
        }
        savedCount++;
      }

      if (archiveLive) {
        await supabase
          .from("live_updates")
          .update({ is_live: false })
          .eq("event_id", Number(selectedEventId));

        const {
          data: { session: authSession },
        } = await supabase.auth.getSession();
        if (authSession?.access_token) {
          await fetch("/api/live-sync", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${authSession.access_token}`,
            },
            body: JSON.stringify({ action: "stop", eventId: Number(selectedEventId) }),
          }).catch(() => null);
        }
      }

      onRefreshLive();
      onRefreshResults();
      onSuccess(
        `S'han publicat correctament ${savedCount} resultats oficials al palmarès dels pilots i al calendari!`
      );
      onClose();
    } catch (err: any) {
      onError("Error consolidant els resultats: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl my-8 border border-gray-200">
        <div className="flex justify-between items-start border-b pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-yellow-400 px-2 py-0.5 text-xs font-black uppercase text-red-950">
                Live &rarr; Resultats Oficials
              </span>
            </div>
            <h2 className="text-2xl font-black italic uppercase text-gray-900 mt-1">
              Consolidar Resultats Oficials
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Genera automàticament els resultats definitius a partir de l'últim tram registrat al Live de cada pilot.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-900 font-black text-2xl transition"
          >
            ✕
          </button>
        </div>

        {/* Selector de rally */}
        <div className="mt-5 p-4 bg-gray-50 rounded-xl border border-gray-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex-1 min-w-[240px]">
            <label className="block text-xs font-black uppercase text-gray-700 mb-1">
              Rally de referència:
            </label>
            <select
              value={selectedEventId || ""}
              onChange={(e) => setSelectedEventId(Number(e.target.value))}
              className="w-full border rounded-lg px-3 py-2 text-sm font-bold text-gray-900 bg-white"
            >
              {events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.label}
                </option>
              ))}
            </select>
          </div>

          <div className="text-right">
            <span className="text-xs text-gray-500 font-bold block">Estat del Live:</span>
            <span className="text-xs font-black uppercase text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full inline-block mt-0.5">
              {rows.length} {rows.length === 1 ? "pilot detectat" : "pilots detectats"}
            </span>
          </div>
        </div>

        {/* Llistat de pilots detectats */}
        <div className="mt-6">
          {loading ? (
            <div className="p-12 text-center text-gray-500 font-bold animate-pulse">
              Carregant trams i agrupant temps finals per pilot...
            </div>
          ) : rows.length === 0 ? (
            <div className="p-10 text-center rounded-xl border-2 border-dashed border-gray-300">
              <p className="font-bold text-gray-700">
                Aquest rally no té cap tram registrat a la secció Rally LIVE.
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Pots introduir temps des del Sincronitzador Automàtic o triar un altre rally.
              </p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
              {rows.map((row, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl border p-4 transition ${row.included
                    ? "border-gray-300 bg-white shadow-sm"
                    : "border-gray-200 bg-gray-50 opacity-60"
                    }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={row.included}
                        onChange={(e) => updateRow(idx, { included: e.target.checked })}
                        className="h-4 w-4 rounded text-red-600 focus:ring-red-500"
                      />
                      <span className="text-base font-black italic uppercase text-gray-900">
                        {row.driver_name}
                      </span>
                    </label>

                    <div className="flex items-center gap-2 text-xs font-bold">
                      <span className="text-gray-500">Últim tram:</span>
                      <span className="bg-yellow-100 text-red-800 px-2 py-0.5 rounded font-black">
                        {row.latestStage}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    {/* Vehicle */}
                    <div>
                      <label className="block font-bold text-gray-600 mb-1">Cotxe assignat:</label>
                      <select
                        value={row.car_id || ""}
                        onChange={(e) => {
                          const cid = Number(e.target.value);
                          const cObj = cars.find((c) => c.id === cid);
                          updateRow(idx, {
                            car_id: cid,
                            category:
                              row.category && row.category !== "Rally"
                                ? row.category
                                : cObj?.fiaGroup || row.category,
                          });
                        }}
                        className="w-full border rounded-lg p-2 font-bold bg-white text-gray-900"
                      >
                        {cars.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Copilot */}
                    <div>
                      <label className="block font-bold text-gray-600 mb-1">Copilot (opcional):</label>
                      <select
                        value={row.copilot_id || ""}
                        onChange={(e) =>
                          updateRow(idx, {
                            copilot_id: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        className="w-full border rounded-lg p-2 font-bold bg-white text-gray-900"
                      >
                        <option value="">Sense copilot / No definit</option>
                        {drivers
                          .filter((d) => d.id !== row.driver_id)
                          .map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.label}
                            </option>
                          ))}
                      </select>
                    </div>

                    {/* Posició Categoria (Prioritària) */}
                    <div>
                      <label className="block font-black text-red-700 mb-1">Pos. Categoria ★:</label>
                      <input
                        type="number"
                        placeholder="Ex: 1"
                        value={row.category_position}
                        onChange={(e) => updateRow(idx, { category_position: e.target.value })}
                        className="w-full border-2 border-yellow-400 bg-yellow-50/40 rounded-lg p-2 font-black text-gray-900"
                      />
                    </div>

                    {/* Posició General (Opcional) */}
                    <div>
                      <label className="block font-bold text-gray-500 mb-1">Pos. General (opcional):</label>
                      <input
                        type="number"
                        placeholder="Opcional"
                        value={row.overall_position}
                        onChange={(e) => updateRow(idx, { overall_position: e.target.value })}
                        className="w-full border rounded-lg p-2 font-bold text-gray-700"
                      />
                    </div>

                    {/* Temps Total */}
                    <div>
                      <label className="block font-bold text-gray-600 mb-1">Temps Total:</label>
                      <input
                        type="text"
                        placeholder="Ex: 1:12:45.3"
                        value={row.time}
                        onChange={(e) => updateRow(idx, { time: e.target.value })}
                        className="w-full border rounded-lg p-2 font-mono font-bold text-gray-900"
                      />
                    </div>

                    {/* Diferència */}
                    <div>
                      <label className="block font-bold text-gray-600 mb-1">Diferència:</label>
                      <input
                        type="text"
                        placeholder="Ex: +18.2s"
                        value={row.gap}
                        onChange={(e) => updateRow(idx, { gap: e.target.value })}
                        className="w-full border rounded-lg p-2 font-mono font-bold text-gray-900"
                      />
                    </div>

                    {/* Categoria */}
                    <div>
                      <label className="block font-bold text-gray-600 mb-1">Categoria:</label>
                      <input
                        type="text"
                        placeholder="Ex: Rally4"
                        value={row.category}
                        onChange={(e) => updateRow(idx, { category: e.target.value })}
                        className="w-full border rounded-lg p-2 font-bold text-gray-900"
                      />
                    </div>

                    {/* Estat */}
                    <div>
                      <label className="block font-bold text-gray-600 mb-1">Estat de cursa:</label>
                      <select
                        value={row.status}
                        onChange={(e) => updateRow(idx, { status: e.target.value })}
                        className="w-full border rounded-lg p-2 font-bold bg-white text-gray-900"
                      >
                        <option value="finished">Classificat / Finalitzat</option>
                        <option value="dnf">DNF (Abandó / Avaria)</option>
                        <option value="dsq">DSQ (Desqualificat)</option>
                        <option value="dns">DNS (No va sortir)</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Opcions addicionals i botons d'acció */}
        <div className="mt-6 border-t pt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-gray-700 bg-gray-50 p-3 rounded-xl border">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={archiveLive}
                onChange={(e) => setArchiveLive(e.target.checked)}
                className="h-4 w-4 rounded text-red-600 focus:ring-red-500"
              />
              <span>Arxivar els trams del Live (marcar la cursa com a finalitzada a la web)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={publishResults}
                onChange={(e) => setPublishResults(e.target.checked)}
                className="h-4 w-4 rounded text-red-600 focus:ring-red-500"
              />
              <span>Publicar directament al web (visible al Palmarès del pilot i fitxa del rally)</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border px-5 py-2.5 text-xs font-black uppercase text-gray-700 hover:bg-gray-100 transition disabled:opacity-50"
            >
              Cancel·lar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || rows.filter((r) => r.included).length === 0}
              className="rounded-lg bg-red-600 px-6 py-2.5 text-xs font-black uppercase text-white shadow hover:bg-red-700 transition disabled:opacity-50 flex items-center gap-2"
            >
              {saving ? (
                <>
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Publicant resultats...
                </>
              ) : (
                <>
                  <span>💾</span>
                  Confirmar i Publicar Resultats ({rows.filter((r) => r.included).length})
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// COMPONENT LIVE SYNC STATION: EXTRACCIÓ I SINCRONITZACIÓ DE TEMPS
// =========================================================================

function LiveSyncStation({
  events,
  drivers,
  liveRows,
  onRefresh,
  onOpenConsolidar,
  onSuccess,
  onError,
}: {
  events: Option[];
  drivers: Option[];
  liveRows: Row[];
  onRefresh: () => void;
  onOpenConsolidar: (eventId: number | null) => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [selectedEventId, setSelectedEventId] = useState<number | "">("");
  const [selectedDriverIds, setSelectedDriverIds] = useState<number[]>([]);
  const [autoDetectedDriverIds, setAutoDetectedDriverIds] = useState<number[]>([]);
  const [autoDetectedUnmatched, setAutoDetectedUnmatched] = useState<
    Array<{ pilotName: string; copilotName: string | null; carModel: string | null }>
  >([]);
  const [detectingVelocicat, setDetectingVelocicat] = useState(false);
  const [timingUrl, setTimingUrl] = useState("https://www.pde-racing.com/home.php#");
  const [rawText, setRawText] = useState("");
  const [inputMode, setInputMode] = useState<"pde" | "url" | "text">("pde");

  // Estat de seguiment automàtic persistent ("activar i oblidar")
  const [activeSession, setActiveSession] = useState<{
    id: number;
    event_id: number;
    source_mode: string;
    source_url: string | null;
    pde_event_id: number | null;
    pde_event_title: string | null;
    pde_category_mode: string | null;
    driver_ids: number[];
    is_active: boolean;
    last_synced_at: string | null;
    last_sync_summary: string | null;
    last_error: string | null;
    rally_events?: { name?: string | null } | Array<{ name?: string | null }> | null;
  } | null>(null);
  const [serviceRoleConfigured, setServiceRoleConfigured] = useState<boolean | null>(null);
  const [trackingTableMissing, setTrackingTableMissing] = useState(false);
  const [trackingBusy, setTrackingBusy] = useState(false);

  // Estats específics per a PDE-Racing
  const [pdeCatalog, setPdeCatalog] = useState<
    Array<{ id: number; date: string; title: string; subtitle: string; isFeatured?: boolean }>
  >([]);
  const [pdeEventId, setPdeEventId] = useState<number | "">("");
  const [pdeTrophies, setPdeTrophies] = useState<Array<{ id: number; name: string }>>([]);
  const [pdeCategoryMode, setPdeCategoryMode] = useState<string>("auto");
  const [pdeLoadingCatalog, setPdeLoadingCatalog] = useState(false);
  const [pdeDetectedInfo, setPdeDetectedInfo] = useState<{
    eventTitle: string;
    dateText?: string;
    drivers?: Array<{
      driverId: number | null;
      driverName: string;
      selectedCategoryName?: string;
      carModel?: string | null;
      stagesCount: number;
      note?: string;
    }>;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [detectedStages, setDetectedStages] = useState<any[]>([]);
  const [selectedStages, setSelectedStages] = useState<Record<string, boolean>>({});
  const [extractSource, setExtractSource] = useState<string>("");
  const [importing, setImporting] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const wasManualCancelRef = useRef(false);
  const hasInitDriversRef = useRef(false);

  const loadTrackingStatus = useCallback(async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      const res = await fetch("/api/live-sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ action: "status" }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setTrackingTableMissing(Boolean(data.tableMissing));
        setServiceRoleConfigured(Boolean(data.serviceRoleConfigured));
        setActiveSession(data.activeSession || null);
      }
    } catch {
      // Silenciós
    }
  }, []);

  useEffect(() => {
    void loadTrackingStatus();
  }, [loadTrackingStatus]);

  const activateAutoTracking = useCallback(async () => {
    if (selectedEventId === "") {
      onError("Selecciona primer el rally del calendari.");
      return;
    }
    if (selectedDriverIds.length === 0) {
      onError("Marca com a mínim un pilot per rastrejar (o prem «Detectar pilots de VelociCAT»).");
      return;
    }

    setTrackingBusy(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Cal tenir la sessió iniciada.");

      const selectedPdeObj = pdeCatalog.find((e) => e.id === Number(pdeEventId));
      const res = await fetch("/api/live-sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: "activate",
          eventId: Number(selectedEventId),
          sourceMode: inputMode === "url" ? "url" : "pde",
          sourceUrl:
            inputMode === "url" ? timingUrl.trim() : "https://www.pde-racing.com/home.php#",
          pdeEventId: pdeEventId !== "" ? Number(pdeEventId) : null,
          pdeEventTitle: selectedPdeObj?.title || null,
          pdeCategoryMode,
          driverIds: selectedDriverIds,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.tableMissing) setTrackingTableMissing(true);
        throw new Error(data?.error || "No s'ha pogut activar el seguiment automàtic.");
      }

      setTrackingTableMissing(false);
      setServiceRoleConfigured(Boolean(data.serviceRoleConfigured));
      setActiveSession(data.activeSession || null);
      onRefresh();

      if (data.syncError) {
        onError(`Seguiment activat, però la primera comprovació ha donat avís: ${data.syncError}`);
      } else {
        onSuccess(
          `Seguiment automàtic ACTIVAT! ${data.syncResult?.summary ? `${data.syncResult.summary}. ` : ""}Ja pots tancar aquesta pantalla: cada tram nou es publicarà sol fins que entris a confirmar els resultats finals.`
        );
      }
    } catch (err: any) {
      onError(err?.message || "Error activant el seguiment automàtic.");
    } finally {
      setTrackingBusy(false);
    }
  }, [
    selectedEventId,
    selectedDriverIds,
    pdeCatalog,
    pdeEventId,
    inputMode,
    timingUrl,
    pdeCategoryMode,
    onRefresh,
    onSuccess,
    onError,
  ]);

  const syncActiveTrackingNow = useCallback(async () => {
    setTrackingBusy(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Cal tenir la sessió iniciada.");

      const res = await fetch("/api/live-sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: "sync",
          eventId: activeSession?.event_id,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "No s'ha pogut sincronitzar ara.");

      setActiveSession(data.activeSession || null);
      onRefresh();
      onSuccess(data.syncResult?.summary || "Sincronització completada.");
    } catch (err: any) {
      onError(err?.message || "Error sincronitzant el directe.");
    } finally {
      setTrackingBusy(false);
    }
  }, [activeSession, onRefresh, onSuccess, onError]);

  const stopAutoTracking = useCallback(async () => {
    if (!window.confirm("Vols aturar el seguiment automàtic en segon pla?")) return;
    setTrackingBusy(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Cal tenir la sessió iniciada.");

      const res = await fetch("/api/live-sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ action: "stop", eventId: activeSession?.event_id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "No s'ha pogut aturar el seguiment.");

      setActiveSession(null);
      onSuccess("Seguiment automàtic aturat.");
    } catch (err: any) {
      onError(err?.message || "Error aturant el seguiment.");
    } finally {
      setTrackingBusy(false);
    }
  }, [activeSession, onSuccess, onError]);

  const getStageSelectionKey = useCallback(
    (st: { driverId?: number | null; driverName?: string; stage: string }) =>
      `${st.driverId ?? st.driverName ?? "0"}::${String(st.stage || "").trim().toUpperCase()}`,
    []
  );

  const toggleDriverSelection = useCallback((driverId: number) => {
    setSelectedDriverIds((prev) =>
      prev.includes(driverId) ? prev.filter((id) => id !== driverId) : [...prev, driverId]
    );
  }, []);

  const cancelExtraction = useCallback(() => {
    wasManualCancelRef.current = true;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setLoading(false);
  }, []);

  const discardDetectedStages = useCallback(() => {
    setDetectedStages([]);
    setSelectedStages({});
    setExtractSource("");
    setPdeDetectedInfo(null);
  }, []);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const detectVelocicatDrivers = useCallback(
    async (explicitEventId?: number, silent = false) => {
      const targetId = explicitEventId ?? (pdeEventId !== "" ? Number(pdeEventId) : undefined);
      setDetectingVelocicat(true);
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) return;

        const qs = targetId
          ? `?provider=pde-racing&action=detect&eventId=${targetId}`
          : `?provider=pde-racing&action=detect`;

        const res = await fetch(`/api/extract-rally-times${qs}`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || "No s'han pogut detectar els pilots a PDE-Racing.");

        if (data.eventMeta && Array.isArray(data.eventMeta.trophies)) {
          setPdeTrophies(data.eventMeta.trophies);
        }

        const matchedIds: number[] = Array.isArray(data.matchedDriverIds)
          ? data.matchedDriverIds.map((id: unknown) => Number(id)).filter((id: number) => Number.isInteger(id))
          : [];
        const unmatched = Array.isArray(data.detectedEntries)
          ? data.detectedEntries
              .filter((e: any) => e.matchedDriverId == null && e.isVelocicatTeam)
              .map((e: any) => ({
                pilotName: String(e.pilotName || ""),
                copilotName: e.copilotName ? String(e.copilotName) : null,
                carModel: e.carModel ? String(e.carModel) : null,
              }))
          : [];

        setAutoDetectedDriverIds(matchedIds);
        setAutoDetectedUnmatched(unmatched);

        if (matchedIds.length > 0) {
          setSelectedDriverIds(matchedIds);
          if (!silent) {
            onSuccess(
              `Detectats i marcats automàticament ${matchedIds.length} ${
                matchedIds.length === 1 ? "pilot" : "pilots"
              } de VelociCAT a ${data.eventTitle || "PDE-Racing"}.`
            );
          }
        } else if (!silent) {
          onSuccess(
            unmatched.length > 0
              ? `S'han detectat ${unmatched.length} equips inscrits com a VelociCAT a ${data.eventTitle || "PDE-Racing"}, però no coincideixen encara amb cap nom de la pestanya Pilots.`
              : `No s'ha trobat cap pilot de VelociCAT inscrit o classificat a ${data.eventTitle || "aquesta prova"}. Pots marcar els pilots manualment.`
          );
        }
      } catch (err: any) {
        if (!silent) onError(err?.message || "Error detectant pilots de VelociCAT.");
      } finally {
        setDetectingVelocicat(false);
      }
    },
    [pdeEventId, onError, onSuccess]
  );

  const loadPdeCatalog = useCallback(async () => {
    setPdeLoadingCatalog(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      const res = await fetch("/api/extract-rally-times?provider=pde-racing", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "No s'ha pogut carregar el catàleg de PDE-Racing.");

      if (Array.isArray(data.events)) {
        setPdeCatalog(data.events);
        const initialId = data.featuredEventId || data.events[0]?.id || "";
        setPdeEventId((current) => (current !== "" ? current : initialId));
      }
      if (data.eventMeta && Array.isArray(data.eventMeta.trophies)) {
        setPdeTrophies(data.eventMeta.trophies);
      }
    } catch (err: any) {
      onError(err?.message || "No s'ha pogut connectar amb PDE-Racing.");
    } finally {
      setPdeLoadingCatalog(false);
    }
  }, [onError]);

  const loadPdeEventMeta = useCallback(async (targetId: number) => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch(`/api/extract-rally-times?provider=pde-racing&eventId=${targetId}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.eventMeta && Array.isArray(data.eventMeta.trophies)) {
        setPdeTrophies(data.eventMeta.trophies);
      }
    } catch {
      // Silenciós: les categories també es retornen en extreure temps
    }
  }, []);

  useEffect(() => {
    if (inputMode === "pde" && pdeCatalog.length === 0 && !pdeLoadingCatalog) {
      void loadPdeCatalog();
    }
  }, [inputMode, pdeCatalog.length, pdeLoadingCatalog, loadPdeCatalog]);

  const matchesLiveStage = useCallback(
    (r: Row, st: { driverId?: number | null; stage: string }) => {
      const targetDriverId = st.driverId != null ? Number(st.driverId) : null;
      return (
        Number(r.event_id) === Number(selectedEventId) &&
        (targetDriverId != null ? Number(r.driver_id) === targetDriverId : r.driver_id == null) &&
        String(r.stage || "").trim().toUpperCase() === String(st.stage || "").trim().toUpperCase()
      );
    },
    [selectedEventId]
  );

  const upsertStagesToSupabase = useCallback(
    async (stagesToSave: any[]) => {
      let count = 0;
      for (const st of stagesToSave) {
        const targetDriverId =
          st.driverId != null && Number.isInteger(Number(st.driverId))
            ? Number(st.driverId)
            : selectedDriverIds.length === 1
              ? selectedDriverIds[0]
              : null;
        const existing = liveRows.find((r) =>
          matchesLiveStage(r, { driverId: targetDriverId, stage: st.stage })
        );
        const catPos = st.category_position != null ? Number(st.category_position) : null;
        const fallbackPos = catPos == null && st.position != null ? Number(st.position) : null;

        const rawMsg =
          String(st.message || "").trim() ||
          (catPos != null
            ? catPos === 1
              ? "1r"
              : catPos === 2
                ? "2n"
                : catPos === 3
                  ? "3r"
                  : `P${catPos}`
            : "Temps registrat");
        const catTag = typeof st.category_name === "string" ? st.category_name.trim() : "";
        const resolvedMessage =
          catTag && !/categoria\s*:/i.test(rawMsg)
            ? rawMsg === "Temps registrat"
              ? `Categoria: ${catTag}`
              : `${rawMsg} · Categoria: ${catTag}`
            : rawMsg;

        const payload = {
          event_id: Number(selectedEventId),
          driver_id: targetDriverId,
          stage: st.stage,
          time: st.time,
          gap: st.gap,
          position: fallbackPos,
          category_position: catPos,
          message: resolvedMessage,
          is_live: true,
        };

        const res = existing
          ? await supabase.from("live_updates").update(payload).eq("id", existing.id)
          : await supabase.from("live_updates").insert(payload);

        if (res.error) throw res.error;
        count++;
      }
      return count;
    },
    [liveRows, matchesLiveStage, selectedEventId, selectedDriverIds]
  );

  // Inicialització per defecte
  useEffect(() => {
    if (events.length > 0 && selectedEventId === "") {
      setSelectedEventId(events[0].id);
    }
    if (drivers.length > 0 && !hasInitDriversRef.current) {
      hasInitDriversRef.current = true;
      setSelectedDriverIds(drivers.map((d) => d.id));
    }
  }, [events, drivers, selectedEventId]);

  // Recuperar URL o ID de PDE-Racing guardats de localStorage quan canvia el rally
  useEffect(() => {
    if (selectedEventId !== "") {
      try {
        const saved = localStorage.getItem("velocicat_live_url_" + selectedEventId);
        if (saved) setTimingUrl(saved);
        const savedPde = localStorage.getItem("velocicat_pde_event_" + selectedEventId);
        if (savedPde && Number.isInteger(Number(savedPde)) && Number(savedPde) > 0) {
          setPdeEventId(Number(savedPde));
        }
      } catch {
        // Ignorar errors de localStorage
      }
    }
  }, [selectedEventId]);

  // Executar extracció per a tots els pilots marcats
  const extractTimes = useCallback(
    async (isAuto = false) => {
      if (selectedDriverIds.length === 0) {
        if (!isAuto) onError("Marca com a mínim un pilot per rastrejar (o prem «Detectar pilots de VelociCAT»).");
        return;
      }
      if (inputMode === "url" && !timingUrl.trim()) {
        if (!isAuto) onError("Introdueix la URL oficial on es publiquen els temps.");
        return;
      }
      if (inputMode === "text" && !rawText.trim()) {
        if (!isAuto) onError("Enganxa el contingut o taula de la web oficial de temps.");
        return;
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      wasManualCancelRef.current = false;
      const timeoutId = setTimeout(() => controller.abort(), 28000);

      setLoading(true);
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) throw new Error("Cal tenir la sessió iniciada.");

        const selEv = events.find((e) => e.id === Number(selectedEventId));
        const targetDriversPayload = selectedDriverIds
          .map((id) => drivers.find((d) => d.id === id))
          .filter((d): d is Option => Boolean(d))
          .map((d) => ({
            id: d.id,
            name: d.label.trim(),
            timingName: d.timingName?.trim() || null,
          }));

        const isPdeUrlInput =
          inputMode === "url" && /pde-racing\.com/i.test(timingUrl.trim());

        const res = await fetch("/api/extract-rally-times", {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            url:
              inputMode === "pde"
                ? "https://www.pde-racing.com/home.php#"
                : inputMode === "url"
                  ? timingUrl.trim()
                  : undefined,
            rawText: inputMode === "text" ? rawText.trim() : undefined,
            drivers: targetDriversPayload,
            rallyName: selEv ? selEv.label : undefined,
            pdeEventId:
              inputMode === "pde" && pdeEventId !== ""
                ? Number(pdeEventId)
                : isPdeUrlInput && pdeEventId !== ""
                  ? Number(pdeEventId)
                  : undefined,
            pdeCategoryMode:
              inputMode === "pde" || isPdeUrlInput ? pdeCategoryMode : undefined,
          }),
        });
        clearTimeout(timeoutId);

        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || `Error del servidor (HTTP ${res.status}) connectant amb la web de temps.`);

        if (data.pdeMeta) {
          setPdeDetectedInfo({
            eventTitle: data.pdeMeta.eventTitle,
            dateText: data.pdeMeta.dateText,
            drivers: Array.isArray(data.pdeMeta.drivers) ? data.pdeMeta.drivers : undefined,
          });
          if (data.pdeMeta.eventId) {
            setPdeEventId(Number(data.pdeMeta.eventId));
            if (selectedEventId !== "") {
              try {
                localStorage.setItem("velocicat_pde_event_" + selectedEventId, String(data.pdeMeta.eventId));
              } catch {
                // Ignore
              }
            }
          }
          if (Array.isArray(data.pdeMeta.trophies)) {
            setPdeTrophies(data.pdeMeta.trophies);
          }
          if (Array.isArray(data.pdeMeta.catalogEvents) && data.pdeMeta.catalogEvents.length > 0) {
            setPdeCatalog(data.pdeMeta.catalogEvents);
          }
        } else {
          setPdeDetectedInfo(null);
        }

        if (Array.isArray(data.stages)) {
          setDetectedStages(data.stages);
          setExtractSource(
            data.source === "pde-racing"
              ? "Connector natiu PDE-Racing"
              : data.source === "ai"
                ? "Intel·ligència Artificial (IA)"
                : "Parser de taules automàtic"
          );

          const newMap: Record<string, boolean> = {};
          data.stages.forEach((st: any) => {
            const key = getStageSelectionKey(st);
            const existingRow = liveRows.find((r) => matchesLiveStage(r, st));
            const isChangedFinal =
              st.entry_type === "final" &&
              existingRow &&
              (existingRow.category_position !== st.category_position || existingRow.time !== st.time);
            newMap[key] = !existingRow || Boolean(isChangedFinal);
          });
          setSelectedStages(newMap);

          if (inputMode === "url" && timingUrl.trim() && selectedEventId !== "") {
            try {
              localStorage.setItem("velocicat_live_url_" + selectedEventId, timingUrl.trim());
            } catch {
              // Ignore
            }
          }

          if (!isAuto) {
            if (data.stages.length > 0) {
              const uniqueDriversFound = new Set(
                data.stages.map((s: any) => s.driverName || String(s.driverId || ""))
              ).size;
              onSuccess(
                `Detectats ${data.stages.length} registres de ${uniqueDriversFound} ${
                  uniqueDriversFound === 1 ? "pilot" : "pilots"
                } (${
                  data.source === "pde-racing"
                    ? "PDE-Racing"
                    : data.source === "ai"
                      ? "IA"
                      : "parser de taules"
                }).`
              );
            } else {
              onSuccess(
                data.note ||
                  "No s'ha trobat cap temps per als pilots seleccionats. Comprova la prova seleccionada o fes clic a «Detectar pilots de VelociCAT»."
              );
            }
          }
        }
      } catch (err: any) {
        clearTimeout(timeoutId);
        if (err?.name === "AbortError") {
          if (wasManualCancelRef.current) {
            onSuccess("Anàlisi de temps cancel·lada.");
          } else if (!isAuto) {
            onError("L'anàlisi ha trigat massa (més de 28 s) i s'ha aturat. Prova el Pla B (enganxar taula/text).");
          }
        } else if (!isAuto) {
          onError(err?.message || "Error analitzant els temps.");
        }
      } finally {
        clearTimeout(timeoutId);
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setLoading(false);
      }
    },
    [
      inputMode,
      timingUrl,
      rawText,
      selectedEventId,
      selectedDriverIds,
      events,
      drivers,
      liveRows,
      getStageSelectionKey,
      matchesLiveStage,
      pdeEventId,
      pdeCategoryMode,
      onSuccess,
      onError,
    ]
  );

  // Importar trams seleccionats a Supabase
  const importStages = async () => {
    if (selectedEventId === "") {
      onError("Selecciona un rally abans de publicar els trams.");
      return;
    }
    const toImport = detectedStages.filter((st) => selectedStages[getStageSelectionKey(st)] !== false);
    if (toImport.length === 0) {
      onError("No hi ha cap tram seleccionat per a importar.");
      return;
    }

    setImporting(true);
    try {
      const count = await upsertStagesToSupabase(toImport);
      onSuccess(`S'han publicat ${count} registres correctament al Rally LIVE!`);
      discardDetectedStages();
      onRefresh();
    } catch (err: any) {
      onError("Error important els trams: " + (err?.message || "Error desconegut"));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="rounded-2xl bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 p-6 text-white shadow-xl border border-yellow-400/40 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            {activeSession || loading || liveRows.some((r) => r.is_live) ? (
              <span className="flex h-3 w-3 items-center justify-center">
                <span className="h-2.5 w-2.5 animate-ping rounded-full bg-red-500 opacity-75" />
                <span className="relative h-2 w-2 rounded-full bg-red-600" />
              </span>
            ) : (
              <span className="h-2.5 w-2.5 rounded-full bg-gray-500" />
            )}
            <span className="text-xs font-black uppercase tracking-wider text-yellow-400">
              Seguiment Automàtic de Rally LIVE
            </span>
          </div>
          <h2 className="text-2xl font-black italic uppercase mt-1">Activar i Oblidar · PDE-Racing</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Activa el seguiment un sol cop al principi del rally: cada tram nou (TC1, TC2…) i el resultat final es publiquen sols fins que entris a confirmar-los.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeSession ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-3.5 py-1.5 text-xs font-black uppercase text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Seguiment actiu en segon pla
            </span>
          ) : (
            <span className="rounded-full bg-gray-800 px-3.5 py-1.5 text-xs font-bold uppercase text-gray-400">
              Sense seguiment actiu
            </span>
          )}
        </div>
      </div>

      {/* AVÍS SI FALTA EXECUTAR SQL O CONFIGURAR SERVICE ROLE KEY */}
      {trackingTableMissing && (
        <div className="rounded-xl border border-red-500/50 bg-red-950/60 p-4 text-xs text-red-100">
          <b>⚠️ Falta crear la taula a Supabase:</b> executa el fitxer{" "}
          <code>supabase/live-tracking-sessions.sql</code> a Supabase → SQL Editor per activar el seguiment persistent en segon pla.
        </div>
      )}

      {serviceRoleConfigured === false && !trackingTableMissing && (
        <div className="rounded-xl border border-yellow-400/50 bg-yellow-500/10 p-4 text-xs text-yellow-100">
          <b>ℹ️ Falta una variable d&apos;entorn per al mode sense pestanya oberta:</b> afegeix{" "}
          <code>SUPABASE_SERVICE_ROLE_KEY</code> a Vercel (Settings → Environment Variables) i fes Redeploy perquè els temps s&apos;actualitzin sols en segon pla encara que tanquis <code>/admin</code>.
        </div>
      )}

      {/* BÀNER DE SESSIÓ ACTIVA EN SEGON PLA */}
      {activeSession && (
        <div className="rounded-xl border-2 border-emerald-400/60 bg-gradient-to-r from-emerald-950/70 via-gray-900 to-gray-900 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-emerald-500 px-2 py-0.5 text-[10px] font-black uppercase text-gray-950">
                  ACTIU
                </span>
                <h3 className="text-lg font-black uppercase italic text-white">
                  {(Array.isArray(activeSession.rally_events)
                    ? activeSession.rally_events[0]?.name
                    : activeSession.rally_events?.name) ||
                    events.find((e) => e.id === Number(activeSession.event_id))?.label ||
                    `Rally #${activeSession.event_id}`}
                </h3>
              </div>
              <p className="text-xs text-gray-300">
                Font: <b className="text-yellow-300">{activeSession.pde_event_title || "PDE-Racing"}</b> ·{" "}
                <b>{(activeSession.driver_ids || []).length}</b>{" "}
                {(activeSession.driver_ids || []).length === 1 ? "pilot rastrejat" : "pilots rastrejats"}
                {activeSession.last_synced_at
                  ? ` · Última comprovació: ${new Date(activeSession.last_synced_at).toLocaleTimeString("ca-ES", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}`
                  : ""}
              </p>
              {activeSession.last_sync_summary && (
                <p className="text-xs font-bold text-emerald-300">✓ {activeSession.last_sync_summary}</p>
              )}
              {activeSession.last_error && (
                <p className="text-xs font-bold text-red-300">⚠️ {activeSession.last_error}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={trackingBusy}
                onClick={() => void syncActiveTrackingNow()}
                className="rounded-lg bg-gray-800 border border-gray-700 px-3.5 py-2 text-xs font-black uppercase text-white transition hover:bg-gray-700 disabled:opacity-50"
              >
                {trackingBusy ? "Sincronitzant..." : "🔄 Sincronitzar ara"}
              </button>
              <button
                type="button"
                disabled={trackingBusy}
                onClick={() => onOpenConsolidar(Number(activeSession.event_id))}
                className="rounded-lg bg-yellow-400 px-4 py-2 text-xs font-black uppercase text-red-800 shadow transition hover:bg-yellow-300 disabled:opacity-50"
              >
                🏁 Finalitzar i publicar resultats finals
              </button>
              <button
                type="button"
                disabled={trackingBusy}
                onClick={() => void stopAutoTracking()}
                className="rounded-lg bg-red-600/20 border border-red-500/50 px-3 py-2 text-xs font-black uppercase text-red-300 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
              >
                ⏹ Aturar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIGURACIÓ DE RALLY I PILOTS A RASTREJAR */}
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase text-gray-400 mb-1">Rally en curs *</label>
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value === "" ? "" : Number(e.target.value))}
            className="w-full rounded-lg bg-gray-900 border border-gray-700 px-3 py-2 text-sm text-white font-bold focus:border-yellow-400 focus:outline-none"
          >
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.label}
              </option>
            ))}
          </select>
        </div>

        {/* Selector múltiple de pilots amb detecció automàtica VelociCAT */}
        <div className="rounded-xl border border-gray-800 bg-gray-900/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="block text-xs font-black uppercase text-gray-300">
                Pilots a rastrejar *{" "}
                <span className="text-yellow-400">({selectedDriverIds.length} seleccionats)</span>
              </label>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Marca els pilots que competeixen o detecta&apos;ls automàticament des de PDE-Racing.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {inputMode === "pde" && (
                <button
                  type="button"
                  disabled={detectingVelocicat}
                  onClick={() => void detectVelocicatDrivers()}
                  className="rounded-lg bg-yellow-400/15 border border-yellow-400/60 px-3 py-1.5 text-[11px] font-black uppercase text-yellow-300 transition hover:bg-yellow-400 hover:text-gray-950 disabled:opacity-50"
                >
                  {detectingVelocicat ? "Detectant..." : "✨ Detectar pilots de VelociCAT"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedDriverIds(drivers.map((d) => d.id))}
                className="rounded-lg bg-gray-800 px-2.5 py-1.5 text-[11px] font-bold uppercase text-gray-300 hover:bg-gray-700 hover:text-white transition"
              >
                Tots
              </button>
              <button
                type="button"
                onClick={() => setSelectedDriverIds([])}
                className="rounded-lg bg-gray-800 px-2.5 py-1.5 text-[11px] font-bold uppercase text-gray-400 hover:bg-gray-700 hover:text-white transition"
              >
                Cap
              </button>
            </div>
          </div>

          {drivers.length === 0 ? (
            <p className="text-xs text-gray-400">Encara no hi ha pilots donats d&apos;alta a la pestanya Pilots.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
              {drivers.map((d) => {
                const checked = selectedDriverIds.includes(d.id);
                const wasDetected = autoDetectedDriverIds.includes(d.id);
                return (
                  <label
                    key={d.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-bold cursor-pointer select-none transition ${
                      checked
                        ? "border-yellow-400/70 bg-yellow-400/10 text-white"
                        : "border-gray-800 bg-gray-950/70 text-gray-400 hover:border-gray-700 hover:text-gray-200"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDriverSelection(d.id)}
                        className="h-3.5 w-3.5 rounded accent-yellow-400 cursor-pointer shrink-0"
                      />
                      <span className="min-w-0 truncate">
                        <span>{d.label}</span>
                        {d.timingName && d.timingName.toLowerCase() !== d.label.trim().toLowerCase() && (
                          <span className="ml-1.5 text-[10px] font-semibold text-yellow-300/80">
                            (🔍 {d.timingName})
                          </span>
                        )}
                      </span>
                    </span>
                    {wasDetected && (
                      <span className="shrink-0 rounded bg-emerald-500/20 border border-emerald-400/40 px-1.5 py-0.5 text-[9px] font-black uppercase text-emerald-300">
                        Detectat
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          )}

          {autoDetectedUnmatched.length > 0 && (
            <p className="rounded-lg border border-yellow-400/30 bg-yellow-400/10 px-3 py-2 text-[11px] text-yellow-200">
              ℹ️ També s&apos;han trobat inscrits com a VelociCAT a PDE-Racing:{" "}
              <b>{autoDetectedUnmatched.map((e) => e.pilotName).join(", ")}</b> (afegeix-los a la pestanya Pilots si vols rastrejar-los).
            </p>
          )}
        </div>
      </div>

      {/* SECTOR D'ENTRADA DE FONT: PDE-RACING, URL O TEXT */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setInputMode("pde")}
            className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase transition ${inputMode === "pde"
              ? "bg-yellow-400 text-gray-950 shadow"
              : "bg-gray-800 text-gray-400 hover:text-white"
              }`}
          >
            🏁 PDE-Racing (Directe)
          </button>
          <button
            type="button"
            onClick={() => setInputMode("url")}
            className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase transition ${inputMode === "url"
              ? "bg-yellow-400 text-gray-950 shadow"
              : "bg-gray-800 text-gray-400 hover:text-white"
              }`}
          >
            🌐 Altra URL Oficial
          </button>
          <button
            type="button"
            onClick={() => setInputMode("text")}
            className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase transition ${inputMode === "text"
              ? "bg-yellow-400 text-gray-950 shadow"
              : "bg-gray-800 text-gray-400 hover:text-white"
              }`}
          >
            📋 Enganxar taula/text (Pla B)
          </button>
        </div>

        {inputMode === "pde" ? (
          <div className="rounded-xl border border-gray-800 bg-gray-900/90 p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold uppercase text-gray-400">
                    Prova publicada a PDE-Racing
                  </label>
                  <button
                    type="button"
                    disabled={pdeLoadingCatalog}
                    onClick={() => void loadPdeCatalog()}
                    className="text-[11px] font-black uppercase text-yellow-400 hover:underline disabled:opacity-50"
                  >
                    {pdeLoadingCatalog ? "Carregant..." : "↻ Actualitzar llista"}
                  </button>
                </div>
                <select
                  value={pdeEventId}
                  onChange={(e) => {
                    const nextId = e.target.value === "" ? "" : Number(e.target.value);
                    setPdeEventId(nextId);
                    setPdeCategoryMode("auto");
                    setAutoDetectedDriverIds([]);
                    setAutoDetectedUnmatched([]);
                    if (nextId !== "") void loadPdeEventMeta(nextId);
                  }}
                  className="w-full rounded-lg bg-gray-950 border border-gray-700 px-3 py-2 text-xs font-bold text-white focus:border-yellow-400 focus:outline-none"
                >
                  <option value="">
                    {pdeLoadingCatalog
                      ? "Carregant proves de pde-racing.com..."
                      : "Detecció automàtica segons el rally seleccionat"}
                  </option>
                  {pdeCatalog.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.isFeatured ? "🔴 [EN CURS / DESTACADA] " : ""}
                      {ev.date ? `${ev.date} · ` : ""}
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-gray-400 mb-1">
                  Categoria / Trofeu a extreure (prioritària)
                </label>
                <select
                  value={pdeCategoryMode}
                  onChange={(e) => setPdeCategoryMode(e.target.value)}
                  className="w-full rounded-lg bg-gray-950 border border-gray-700 px-3 py-2 text-xs font-bold text-white focus:border-yellow-400 focus:outline-none"
                >
                  <option value="auto">✨ Detecció automàtica del pilot (Promoció / Junior / Classe)</option>
                  <option value="class">Classe oficial (Cls)</option>
                  <option value="group">Grup oficial (Grp)</option>
                  {pdeTrophies.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      🏆 {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-[11px] text-gray-400">
              Connecta directament als endpoints interns de <code>pde-racing.com</code> (<code>p1.php</code>, <code>general.php</code> i <code>resultats.php</code>) per obtenir tots els trams cronometrats i la classificació final de categoria sense dependre del carregador JavaScript de <code>home.php</code>.
            </p>
          </div>
        ) : inputMode === "url" ? (
          <div className="space-y-1">
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="https://www.pde-racing.com/home.php# · Fotomotor · TiemposOnline..."
                value={timingUrl}
                onChange={(e) => setTimingUrl(e.target.value)}
                className="flex-1 rounded-lg bg-gray-900 border border-gray-700 px-4 py-2.5 text-sm text-white focus:border-yellow-400 focus:outline-none"
              />
              {timingUrl && (
                <>
                  <a
                    href={timingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-gray-800 px-3 py-2.5 text-xs font-bold text-gray-300 hover:text-white hover:bg-gray-700 transition"
                    title="Obrir enllaç en una pestanya nova"
                  >
                    ↗ Obrir
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setTimingUrl("");
                      if (selectedEventId !== "") {
                        try {
                          localStorage.removeItem("velocicat_live_url_" + selectedEventId);
                        } catch {
                          // Ignore
                        }
                      }
                    }}
                    className="rounded-lg bg-gray-800 px-3 py-2.5 text-xs font-bold text-gray-300 hover:bg-red-600 hover:text-white transition"
                    title="Netejar URL"
                  >
                    ✕
                  </button>
                </>
              )}
            </div>
            <p className="text-[11px] text-gray-400">
              També admet <code>https://www.pde-racing.com/home.php#</code> o enllaços directes de Fotomotor / TiemposOnline.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            <textarea
              rows={4}
              placeholder="Copia la taula o text de la web del rally i enganxa-la aquí directament..."
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="w-full rounded-lg bg-gray-900 border border-gray-700 p-3 text-xs text-white focus:border-yellow-400 focus:outline-none font-mono"
            />
            <p className="text-[11px] text-gray-400">
              Útil si la web oficial utilitza proteccions o bloqueja l'accés directe des del servidor.
            </p>
          </div>
        )}
      </div>

      {/* BOTÓ D'ACCIÓ PRINCIPAL: ACTIVAR SEGUIMENT AUTOMÀTIC + PREVISUALITZACIÓ MANUAL */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex flex-wrap items-center gap-2.5">
          {(inputMode === "pde" || (inputMode === "url" && /pde-racing\.com/i.test(timingUrl))) && (
            <button
              type="button"
              disabled={trackingBusy || loading}
              onClick={() => void activateAutoTracking()}
              className="rounded-lg bg-yellow-400 px-6 py-2.5 font-black uppercase text-red-800 hover:bg-yellow-300 transition shadow-lg hover:-translate-y-0.5 disabled:opacity-50 flex items-center gap-2"
            >
              {trackingBusy ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-800 border-t-transparent" />
                  <span>Activant i sincronitzant...</span>
                </>
              ) : (
                <>
                  <span>🚀</span>
                  <span>
                    {activeSession && Number(activeSession.event_id) === Number(selectedEventId)
                      ? "Actualitzar configuració de seguiment"
                      : "Activar seguiment automàtic"}
                  </span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            disabled={loading || trackingBusy}
            onClick={() => extractTimes(false)}
            className={`rounded-lg px-5 py-2.5 font-black uppercase transition disabled:opacity-50 flex items-center gap-2 ${
              inputMode === "pde" || (inputMode === "url" && /pde-racing\.com/i.test(timingUrl))
                ? "border border-gray-700 bg-gray-800 text-xs text-gray-200 hover:bg-gray-700"
                : "bg-yellow-400 text-sm text-gray-950 hover:bg-yellow-500 shadow-lg"
            }`}
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                <span>Analitzant temps...</span>
              </>
            ) : (
              <>
                <span>🔍</span>
                <span>
                  {inputMode === "pde" || (inputMode === "url" && /pde-racing\.com/i.test(timingUrl))
                    ? "Només previsualitzar"
                    : "Analitzar i extreure temps ara"}
                </span>
              </>
            )}
          </button>

          {loading && (
            <button
              type="button"
              onClick={cancelExtraction}
              className="rounded-lg border border-red-500/60 bg-red-600 px-4 py-2.5 text-xs font-black uppercase text-white shadow transition hover:bg-red-700"
            >
              ✕ Cancel·lar anàlisi
            </button>
          )}
        </div>

        {extractSource && (
          <span className="text-xs font-medium text-gray-400">
            Motor utilitzat: <b className="text-yellow-400">{extractSource}</b>
          </span>
        )}
      </div>

      {/* RESULTATS DETECTATS I TAULA D'IMPORTACIÓ */}
      {detectedStages.length > 0 && (
        <div className="rounded-xl bg-gray-900 p-5 border border-gray-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-800 pb-3">
            <div>
              <h3 className="text-lg font-black uppercase text-white">
                Trams i resultats detectats ({detectedStages.length})
              </h3>
              {pdeDetectedInfo ? (
                <p className="text-xs text-gray-300 mt-0.5">
                  <b className="text-yellow-400">{pdeDetectedInfo.eventTitle}</b>
                  {pdeDetectedInfo.dateText ? ` · ${pdeDetectedInfo.dateText}` : ""}
                </p>
              ) : (
                <p className="text-xs text-gray-400">
                  Selecciona els trams i el resultat final que vols publicar al Rally LIVE
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={importing}
                onClick={discardDetectedStages}
                className="rounded-lg border border-gray-700 bg-gray-800 px-4 py-2 text-xs font-black uppercase text-gray-300 transition hover:bg-red-600 hover:border-red-600 hover:text-white disabled:opacity-50"
              >
                ✕ Cancel·lar
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={importStages}
                className="rounded-lg bg-green-500 px-5 py-2 text-xs font-black uppercase text-gray-950 hover:bg-green-400 transition shadow disabled:opacity-50"
              >
                {importing ? "Publicant..." : `📥 Publicar al Rally LIVE (${Object.values(selectedStages).filter(Boolean).length})`}
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {detectedStages.map((st, idx) => {
              const selKey = getStageSelectionKey(st);
              const alreadyExists = liveRows.some((r) => matchesLiveStage(r, st));
              const isFinal = st.entry_type === "final" || /final|provisional/i.test(String(st.stage || ""));
              const isPodium =
                (!st.status || st.status === "finished") &&
                (st.category_position === 1 || st.category_position === 2 || st.category_position === 3);

              return (
                <div
                  key={selKey + idx}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-lg p-3 border transition ${
                    isFinal
                      ? "bg-gradient-to-r from-red-950/90 via-gray-950 to-gray-950 border-yellow-400/70"
                      : "bg-gray-950 border-gray-800/80 hover:border-gray-700"
                  }`}
                >
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={selectedStages[selKey] !== false}
                      onChange={(e) =>
                        setSelectedStages({ ...selectedStages, [selKey]: e.target.checked })
                      }
                      className="h-4 w-4 rounded accent-yellow-400 cursor-pointer"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {st.driverName && (
                          <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-black text-white">
                            {st.driverName}
                          </span>
                        )}
                        <b className={`text-sm ${isFinal ? "text-yellow-300 uppercase" : "text-yellow-400"}`}>
                          {isFinal ? `🏁 ${st.stage}` : st.stage}
                        </b>
                        {isPodium && <LaurelBadge position={st.category_position} size="xs" />}
                        {!isPodium && st.category_position != null && (
                          <span className="rounded bg-gray-800 px-2 py-0.5 text-xs font-black text-gray-200">
                            P{st.category_position}
                          </span>
                        )}
                        {isFinal && st.status && st.status !== "finished" && (
                          <span className="rounded bg-red-600 px-2 py-0.5 text-xs font-black uppercase text-white">
                            {String(st.status).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-300 mt-0.5">
                        {st.time && (
                          <span className={isFinal ? "text-gray-400" : "text-white"}>
                            ⏱️ <b>{st.time}</b>
                          </span>
                        )}
                        {st.gap && <span className="text-gray-400">Dif: <b>{st.gap}</b></span>}
                        {st.category_name && (
                          <span className="text-gray-400">· {st.category_name}</span>
                        )}
                      </div>
                    </div>
                  </label>

                  <div className="flex items-center gap-2">
                    {alreadyExists ? (
                      <span className="rounded bg-gray-800 px-2 py-0.5 text-[10px] font-bold uppercase text-gray-300">
                        Ja al Live (s&apos;actualitzarà)
                      </span>
                    ) : (
                      <span className="rounded bg-green-900/60 border border-green-700 px-2 py-0.5 text-[10px] font-bold uppercase text-green-300">
                        {isFinal ? "Resultat final" : "Nou tram"}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// VISTA AGRUPADA PER TRAMS (TC1, TC2... I POSICIÓ FINAL) DINS /ADMIN -> RALLY LIVE
// =========================================================================

function AdminLiveGroupedList({
  rows,
  relations,
  cleaningLive,
  onCleanArchivedEvent,
  onEdit,
  onDelete,
}: {
  rows: Row[];
  relations: Relations;
  cleaningLive: boolean;
  onCleanArchivedEvent: (eventId: number) => void;
  onEdit: (row: Row) => void;
  onDelete: (id: number) => void;
}) {
  const isFinalLabel = (stage?: string | null) =>
    /classificaci[oó]\s*(?:final|provisional)|posici[oó]\s*final|^final\b|^resultats?\s*finals?/i.test(
      String(stage || "").trim()
    );

  const stageOrderOf = (stage?: string | null) => {
    const s = String(stage || "").trim();
    const m = s.match(/(?:TC|SS|TRAM|TRAMO|PE|MANGA|PUJADA|SUBIDA)\s*[-:]?\s*(\d+)/i);
    if (m) return Number.parseInt(m[1], 10);
    const leading = s.match(/^(\d+)\b/);
    if (leading) return Number.parseInt(leading[1], 10);
    return -1;
  };

  const parseCatAndNote = (message?: string | null) => {
    const raw = String(message || "").trim();
    if (!raw) return { categoryName: null as string | null, cleanNote: null as string | null };
    const catMatch = raw.match(/(?:^|\s*[·|]\s*)categoria\s*:\s*([^·|]+?)(?=\s*(?:[·|]|$))/i);
    const categoryName = catMatch?.[1]?.trim() || null;
    let rest = raw;
    if (catMatch) {
      rest = rest.replace(catMatch[0], " ").replace(/^\s*[·|]+\s*|\s*[·|]+\s*$/g, "").trim();
    }
    return { categoryName, cleanNote: rest || null };
  };

  const detectRet = (row: Row): "dsq" | "dns" | "dnf" | null => {
    const hay = `${row.stage || ""} ${row.message || ""}`;
    if (/\bdsq\b|desqualif|excl[oò]s/i.test(hay)) return "dsq";
    if (/\bdns\b|no pren la sortida/i.test(hay)) return "dns";
    if (/\bdnf\b|aband[oó]|retirat|avaria|sortida de carretera/i.test(hay)) return "dnf";
    return null;
  };

  // Agrupem primer per Rally (per si n'hi ha més d'un a Arxivats/Tots)
  const eventsMap = new Map<string, { eventId: number | null; eventLabel: string; rows: Row[] }>();
  for (const row of rows) {
    const evId = row.event_id ? Number(row.event_id) : null;
    const key = String(evId ?? "none");
    const evObj = evId ? relations.events.find((e) => e.id === evId) : undefined;
    const existing = eventsMap.get(key);
    if (existing) {
      existing.rows.push(row);
    } else {
      eventsMap.set(key, {
        eventId: evId,
        eventLabel: evObj?.label || (evId ? `Rally #${evId}` : "Sense rally assignat"),
        rows: [row],
      });
    }
  }

  const eventGroups = Array.from(eventsMap.values());

  return (
    <div className="space-y-6">
      {eventGroups.map((evGroup) => {
        const stageMap = new Map<
          string,
          {
            key: string;
            title: string;
            order: number;
            isFinal: boolean;
            isProvisional: boolean;
            hasLive: boolean;
            rows: Row[];
          }
        >();

        for (const r of evGroup.rows) {
          const rawStage = String(r.stage || "Tram").trim();
          const isFinal = isFinalLabel(rawStage);
          const isProvisional = isFinal && /provisional/i.test(rawStage);
          const gKey = isFinal ? "__FINAL__" : rawStage.toUpperCase();
          let grp = stageMap.get(gKey);
          if (!grp) {
            grp = {
              key: gKey,
              title: isFinal
                ? isProvisional
                  ? "Classificació Provisional"
                  : "Posició final"
                : rawStage,
              order: isFinal ? 1_000_000 : stageOrderOf(rawStage),
              isFinal,
              isProvisional,
              hasLive: Boolean(r.is_live),
              rows: [],
            };
            stageMap.set(gKey, grp);
          } else {
            if (r.is_live) grp.hasLive = true;
            if (isFinal && !isProvisional && grp.isProvisional) {
              grp.isProvisional = false;
              grp.title = "Posició final";
            }
          }
          grp.rows.push(r);
        }

        const sortedStages = Array.from(stageMap.values()).sort((a, b) => {
          if (a.isFinal && !b.isFinal) return -1;
          if (!a.isFinal && b.isFinal) return 1;
          if (a.order !== b.order) return b.order - a.order;
          return b.title.localeCompare(a.title, "ca", { numeric: true, sensitivity: "base" });
        });

        for (const st of sortedStages) {
          st.rows.sort((a, b) => {
            const aRet = detectRet(a);
            const bRet = detectRet(b);
            if (aRet && !bRet) return 1;
            if (!aRet && bRet) return -1;
            const aPos = a.category_position ?? a.position ?? 9999;
            const bPos = b.category_position ?? b.position ?? 9999;
            if (aPos !== bPos) return aPos - bPos;
            const aDr = relations.drivers.find((d) => d.id === Number(a.driver_id))?.label || "";
            const bDr = relations.drivers.find((d) => d.id === Number(b.driver_id))?.label || "";
            return aDr.localeCompare(bDr, "ca", { sensitivity: "base" });
          });
        }

        const archivedCountInEvent = evGroup.rows.filter((r) => !r.is_live).length;

        return (
          <div key={evGroup.eventLabel} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gray-100 px-4 py-2.5 border border-gray-200">
              <h3 className="text-sm font-black uppercase italic text-gray-900">
                🏁 {evGroup.eventLabel}
              </h3>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[11px] font-bold uppercase text-gray-500">
                  {sortedStages.length} {sortedStages.length === 1 ? "bloc" : "blocs"} · {evGroup.rows.length} registres
                </span>
                {evGroup.eventId && archivedCountInEvent > 0 && (
                  <button
                    type="button"
                    disabled={cleaningLive}
                    onClick={() => onCleanArchivedEvent(evGroup.eventId!)}
                    className="rounded-lg bg-red-100 px-2.5 py-1 text-[11px] font-black uppercase text-red-700 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
                  >
                    🗑️ Netejar arxivats ({archivedCountInEvent})
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {sortedStages.map((stageGrp) => (
                <div
                  key={stageGrp.key}
                  className={`overflow-hidden rounded-xl border shadow-xs ${
                    stageGrp.isFinal
                      ? "border-yellow-400 bg-yellow-50/30"
                      : "border-gray-200 bg-white"
                  }`}
                >
                  {/* Títol del tram (TC1, TC2... o Posició final) */}
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b ${
                      stageGrp.isFinal
                        ? "bg-gray-950 text-yellow-400 border-yellow-400/50"
                        : "bg-gray-50 text-gray-900 border-gray-200"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-black uppercase ${
                          stageGrp.hasLive
                            ? "bg-red-600 text-white"
                            : stageGrp.isFinal
                              ? "bg-white/15 text-gray-200"
                              : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {stageGrp.hasLive ? "LIVE" : "Arxivat"}
                      </span>
                      <b className="text-sm uppercase tracking-wide">
                        {stageGrp.isFinal ? `🏁 ${stageGrp.title}` : stageGrp.title}
                      </b>
                    </div>
                    <span
                      className={`text-[11px] font-bold ${
                        stageGrp.isFinal ? "text-gray-300" : "text-gray-500"
                      }`}
                    >
                      {stageGrp.rows.length} {stageGrp.rows.length === 1 ? "pilot" : "pilots"}
                    </span>
                  </div>

                  {/* Llistat de pilots d'aquest tram */}
                  <div className="divide-y divide-gray-100">
                    {stageGrp.rows.map((r) => {
                      const dr = relations.drivers.find((d) => d.id === Number(r.driver_id));
                      const pos = r.category_position ?? r.position;
                      const ret = detectRet(r);
                      const isPodium = !ret && (pos === 1 || pos === 2 || pos === 3);
                      const { categoryName, cleanNote } = parseCatAndNote(r.message);

                      return (
                        <div
                          key={r.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 hover:bg-gray-50/70 transition"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {isPodium ? (
                              <LaurelBadge position={pos} size="xs" />
                            ) : ret ? (
                              <span className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-black uppercase text-white">
                                {ret.toUpperCase()}
                              </span>
                            ) : pos != null ? (
                              <span className="rounded bg-gray-900 px-2 py-0.5 text-[11px] font-black text-yellow-400">
                                P{pos}
                              </span>
                            ) : (
                              <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-500">
                                —
                              </span>
                            )}

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <b className="text-sm text-gray-900">{dr?.label || "Pilot"}</b>
                                {categoryName && (
                                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-black uppercase text-gray-700">
                                    {categoryName}
                                  </span>
                                )}
                              </div>
                              {ret && cleanNote && (
                                <p className="text-[11px] font-medium text-red-700 truncate">
                                  {cleanNote}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            {r.time && (
                              <span className="font-mono text-xs font-black bg-gray-900 text-yellow-400 px-2 py-0.5 rounded">
                                ⏱️ {r.time}
                              </span>
                            )}
                            {r.gap && (
                              <span className="font-mono text-xs font-bold text-gray-500">
                                {r.gap}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => onEdit(r)}
                              className="rounded-lg bg-gray-100 px-2.5 py-1 text-[11px] font-black uppercase text-gray-800 hover:bg-gray-200 transition"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(r.id)}
                              className="rounded-lg bg-red-100 px-2.5 py-1 text-[11px] font-black uppercase text-red-700 hover:bg-red-200 transition"
                            >
                              Eliminar
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// =========================================================================
// COMPONENTS AUXILIARS CMS: Summary i Editor
// =========================================================================

function CmsSummary({ tab, row, relations }: { tab: Tab; row: Row; relations: Relations }) {
  if (tab === "profile") {
    const socials = [
      row.instagram_url ? `Instagram: ${row.instagram_url}` : null,
      row.youtube_url ? `YouTube: ${row.youtube_url}` : null,
      row.facebook_url ? `Facebook: ${row.facebook_url}` : null,
      row.tiktok_url ? `TikTok: ${row.tiktok_url}` : null,
    ].filter(Boolean);
    return (
      <div>
        <b className="text-base text-gray-900">Xarxes socials del peu de pàgina (Footer)</b>
        {socials.length > 0 ? (
          <ul className="mt-1.5 space-y-0.5 text-xs text-gray-600">
            {socials.map((item) => (
              <li key={item} className="truncate font-mono">
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-gray-400 mt-1">
            Cap xarxa configurada encara (es mostra l&apos;Instagram oficial per defecte).
          </p>
        )}
      </div>
    );
  }

  if (tab === "drivers") {
    const ownedIds = Array.from(
      new Set([
        ...(row.car_id ? [Number(row.car_id)] : []),
        ...(Array.isArray(row.owned_car_ids) ? row.owned_car_ids.map((id: unknown) => Number(id)) : []),
      ])
    ).filter((id) => Number.isInteger(id));
    const ownedLabels = ownedIds
      .map((id) => relations.cars.find((c) => c.id === id)?.label)
      .filter(Boolean);
    const isPauRiera = String(row.name || "").toLowerCase().includes("pau riera");
    const initials = String(row.name || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");
    return (
      <div className="flex items-center gap-3">
        {row.photo_url ? (
          <img src={row.photo_url} alt={row.name} className="h-12 w-12 rounded-full object-cover border" />
        ) : (
          <div className="h-12 w-12 rounded-full bg-gray-900 flex items-center justify-center font-black text-yellow-400 text-sm">
            {initials || "VC"}
          </div>
        )}
        <div>
          <b className="text-base text-gray-900">{row.name}</b>
          <p className="text-xs text-gray-500">
            {row.role}
            {ownedLabels.length
              ? ` · ★ ${ownedLabels[0]}${ownedLabels.length > 1 ? `, ${ownedLabels.slice(1).join(", ")}` : ""}`
              : ""}
            {row.championship ? ` · ${row.championship}` : ""}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {row.timing_name && (
              <span className="inline-block rounded bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                🔍 Crono: {row.timing_name}
              </span>
            )}
            <span
              className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase ${row.published ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"
                }`}
            >
              {row.published ? "Visible al web" : "Esborrany"}
            </span>
            {isPauRiera && (
              <span className="inline-block rounded bg-red-600 px-2 py-0.5 text-[10px] font-black uppercase text-white">
                🎯 Foto Junior Team
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (tab === "results") {
    const ev = relations.events.find((e) => e.id === Number(row.event_id));
    const dr = relations.drivers.find((d) => d.id === Number(row.driver_id));
    const cp = relations.drivers.find((d) => d.id === Number(row.copilot_id));
    const cr = relations.cars.find((c) => c.id === Number(row.car_id));
    const bestPos =
      row.status === "finished" || !row.status
        ? [row.category_position, row.overall_position]
          .map((p) => Number(p))
          .filter((p) => p >= 1 && p <= 3)
          .sort((a, b) => a - b)[0]
        : undefined;

    return (
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-yellow-400 px-2 py-0.5 text-xs font-black uppercase text-red-700">
            Temporada {row.season}
          </span>
          <span className="text-xs font-bold text-gray-700">{ev ? ev.label : `Rally #${row.event_id || "—"}`}</span>
          {row.category && (
            <span className="rounded bg-gray-900 px-2 py-0.5 text-[10px] font-black uppercase text-yellow-400">
              {row.category}
            </span>
          )}
          <span
            className={`rounded px-1.5 py-0.2 text-[10px] font-bold uppercase ${row.published ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"
              }`}
          >
            {row.published ? "Publicat" : "Ocult"}
          </span>
          {bestPos != null && (
            <span className="inline-flex items-center gap-1 rounded bg-gray-100 px-2 py-0.5 text-[10px] font-black uppercase text-gray-900">
              <LaurelBadge position={bestPos} size="xs" className="!h-4" />
              {bestPos === 1 ? "1r" : bestPos === 2 ? "2n" : "3r"}
            </span>
          )}
        </div>

        <div className="text-sm font-black text-gray-900">
          🏎️ {cr ? cr.label : `Vehicle #${row.car_id || "—"}`}
        </div>

        <p className="text-xs font-medium text-gray-600">
          👤 Pilot: <b>{dr ? dr.label : `#${row.driver_id || "—"}`}</b>
          {cp ? (
            <span>
              {" "}
              · 🧭 Copilot: <b>{cp.label}</b>
            </span>
          ) : null}
        </p>

        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="text-red-600 uppercase">
            {row.status === "dnf"
              ? "DNF"
              : row.status === "dsq"
                ? "DSQ"
                : row.status === "dns"
                  ? "DNS"
                  : row.category_position
                    ? `P${row.category_position}`
                    : row.overall_position
                      ? `P${row.overall_position}`
                      : "Classificat"}
          </span>
          {(row.time || row.gap) && (
            <span className="text-gray-500 font-mono">
              ⏱️ {row.time || "—"} {row.gap ? `· ${row.gap}` : ""}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (tab === "live") {
    const ev = relations.events.find((e) => e.id === Number(row.event_id));
    const dr = relations.drivers.find((d) => d.id === Number(row.driver_id));
    return (
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={`rounded px-2 py-0.5 text-xs font-black uppercase ${row.is_live ? "bg-red-600 text-white animate-pulse" : "bg-gray-200 text-gray-700"
                }`}
            >
              {row.is_live ? "LIVE" : "Arxivat"}
            </span>
            <b className="text-base text-gray-900">{row.stage || "Tram"}</b>
          </div>
          {row.time && (
            <span className="font-mono text-xs font-black bg-gray-900 text-yellow-400 px-2 py-0.5 rounded">
              ⏱️ {row.time}
            </span>
          )}
        </div>

        <p className="text-xs text-gray-600 mt-1 font-medium flex flex-wrap items-center gap-1.5">
          <span>
            {ev?.label || "Rally"} · 👤 <b>{dr?.label || "Pilot"}</b>
          </span>
          {row.category_position != null ? (
            <span className="inline-flex items-center gap-1 font-black text-red-700">
              · <LaurelBadge position={row.category_position} size="xs" className="!h-4" />
              P{row.category_position}
            </span>
          ) : row.position != null ? (
            <span>· P{row.position}</span>
          ) : null}
          {row.gap ? <span>({row.gap})</span> : null}
        </p>
        {row.message && <p className="text-xs text-gray-700 mt-1.5 italic bg-gray-50 p-2 rounded border">{row.message}</p>}
      </div>
    );
  }

  const canonicalSubject = resolveContactSubject(row.subject);
  const subjectBadgeClass: Record<string, string> = {
    "Sol·licitud d'escuderia": "bg-yellow-400 text-red-900",
    "Reserva vehicle": "bg-red-100 text-red-800",
    "Assistència a particular": "bg-indigo-100 text-indigo-800",
    "Junior Team promoció": "bg-emerald-100 text-emerald-800",
    Altres: "bg-gray-200 text-gray-700",
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <b className="text-base text-gray-900">{row.name}</b>
          {row.subject && (
            <span
              className={`rounded px-2 py-0.5 text-[10px] font-black uppercase ${(canonicalSubject && subjectBadgeClass[canonicalSubject]) || "bg-gray-200 text-gray-700"
                }`}
            >
              {row.subject}
            </span>
          )}
        </div>
        <span
          className={`rounded px-2 py-0.5 text-xs font-black uppercase ${row.status === "new" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-600"
            }`}
        >
          {row.status === "new" ? "Nou" : "Llegit"}
        </span>
      </div>
      <p className="text-xs text-gray-500 mt-0.5">
        Rebut el {new Date(row.created_at).toLocaleString("ca-ES", { dateStyle: "short", timeStyle: "short" })}
      </p>
      <p className="text-xs text-gray-600 mt-0.5 font-mono">
        ✉️ {row.email || "Sense correu"} {row.phone ? `· 📞 ${row.phone}` : ""}
      </p>
      {(row.postal_code || row.city || row.province) && (
        <p className="text-xs text-gray-500 mt-0.5">
          📍 {[row.postal_code, row.city, row.province].filter(Boolean).join(", ")}
        </p>
      )}
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-black uppercase">
        {row.privacy_accepted && (
          <span className="rounded bg-green-100 px-2 py-0.5 text-green-800">
            ✓ Privacitat RGPD
            {(row.consent_at || row.consent_timestamp)
              ? ` (${new Date(row.consent_at || row.consent_timestamp).toLocaleDateString("ca-ES")})`
              : ""}
          </span>
        )}
        {row.marketing_opt_in !== undefined && (
          <span
            className={`rounded px-2 py-0.5 ${row.marketing_opt_in ? "bg-yellow-100 text-yellow-900" : "bg-gray-100 text-gray-500"
              }`}
          >
            {row.marketing_opt_in ? "📧 Comercial autoritzat" : "Sense comercials"}
          </span>
        )}
        {(row.brevo_synced || row.brevo_synced_at) ? (
          <span className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-800">
            ✓ Brevo sincronitzat
          </span>
        ) : row.brevo_sync_error ? (
          <span
            className="rounded bg-red-100 px-2 py-0.5 text-red-800"
            title={String(row.brevo_sync_error)}
          >
            ⚠️ Error Brevo
          </span>
        ) : (
          <span className="rounded bg-gray-100 px-2 py-0.5 text-gray-500">
            ⏳ Brevo pendent
          </span>
        )}
        {row.consent_source && (
          <span className="rounded bg-gray-100 px-2 py-0.5 text-gray-600">
            Origen: {row.consent_source}
          </span>
        )}
      </div>
      <p className="mt-2 text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 p-3 rounded-lg border">{row.message}</p>
    </div>
  );
}

function CmsEditor({
  tab,
  row,
  relations,
  onSave,
  onCancel,
}: {
  tab: Tab;
  row: Row | null;
  relations: Relations;
  onSave: (r: Row) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<Row>(row || {});
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState("");

  if (tab === "contacts") return null;

  const fields: Record<Exclude<Tab, "contacts" | "vehicles" | "events" | "bookings">, Array<[string, string, string]>> = {
    profile: [
      ["instagram_url", "Instagram (enllaç principal del peu de pàgina)", "input"],
      ["youtube_url", "YouTube", "input"],
      ["facebook_url", "Facebook", "input"],
      ["tiktok_url", "TikTok", "input"],
    ],
    drivers: [
      ["name", "Nom del pilot / membre", "input"],
      ["timing_name", "Nom al cronometratge / Rally LIVE (opcional)", "input"],
      ["slug", "Adreça web curta (slug)", "input"],
      ["role", "Funció (Pilot, Copilot, Responsable Junior Team...)", "input"],
      ["owned_car_ids", "Vehicles en propietat (el ★ principal surt a la foto de la carta)", "multi-cars"],
      ["championship", "Campionat en què competeix", "input"],
      ["season", "Temporada", "number"],
      ["photo_url", "Fotografia", "image"],
      ["social_url", "Enllaç al perfil social", "input"],
      ["bio", "Biografia", "area"],
    ],
    results: [
      ["season", "Temporada (Any)", "number"],
      ["event_id", "Rally / Cursa", "relation-event"],
      ["car_id", "Vehicle de competició", "relation-car"],
      ["driver_id", "Pilot", "relation-driver"],
      ["copilot_id", "Copilot (si aplica)", "relation-copilot"],
      ["category", "Categoria de participació", "input"],
      ["category_position", "Posició dins la categoria (prioritària)", "number"],
      ["overall_position", "Posició general (opcional)", "number"],
      ["status", "Estat del resultat", "status"],
      ["time", "Temps total", "input"],
      ["gap", "Diferència respecte al líder de categoria", "input"],
      ["summary", "Resum o comentari del resultat", "area"],
    ],
    live: [
      ["event_id", "Rally", "relation-event"],
      ["driver_id", "Pilot", "relation-driver"],
      ["stage", "Tram (o Classificació Final)", "input"],
      ["category_position", "Posició dins la categoria (prioritària)", "number"],
      ["position", "Posició general (opcional)", "number"],
      ["time", "Temps", "input"],
      ["gap", "Diferència respecte al líder de categoria", "input"],
      ["message", "Missatge o comentari", "area"],
    ],
  };

  const numeric = new Set(["season", "overall_position", "category_position", "position"]);
  const selectedEvent =
    tab === "results" ? relations.events.find((e) => e.id === Number(form.event_id)) : undefined;

  const required = (name: string) =>
    requiredFields[tab]?.includes(name) ||
    (tab === "results" && name === "driver_id");

  const relationOptions: Record<string, Option[]> = {
    event_id: relations.events,
    driver_id: relations.drivers,
    copilot_id: relations.drivers,
    car_id: relations.cars,
  };

  const currentTabFields = fields[tab as keyof typeof fields] || [];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const payload = { ...form };
        numeric.forEach((k) => {
          if (k in payload) {
            const val = payload[k];
            if (val === "" || val === null || val === undefined) {
              payload[k] = null;
            } else {
              const n = Number(val);
              payload[k] = Number.isFinite(n) ? n : null;
            }
          }
        });
        ["event_id", "driver_id", "copilot_id", "car_id"].forEach((k) => {
          if (k in payload) {
            const val = payload[k];
            if (val === "" || val === null || val === undefined) {
              payload[k] = null;
            } else {
              const n = Number(val);
              payload[k] = Number.isInteger(n) && n > 0 ? n : null;
            }
          }
        });
        if (["drivers", "results"].includes(tab)) {
          payload.published = form.published !== false;
        }
        if (tab === "live") {
          payload.is_live = form.is_live !== false;
        }
        onSave(payload);
      }}
      className="rounded-2xl bg-white p-6 shadow-sm border"
    >
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h2 className="text-xl font-black uppercase text-gray-900">{row?.id ? "Editar Element" : "Nou Element"}</h2>
          <p className="text-xs text-gray-500 mt-0.5">Els camps amb * són obligatoris</p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-3 py-1.5 text-xs font-black uppercase text-gray-500 hover:bg-gray-100 transition"
        >
          Tancar
        </button>
      </div>

      <div className="mt-4 space-y-4">
        {currentTabFields.map(([name, label, type]) => {
          if (tab === "results" && name === "copilot_id" && selectedEvent?.eventType === "pujada_costa") {
            return null;
          }

          return (
            <div key={name}>
              <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                {label}
                {required(name) ? <span className="text-red-600"> *</span> : <span className="text-gray-400 font-normal"> (opcional)</span>}
              </label>

              {type === "area" ? (
                <textarea
                  required={required(name)}
                  value={form[name] ?? ""}
                  onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                  rows={4}
                  className="w-full rounded-lg border px-3 py-2 text-sm focus:border-red-600 focus:outline-none"
                />
              ) : type === "image" ? (
                <div className="space-y-2">
                  <input
                    type="url"
                    required={requiredFields[tab]?.includes(name)}
                    placeholder="https://..."
                    value={form[name] ?? ""}
                    onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                    className="w-full rounded-lg border px-3 py-2 text-sm focus:border-red-600 focus:outline-none"
                  />
                  {form[name] && (
                    <img
                      src={String(form[name])}
                      alt="Previsualització"
                      className="max-h-36 max-w-full rounded-lg border object-contain bg-gray-50 p-1"
                    />
                  )}
                  <label
                    className={`inline-flex cursor-pointer items-center justify-center rounded-lg border bg-gray-50 px-3 py-1.5 text-xs font-bold text-gray-800 shadow-sm hover:bg-gray-100 transition ${uploadingField === name ? "pointer-events-none opacity-60" : ""
                      }`}
                  >
                    <span>{uploadingField === name ? "Pujant la imatge…" : "Pujar imatge des del disc"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={uploadingField === name}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        if (file.size > 8 * 1024 * 1024) {
                          setUploadError("La imatge ha de pesar menys de 8 MB.");
                          return;
                        }
                        setUploadingField(name);
                        setUploadError("");
                        try {
                          const {
                            data: { session: s },
                          } = await supabase.auth.getSession();
                          if (!s?.access_token) throw new Error("Cal iniciar sessió de nou.");
                          const body = new FormData();
                          body.append("image", file);
                          const response = await fetch("/api/upload-image", {
                            method: "POST",
                            headers: { Authorization: "Bearer " + s.access_token },
                            body,
                          });
                          const result = await response.json();
                          if (!response.ok || !result.url) {
                            throw new Error(result.error || "No s'ha pogut pujar la imatge.");
                          }
                          setForm((current) => ({ ...current, [name]: result.url }));
                        } catch (err) {
                          setUploadError(err instanceof Error ? err.message : "Error pujant la imatge.");
                        } finally {
                          setUploadingField(null);
                        }
                      }}
                      className="sr-only"
                    />
                  </label>
                  {uploadError && <span className="block text-xs font-bold text-red-600">{uploadError}</span>}
                  {tab === "drivers" &&
                    name === "photo_url" &&
                    String(form.name || "").toLowerCase().includes("pau riera") && (
                      <p className="text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                        🎯 Aquesta fotografia apareixerà automàticament a la targeta d&apos;en Pau Riera a /junior-racing-team.
                      </p>
                    )}
                </div>
              ) : type === "multi-cars" ? (
                <div className="space-y-2 rounded-lg border bg-gray-50 p-3">
                  {relations.cars.length === 0 ? (
                    <p className="text-xs text-gray-500">Encara no hi ha vehicles registrats.</p>
                  ) : (
                    relations.cars.map((carOpt) => {
                      const currentIds: number[] = Array.isArray(form.owned_car_ids)
                        ? form.owned_car_ids.map((id: unknown) => Number(id)).filter((id: number) => Number.isInteger(id))
                        : form.car_id
                          ? [Number(form.car_id)]
                          : [];
                      const isChecked = currentIds.includes(carOpt.id);
                      const isPrimary = isChecked && currentIds[0] === carOpt.id;
                      return (
                        <div
                          key={carOpt.id}
                          className={`flex items-center justify-between gap-2 rounded-md bg-white px-3 py-2 text-xs font-bold text-gray-800 border transition ${
                            isPrimary
                              ? "border-yellow-400 ring-1 ring-yellow-300"
                              : "border-gray-200 hover:border-yellow-400"
                          }`}
                        >
                          <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                const nextIds = e.target.checked
                                  ? Array.from(new Set([...currentIds, carOpt.id]))
                                  : currentIds.filter((id) => id !== carOpt.id);
                                setForm({
                                  ...form,
                                  owned_car_ids: nextIds,
                                  car_id: nextIds[0] ?? null,
                                });
                              }}
                            />
                            <span>{carOpt.label}</span>
                          </label>
                          {isPrimary ? (
                            <span className="shrink-0 rounded bg-yellow-400 px-2 py-0.5 text-[10px] font-black uppercase text-red-800">
                              ★ Principal
                            </span>
                          ) : isChecked ? (
                            <button
                              type="button"
                              onClick={() => {
                                const reordered = [
                                  carOpt.id,
                                  ...currentIds.filter((id) => id !== carOpt.id),
                                ];
                                setForm({
                                  ...form,
                                  owned_car_ids: reordered,
                                  car_id: carOpt.id,
                                });
                              }}
                              className="shrink-0 rounded border border-gray-300 bg-gray-100 px-2 py-0.5 text-[10px] font-black uppercase text-gray-700 transition hover:border-yellow-400 hover:bg-yellow-50 hover:text-gray-950"
                            >
                              Fer principal
                            </button>
                          ) : null}
                        </div>
                      );
                    })
                  )}
                </div>
              ) : type.startsWith("relation-") ? (
                <select
                  required={required(name)}
                  value={form[name] ?? ""}
                  onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                  className="w-full rounded-lg border px-3 py-2 text-sm focus:border-red-600 focus:outline-none"
                >
                  <option value="">Selecciona...</option>
                  {(relationOptions[name] || []).map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : type === "status" ? (
                <select
                  value={form[name] ?? "finished"}
                  onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                  className="w-full rounded-lg border px-3 py-2 text-sm focus:border-red-600 focus:outline-none"
                >
                  <option value="finished">Finalitzat</option>
                  <option value="dnf">DNF — No ha acabat</option>
                  <option value="dsq">DSQ — Desqualificat</option>
                  <option value="dns">DNS — No ha sortit</option>
                </select>
              ) : (
                <>
                  <input
                    required={required(name)}
                    type={type === "number" ? "number" : "text"}
                    placeholder={
                      tab === "drivers" && name === "timing_name"
                        ? "Ex: Francisco Garcia (si a la targeta surt com Nino Garcia)"
                        : undefined
                    }
                    value={form[name] ?? ""}
                    onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                    className="w-full rounded-lg border px-3 py-2 text-sm focus:border-red-600 focus:outline-none"
                  />
                  {tab === "drivers" && name === "timing_name" && (
                    <p className="mt-1 text-[11px] text-gray-500">
                      Omple-ho només si a les taules de temps (PDE-Racing, etc.) el pilot apareix amb un altre nom oficial. A la web pública (/pilots) es continuarà mostrant el nom principal.
                    </p>
                  )}
                </>
              )}
            </div>
          );
        })}

        {tab !== "profile" && tab !== "live" && (
          <label className="mt-4 flex items-center gap-2 text-xs font-bold text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.published !== false}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
            />
            Publicat al web públic
          </label>
        )}

        {tab === "live" && (
          <label className="mt-4 flex items-center gap-2 text-xs font-bold text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_live !== false}
              onChange={(e) => setForm({ ...form, is_live: e.target.checked })}
            />
            Mostrar com a directe actiu (LIVE)
          </label>
        )}
      </div>

      <div className="mt-6 flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-4 py-2 font-bold text-gray-600 hover:bg-gray-100 transition"
        >
          Cancel·lar
        </button>
        <button
          type="submit"
          className="rounded-lg bg-yellow-400 px-6 py-2 font-black uppercase text-red-700 hover:bg-yellow-500 transition shadow-sm"
        >
          Desar canvis
        </button>
      </div>
    </form>
  );
}