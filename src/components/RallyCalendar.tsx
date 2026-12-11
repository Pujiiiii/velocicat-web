"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ConsentCheckboxes from "./ConsentCheckboxes";

export interface CalendarEvent {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  event_type?: string | null;
  assigned_cars?: Array<number | string> | null;
  location?: string | null;
  championship?: string | null;
}

export interface CalendarCar {
  id: number;
  model: string;
  fia_group?: string | null;
  daily_rate?: number | null;
  sprint_rate?: number | null;
  rentable_rally?: boolean | null;
  rentable_sprint?: boolean | null;
  status?: string | null;
  ownership?: string | null;
  photos?: string[] | null;
}

export interface CalendarBooking {
  event_id: number | string;
  car_id: number | string;
}

interface RallyCalendarProps {
  events: CalendarEvent[];
  cars?: CalendarCar[];
  bookings?: CalendarBooking[];
  todayIso: string;
  title?: string;
  subtitle?: string;
  sectionId?: string;
  embedded?: boolean;
}

const MONTHS_CA = [
  "Gener",
  "Febrer",
  "Març",
  "Abril",
  "Maig",
  "Juny",
  "Juliol",
  "Agost",
  "Setembre",
  "Octubre",
  "Novembre",
  "Desembre",
];

const MONTHS_SHORT_CA = [
  "Gen",
  "Feb",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Oct",
  "Nov",
  "Des",
];

const WEEKDAYS_CA = [
  { short: "DL", full: "Dilluns" },
  { short: "DT", full: "Dimarts" },
  { short: "DC", full: "Dimecres" },
  { short: "DJ", full: "Dijous" },
  { short: "DV", full: "Divendres" },
  { short: "DS", full: "Dissabte" },
  { short: "DG", full: "Diumenge" },
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

function parseIsoParts(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return {
    year: Number.isFinite(y) ? y : 2026,
    month: Number.isFinite(m) ? m - 1 : 0,
    day: Number.isFinite(d) ? d : 1,
  };
}

function formatDateCa(iso: string): string {
  const { year, month, day } = parseIsoParts(iso);
  return `${day} ${MONTHS_SHORT_CA[month]} ${year}`;
}

const COL_SPAN_CLASS: Record<number, string> = {
  1: "col-span-1",
  2: "col-span-2",
  3: "col-span-3",
  4: "col-span-4",
  5: "col-span-5",
  6: "col-span-6",
  7: "col-span-7",
};

const SUB_GRID_COLS_CLASS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
  6: "grid-cols-6",
  7: "grid-cols-7",
};

interface CalendarDayCell {
  iso: string;
  day: number;
  year: number;
  month: number;
  isCurrentMonth: boolean;
  events: CalendarEvent[];
}

type WeekSlot =
  | {
      type: "empty";
      cell: CalendarDayCell;
    }
  | {
      type: "event";
      event: CalendarEvent;
      days: CalendarDayCell[];
      span: number;
      continuesLeft: boolean;
      continuesRight: boolean;
    };

function getEventTypeMeta(eventType?: string | null) {
  if (eventType === "rally_sprint") {
    return {
      label: "Rally-sprint",
      shortLabel: "Sprint",
      cardClass: "bg-red-600 text-white border-l-4 border-yellow-400 hover:bg-red-700",
      titleClass: "text-white",
      chipClass: "bg-gray-950 text-yellow-400",
      selectedRingClass: "ring-2 ring-gray-950 ring-offset-2",
      badgeClass: "bg-red-600 text-white",
      dotClass: "bg-red-600",
    };
  }
  if (eventType === "pujada_costa") {
    return {
      label: "Pujada en costa",
      shortLabel: "Pujada",
      cardClass: "bg-yellow-400 text-gray-950 border-l-4 border-red-600 hover:bg-yellow-300",
      titleClass: "text-gray-950",
      chipClass: "bg-red-600 text-white",
      selectedRingClass: "ring-2 ring-red-600 ring-offset-2",
      badgeClass: "bg-yellow-400 text-red-900",
      dotClass: "bg-yellow-400",
    };
  }
  return {
    label: "Rally",
    shortLabel: "Rally",
    cardClass: "bg-gray-950 text-yellow-400 border-l-4 border-yellow-400 hover:bg-gray-900",
    titleClass: "text-yellow-400",
    chipClass: "bg-yellow-400 text-red-800",
    selectedRingClass: "ring-2 ring-red-600 ring-offset-2",
    badgeClass: "bg-gray-950 text-yellow-400",
    dotClass: "bg-gray-950",
  };
}

function eventOccursOnDate(ev: CalendarEvent, iso: string): boolean {
  const start = (ev.start_date || "").slice(0, 10);
  const end = (ev.end_date || ev.start_date || "").slice(0, 10);
  if (!start) return false;
  return start <= iso && iso <= end;
}

function eventOverlapsMonth(ev: CalendarEvent, year: number, monthIndex: number): boolean {
  const firstDay = toIsoDate(year, monthIndex, 1);
  const lastDayNum = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const lastDay = toIsoDate(year, monthIndex, lastDayNum);
  const start = (ev.start_date || "").slice(0, 10);
  const end = (ev.end_date || ev.start_date || "").slice(0, 10);
  if (!start) return false;
  return start <= lastDay && end >= firstDay;
}

export default function RallyCalendar({
  events,
  cars = [],
  bookings = [],
  todayIso,
  title = "Calendari de competicions",
  subtitle = "Navega pels mesos i selecciona qualsevol prova per consultar-ne els detalls i els vehicles disponibles.",
  sectionId = "calendari",
  embedded = false,
}: RallyCalendarProps) {
  const router = useRouter();
  const todayParts = useMemo(() => parseIsoParts(todayIso), [todayIso]);

  const [viewYear, setViewYear] = useState<number>(todayParts.year);
  const [viewMonth, setViewMonth] = useState<number>(todayParts.month);
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [pickerYear, setPickerYear] = useState<number>(todayParts.year);
  const [modalEvent, setModalEvent] = useState<CalendarEvent | null>(null);

  // Modal de reserva de vehicle
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingEvent, setBookingEvent] = useState<CalendarEvent | null>(null);
  const [bookingCar, setBookingCar] = useState<CalendarCar | null>(null);
  const [bookingFirstName, setBookingFirstName] = useState("");
  const [bookingLastName, setBookingLastName] = useState("");
  const [bookingEmail, setBookingEmail] = useState("");
  const [bookingPhone, setBookingPhone] = useState("");
  const [bookingPostalCode, setBookingPostalCode] = useState("");
  const [bookingCity, setBookingCity] = useState("");
  const [bookingProvince, setBookingProvince] = useState("");
  const [bookingPrivacyAccepted, setBookingPrivacyAccepted] = useState(false);
  const [bookingMarketingOptIn, setBookingMarketingOptIn] = useState(false);
  const [bookingErrorMsg, setBookingErrorMsg] = useState("");
  const [bookingStatus, setBookingStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const pickerRef = useRef<HTMLDivElement>(null);

  // Tancar desplegable en clicar fora o prémer ESC
  useEffect(() => {
    if (!pickerOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPickerOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [pickerOpen]);

  // Tancar finestres emergents amb ESC i bloquejar scroll del fons
  useEffect(() => {
    if (!modalEvent && !bookingModalOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (bookingModalOpen) {
        setBookingModalOpen(false);
      } else if (modalEvent) {
        setModalEvent(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [modalEvent, bookingModalOpen]);

  // Ordenar esdeveniments per data d'inici
  const sortedEvents = useMemo(
    () => [...(events || [])].sort((a, b) => (a.start_date || "").localeCompare(b.start_date || "")),
    [events]
  );

  // Càlcul de les cel·les de la graella mensual (començant en dilluns)
  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1));
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    // getUTCDay(): 0 = Diumenge, 1 = Dilluns ... 6 = Dissabte -> transformem a 0 = Dilluns ... 6 = Diumenge
    const startOffset = (firstOfMonth.getUTCDay() + 6) % 7;

    const prevMonthYear = viewMonth === 0 ? viewYear - 1 : viewYear;
    const prevMonthIndex = viewMonth === 0 ? 11 : viewMonth - 1;
    const daysInPrevMonth = new Date(Date.UTC(prevMonthYear, prevMonthIndex + 1, 0)).getUTCDate();

    const nextMonthYear = viewMonth === 11 ? viewYear + 1 : viewYear;
    const nextMonthIndex = viewMonth === 11 ? 0 : viewMonth + 1;

    const cells: CalendarDayCell[] = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      const iso = toIsoDate(prevMonthYear, prevMonthIndex, day);
      cells.push({
        iso,
        day,
        year: prevMonthYear,
        month: prevMonthIndex,
        isCurrentMonth: false,
        events: sortedEvents.filter((ev) => eventOccursOnDate(ev, iso)),
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toIsoDate(viewYear, viewMonth, day);
      cells.push({
        iso,
        day,
        year: viewYear,
        month: viewMonth,
        isCurrentMonth: true,
        events: sortedEvents.filter((ev) => eventOccursOnDate(ev, iso)),
      });
    }

    const totalCells = cells.length <= 35 ? 35 : 42;
    let nextDay = 1;
    while (cells.length < totalCells) {
      const iso = toIsoDate(nextMonthYear, nextMonthIndex, nextDay);
      cells.push({
        iso,
        day: nextDay,
        year: nextMonthYear,
        month: nextMonthIndex,
        isCurrentMonth: false,
        events: sortedEvents.filter((ev) => eventOccursOnDate(ev, iso)),
      });
      nextDay++;
    }

    return cells;
  }, [viewYear, viewMonth, sortedEvents]);

  // Agrupem cada setmana (7 dies) fusionant en una sola casella els dies consecutius d'un mateix esdeveniment
  const calendarWeeks = useMemo<WeekSlot[][]>(() => {
    const weeks: WeekSlot[][] = [];

    for (let w = 0; w < calendarDays.length; w += 7) {
      const weekDays = calendarDays.slice(w, w + 7);
      const slots: WeekSlot[] = [];
      let i = 0;

      while (i < weekDays.length) {
        const primaryEvent = weekDays[i].events[0];
        if (!primaryEvent) {
          slots.push({ type: "empty", cell: weekDays[i] });
          i += 1;
          continue;
        }

        let j = i + 1;
        while (j < weekDays.length && weekDays[j].events[0]?.id === primaryEvent.id) {
          j += 1;
        }

        const spanDays = weekDays.slice(i, j);
        const evStart = (primaryEvent.start_date || "").slice(0, 10);
        const evEnd = (primaryEvent.end_date || primaryEvent.start_date || "").slice(0, 10);

        slots.push({
          type: "event",
          event: primaryEvent,
          days: spanDays,
          span: spanDays.length,
          continuesLeft: Boolean(evStart && evStart < spanDays[0].iso),
          continuesRight: Boolean(evEnd && evEnd > spanDays[spanDays.length - 1].iso),
        });
        i = j;
      }

      weeks.push(slots);
    }

    return weeks;
  }, [calendarDays]);

  // Rangs d'anys disponibles al desplegable
  const availableYears = useMemo(() => {
    const years = new Set<number>([todayParts.year - 1, todayParts.year, todayParts.year + 1]);
    for (const ev of sortedEvents) {
      if (ev.start_date) years.add(parseIsoParts(ev.start_date).year);
      if (ev.end_date) years.add(parseIsoParts(ev.end_date).year);
    }
    return Array.from(years).sort((a, b) => a - b);
  }, [sortedEvents, todayParts.year]);

  // Comptador d'esdeveniments per mes dins l'any seleccionat al desplegable
  const pickerMonthCounts = useMemo(() => {
    return MONTHS_CA.map((_, mIdx) =>
      sortedEvents.filter((ev) => eventOverlapsMonth(ev, pickerYear, mIdx)).length
    );
  }, [sortedEvents, pickerYear]);

  const navigateMonth = (delta: number) => {
    let nextM = viewMonth + delta;
    let nextY = viewYear;
    if (nextM < 0) {
      nextM = 11;
      nextY -= 1;
    } else if (nextM > 11) {
      nextM = 0;
      nextY += 1;
    }
    setViewYear(nextY);
    setViewMonth(nextM);
  };

  const jumpToMonth = (year: number, month: number, openEvent?: CalendarEvent) => {
    setViewYear(year);
    setViewMonth(month);
    setPickerYear(year);
    setPickerOpen(false);
    if (openEvent) setModalEvent(openEvent);
  };

  const openBookingModal = (ev: CalendarEvent, car: CalendarCar) => {
    setBookingEvent(ev);
    setBookingCar(car);
    setBookingModalOpen(true);
    setBookingStatus("idle");
    setBookingErrorMsg("");
    setBookingFirstName("");
    setBookingLastName("");
    setBookingEmail("");
    setBookingPhone("");
    setBookingPostalCode("");
    setBookingCity("");
    setBookingProvince("");
    setBookingPrivacyAccepted(false);
    setBookingMarketingOptIn(false);
  };

  const submitBooking = async (e: FormEvent) => {
    e.preventDefault();
    if (!bookingEvent || !bookingCar) return;
    setBookingStatus("loading");
    setBookingErrorMsg("");

    try {
      const res = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: bookingFirstName.trim(),
          lastName: bookingLastName.trim(),
          email: bookingEmail.trim(),
          phone: bookingPhone.trim(),
          postalCode: bookingPostalCode.trim(),
          city: bookingCity.trim(),
          province: bookingProvince.trim(),
          eventId: bookingEvent.id,
          carId: bookingCar.id,
          eventName: bookingEvent.name.trim(),
          carModel: bookingCar.model,
          privacyAccepted: bookingPrivacyAccepted,
          marketingOptIn: bookingMarketingOptIn,
        }),
      });
      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        setBookingErrorMsg(result.error || "Hi ha hagut un error en enviar la sol·licitud.");
        setBookingStatus("error");
        return;
      }

      setBookingStatus("success");
    } catch (err) {
      console.error("Error creant reserva:", err);
      setBookingErrorMsg("Error de connexió. Torna-ho a provar.");
      setBookingStatus("error");
    }
  };

  // Vehicles assignats a l'esdeveniment obert a la finestra emergent
  const modalEventCars = useMemo(() => {
    if (!modalEvent || !cars.length) return [];
    const assigned = (modalEvent.assigned_cars || []).map((id) => String(id));
    return cars.filter((c) => assigned.includes(String(c.id)));
  }, [modalEvent, cars]);

  const content = (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {!embedded && (
        <div className="mb-10 text-center">
          <p className="font-black uppercase tracking-[.25em] text-red-600 text-sm">Temporada oficial</p>
          <h2 className="mt-2 text-4xl font-black uppercase italic text-gray-900 sm:text-5xl">{title}</h2>
          <div className="mx-auto mt-4 h-2 w-24 bg-yellow-400" />
          <p className="mx-auto mt-4 max-w-2xl font-medium text-gray-600">{subtitle}</p>
        </div>
      )}

      {/* BARRA DE NAVEGACIÓ EXTERNA AL CALENDARI: fletxa esquerra · Mes i Any (desplegable) · fletxa dreta */}
      <div className="mb-5 flex items-center justify-between gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => navigateMonth(-1)}
          aria-label="Mes anterior"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-gray-950 bg-gray-950 text-white shadow-md transition hover:border-red-600 hover:bg-red-600 active:scale-95 focus:outline-none focus:ring-2 focus:ring-yellow-400 sm:h-14 sm:w-14"
        >
          <svg className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Botó central amb nom del mes i desplegable de mes + any */}
        <div className="relative flex-1 flex justify-center" ref={pickerRef}>
          <button
            type="button"
            onClick={() => {
              setPickerYear(viewYear);
              setPickerOpen((prev) => !prev);
            }}
            aria-expanded={pickerOpen}
            aria-haspopup="dialog"
            className="group inline-flex items-center justify-center gap-2.5 rounded-xl border-2 border-yellow-400 bg-gray-950 px-5 py-3 text-base font-black uppercase italic tracking-wider text-white shadow-lg transition hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-yellow-400 sm:px-8 sm:py-3.5 sm:text-2xl"
          >
            <span>{MONTHS_CA[viewMonth]}</span>
            <span className="text-yellow-400">{viewYear}</span>
            <svg
              className={`h-4 w-4 text-yellow-400 transition-transform duration-200 sm:h-5 sm:w-5 ${
                pickerOpen ? "rotate-180" : ""
              }`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={3}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* DESPLEGABLE PERSONALITZAT MES + ANY */}
          {pickerOpen && (
            <div
              role="dialog"
              aria-label="Seleccionar mes i any"
              className="vc-dropdown-enter absolute left-1/2 top-full z-30 mt-3 w-[min(92vw,370px)] -translate-x-1/2 rounded-2xl border-2 border-yellow-400 bg-gray-950 p-5 text-white shadow-2xl"
            >
              {/* Selector d'any */}
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => y - 1)}
                  aria-label="Any anterior"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-800 text-white transition hover:bg-red-600"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                <div className="flex items-center gap-1.5">
                  {availableYears.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setPickerYear(yr)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-black transition ${
                        pickerYear === yr
                          ? "bg-yellow-400 text-red-800 shadow"
                          : "bg-gray-900 text-gray-300 hover:bg-gray-800 hover:text-white"
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                  {!availableYears.includes(pickerYear) && (
                    <span className="rounded-lg bg-yellow-400 px-2.5 py-1 text-xs font-black text-red-800">
                      {pickerYear}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setPickerYear((y) => y + 1)}
                  aria-label="Any següent"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-800 text-white transition hover:bg-red-600"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>

              {/* Graella de 12 mesos */}
              <div className="mt-4 grid grid-cols-3 gap-2">
                {MONTHS_SHORT_CA.map((label, idx) => {
                  const isSelected = pickerYear === viewYear && idx === viewMonth;
                  const count = pickerMonthCounts[idx];
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => jumpToMonth(pickerYear, idx)}
                      className={`relative flex flex-col items-center justify-center rounded-xl px-2 py-2.5 text-xs font-black uppercase transition ${
                        isSelected
                          ? "bg-yellow-400 text-red-800 shadow-md"
                          : count > 0
                          ? "bg-white/10 text-white hover:bg-red-600"
                          : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span>{label}</span>
                      {count > 0 && (
                        <span
                          className={`mt-1 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-black ${
                            isSelected ? "bg-red-700 text-yellow-300" : "bg-red-600 text-white"
                          }`}
                        >
                          {count} {count === 1 ? "prova" : "proves"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Peu del desplegable */}
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => jumpToMonth(todayParts.year, todayParts.month)}
                  className="text-xs font-black uppercase text-yellow-400 hover:underline"
                >
                  Anar al mes actual
                </button>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  className="rounded-lg bg-gray-800 px-3 py-1 text-xs font-bold uppercase text-gray-300 hover:bg-gray-700 hover:text-white"
                >
                  Tancar
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigateMonth(1)}
          aria-label="Mes següent"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-gray-950 bg-gray-950 text-white shadow-md transition hover:border-red-600 hover:bg-red-600 active:scale-95 focus:outline-none focus:ring-2 focus:ring-yellow-400 sm:h-14 sm:w-14"
        >
          <svg className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* GRAELLA MENSUAL DEL CALENDARI */}
      <div className="overflow-hidden rounded-2xl border-2 border-gray-950 bg-white shadow-xl">
        {/* Capçalera dels dies de la setmana */}
        <div className="grid grid-cols-7 border-b-4 border-yellow-400 bg-gray-950 text-white">
          {WEEKDAYS_CA.map((wd) => (
            <div
              key={wd.short}
              className="py-3 text-center text-[11px] font-black uppercase tracking-widest text-yellow-400 sm:text-xs"
            >
              <span className="sm:hidden">{wd.short}</span>
              <span className="hidden sm:inline">{wd.full}</span>
            </div>
          ))}
        </div>

        {/* Cel·les dels dies agrupades per setmana (dies d'un mateix esdeveniment fusionats en una sola casella) */}
        <div
          key={`${viewYear}-${viewMonth}`}
          className="vc-month-enter flex flex-col gap-px bg-gray-200"
        >
          {calendarWeeks.map((weekSlots, weekIdx) => (
            <div key={weekIdx} className="grid grid-cols-7 gap-px bg-gray-200">
              {weekSlots.map((slot) => {
                if (slot.type === "empty") {
                  const { cell } = slot;
                  const isToday = cell.iso === todayIso;

                  return (
                    <div
                      key={cell.iso}
                      className={`col-span-1 min-h-[96px] sm:min-h-[132px] p-1.5 sm:p-2 flex flex-col ${
                        cell.isCurrentMonth ? "bg-white" : "bg-gray-50/90 text-gray-400"
                      }`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full text-xs sm:text-sm font-black ${
                          isToday
                            ? "bg-red-600 text-white shadow-sm"
                            : cell.isCurrentMonth
                            ? "text-gray-700"
                            : "text-gray-400"
                        }`}
                      >
                        {cell.day}
                      </span>
                    </div>
                  );
                }

                const { event: ev, days, span, continuesLeft, continuesRight } = slot;
                const meta = getEventTypeMeta(ev.event_type);
                const isSelected = modalEvent?.id === ev.id;
                const isPast = (ev.end_date || ev.start_date) < todayIso;
                const hasCurrentMonthDay = days.some((d) => d.isCurrentMonth);
                const targetDay = days.find((d) => d.isCurrentMonth) || days[0];
                const radiusClass =
                  continuesLeft && continuesRight
                    ? "rounded-none"
                    : continuesLeft
                    ? "rounded-r-xl rounded-l-none"
                    : continuesRight
                    ? "rounded-l-xl rounded-r-none"
                    : "rounded-xl";

                return (
                  <div
                    key={`${days[0].iso}-${ev.id}`}
                    className={`${COL_SPAN_CLASS[span]} min-h-[96px] sm:min-h-[132px] p-1.5 sm:p-2 flex flex-col gap-1.5 ${
                      hasCurrentMonthDay ? "bg-white" : "bg-gray-50/90"
                    }`}
                  >
                    {/* Números dels dies a la part superior, alineats amb la seva columna */}
                    <div className={`grid ${SUB_GRID_COLS_CLASS[span]} w-full items-center gap-3 sm:gap-4`}>
                      {days.map((d) => {
                        const isToday = d.iso === todayIso;
                        return (
                          <div key={d.iso} className="flex items-center justify-start">
                            <span
                              className={`inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full text-xs sm:text-sm font-black ${
                                isToday
                                  ? "bg-red-600 text-white shadow-sm"
                                  : d.isCurrentMonth
                                  ? "text-gray-900"
                                  : "text-gray-400"
                              }`}
                            >
                              {d.day}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Targeta d'esdeveniment gran amb cantonades arrodonides ocupant tot el dia (o dies fusionats) */}
                    <button
                      type="button"
                      onClick={() => {
                        if (!hasCurrentMonthDay) {
                          jumpToMonth(targetDay.year, targetDay.month, ev);
                        } else {
                          setModalEvent(ev);
                        }
                      }}
                      title={`${ev.name.trim()} (${meta.label})`}
                      className={`flex-1 w-full ${radiusClass} p-2 sm:p-3 flex flex-col justify-between text-left shadow-sm transition duration-200 cursor-pointer hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-1 ${
                        meta.cardClass
                      } ${isSelected ? meta.selectedRingClass : ""} ${
                        !hasCurrentMonthDay ? "opacity-60 hover:opacity-95" : isPast ? "opacity-80 hover:opacity-100" : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 text-[9px] sm:text-[10px] font-black uppercase tracking-wide ${meta.chipClass}`}
                        >
                          <span className="sm:hidden">{meta.shortLabel}</span>
                          <span className="hidden sm:inline">{meta.label}</span>
                        </span>
                        {span > 1 && (
                          <span className="hidden sm:inline-block rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-black uppercase">
                            {span} dies
                          </span>
                        )}
                        {isPast && (
                          <span className="hidden md:inline-block rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                            Disputat
                          </span>
                        )}
                      </div>

                      <span
                        className={`mt-1 font-black uppercase italic leading-snug ${meta.titleClass} ${
                          span >= 2
                            ? "text-xs sm:text-sm md:text-base line-clamp-2"
                            : "text-[10px] sm:text-xs md:text-sm line-clamp-2"
                        }`}
                      >
                        {continuesLeft ? "← " : ""}
                        {ev.name.trim()}
                        {continuesRight ? " →" : ""}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Llegenda inferior */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-4 font-bold text-gray-700">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-gray-950 border-l-2 border-yellow-400" />
              Rally
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-red-600" />
              Rally-sprint
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-yellow-400 border border-yellow-500" />
              Pujada en costa
            </span>
          </div>
          <span className="text-[11px] font-semibold text-gray-500">
            Fes clic sobre una prova del calendari per veure&apos;n la informació i els serveis disponibles.
          </span>
        </div>
      </div>

      {/* FINESTRA EMERGENT INTERACTIVA DE DETALL I SERVEIS DE L'ESDEVENIMENT */}
      {modalEvent && !bookingModalOpen && (() => {
        const meta = getEventTypeMeta(modalEvent.event_type);
        const isPastEvent = (modalEvent.end_date || modalEvent.start_date) < todayIso;
        const dateRange =
          modalEvent.end_date && modalEvent.end_date !== modalEvent.start_date
            ? `${formatDateCa(modalEvent.start_date)} — ${formatDateCa(modalEvent.end_date)}`
            : formatDateCa(modalEvent.start_date);
        const eventNameClean = modalEvent.name.trim();
        const assistanceContactUrl = `/contacte?motiu=${encodeURIComponent(
          "Assistència a particular"
        )}&missatge=${encodeURIComponent(
          `Hola! Voldria sol·licitar informació sobre el servei d'assistència a vehicle particular per a la prova "${eventNameClean}" (${dateRange}).`
        )}`;
        const moreInfoContactUrl = `/contacte?motiu=${encodeURIComponent(
          "Altres"
        )}&missatge=${encodeURIComponent(
          `Hola! Voldria demanar més informació sobre la prova "${eventNameClean}" (${dateRange}).`
        )}`;
        const reserveInquiryContactUrl = `/contacte?motiu=${encodeURIComponent(
          "Reserva vehicle"
        )}&missatge=${encodeURIComponent(
          `Hola! Voldria consultar la disponibilitat de cessió de vehicle per a la prova "${eventNameClean}" (${dateRange}).`
        )}`;

        return (
          <div
            className="vc-modal-backdrop fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setModalEvent(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="calendar-event-dialog-title"
              className="vc-modal-panel relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-t-8 border-yellow-400 bg-white shadow-2xl"
            >
              {/* CAPÇALERA DE LA PROVA */}
              <div className="relative bg-gray-950 px-6 py-5 text-white sm:px-8 sm:py-6">
                <button
                  type="button"
                  aria-label="Tancar finestra de l'esdeveniment"
                  onClick={() => setModalEvent(null)}
                  className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-base font-black text-gray-300 transition hover:bg-red-600 hover:text-white"
                >
                  ✕
                </button>

                <div className="flex flex-wrap items-center gap-2 pr-12">
                  <span className={`rounded px-2.5 py-1 text-xs font-black uppercase ${meta.badgeClass}`}>
                    {meta.label}
                  </span>
                  {isPastEvent && (
                    <span className="rounded bg-gray-700 px-2.5 py-1 text-xs font-black uppercase text-gray-200">
                      Prova disputada
                    </span>
                  )}
                  {modalEvent.championship && (
                    <span className="rounded bg-white/10 px-2.5 py-1 text-xs font-bold uppercase text-gray-300">
                      {modalEvent.championship}
                    </span>
                  )}
                </div>

                <h3
                  id="calendar-event-dialog-title"
                  className="mt-3 pr-10 font-display text-2xl font-black uppercase italic leading-tight text-yellow-400 sm:text-3xl"
                >
                  {eventNameClean}
                </h3>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-300">
                  <p className="font-semibold">
                    📅 {dateRange}
                    {modalEvent.location ? ` · 📍 ${modalEvent.location}` : ""}
                  </p>
                  <Link
                    href={`/rallys/${modalEvent.id}`}
                    className="text-xs font-black uppercase tracking-wide text-yellow-400 hover:underline"
                  >
                    Veure fitxa completa i resultats &rarr;
                  </Link>
                </div>
              </div>

              {/* COS SCROLLABLE: SERVEIS DISPONIBLES */}
              <div className="flex-1 space-y-6 overflow-y-auto p-6 sm:p-8">
                <div>
                  <p className="text-xs font-black uppercase tracking-[.2em] text-red-600">
                    Serveis VelociCAT per a aquesta prova
                  </p>
                  <h4 className="mt-1 font-display text-xl font-black uppercase italic text-gray-950">
                    Què oferim en aquest esdeveniment?
                  </h4>
                </div>

                {/* SERVEI 1: CESSIÓ DEL VEHICLE */}
                <div className="rounded-2xl border-2 border-gray-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                    <div className="flex items-center gap-3">
                      <img
                        src="/images/icons/icon-car.png"
                        alt=""
                        aria-hidden="true"
                        className="h-7 w-9 shrink-0 object-contain"
                      />
                      <div>
                        <h5 className="font-display text-base font-black uppercase text-gray-950">
                          Cessió del vehicle de competició
                        </h5>
                        <p className="text-xs font-medium text-gray-500">
                          Vehicle preparat amb servei d&apos;assistència tècnica i mecànica sempre inclòs.
                        </p>
                      </div>
                    </div>
                  </div>

                  {modalEventCars.length === 0 ? (
                    <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 sm:flex-row sm:items-center">
                      <p className="text-xs font-semibold text-gray-600">
                        {isPastEvent
                          ? "Aquesta prova ja s'ha disputat. Pots consultar els resultats a la fitxa de la cursa."
                          : "De moment no hi ha vehicles assignats automàticament a aquesta prova. Consulta'ns disponibilitat per a la cessió."}
                      </p>
                      {!isPastEvent && (
                        <Link
                          href={reserveInquiryContactUrl}
                          className="shrink-0 rounded-lg bg-yellow-400 px-4 py-2 text-xs font-black uppercase text-red-700 shadow-xs transition hover:bg-yellow-300"
                        >
                          Consultar disponibilitat &rarr;
                        </Link>
                      )}
                    </div>
                  ) : (
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {modalEventCars.map((car) => {
                        const eventType = modalEvent.event_type || "rally";
                        const isBooked = bookings.some(
                          (b) =>
                            String(b.event_id) === String(modalEvent.id) &&
                            String(b.car_id) === String(car.id)
                        );
                        const isMaintenance = car.status === "manteniment";
                        const isPrivate = car.ownership === "particular";
                        const isRentable =
                          eventType === "rally"
                            ? car.rentable_rally ?? true
                            : car.rentable_sprint ?? false;
                        const rentalRate = eventType === "rally" ? car.daily_rate : car.sprint_rate;
                        const isAvailable =
                          !isPastEvent && !isBooked && !isMaintenance && !isPrivate && isRentable;

                        return (
                          <div
                            key={car.id}
                            className={`flex flex-col rounded-xl border-2 p-3.5 transition ${
                              isAvailable
                                ? "border-gray-200 bg-white hover:border-yellow-400"
                                : "border-gray-200 bg-gray-50 opacity-85"
                            }`}
                          >
                            <div className="mb-3 flex items-center gap-3">
                              {car.photos && car.photos.length > 0 ? (
                                <img
                                  src={car.photos[0]}
                                  alt={car.model}
                                  loading="lazy"
                                  decoding="async"
                                  className="h-16 w-16 shrink-0 rounded-lg object-cover shadow-xs"
                                />
                              ) : (
                                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-gray-200 text-[10px] font-bold text-gray-500">
                                  Sense foto
                                </div>
                              )}
                              <div className="min-w-0">
                                {car.model.toLowerCase().includes("focus") ? (
                                  <Link
                                    href="/junior-racing-team/ford-focus"
                                    className="block truncate font-black uppercase italic leading-tight text-gray-950 transition hover:text-red-600"
                                  >
                                    {car.model}
                                  </Link>
                                ) : (
                                  <p className="truncate font-black uppercase italic leading-tight text-gray-950">
                                    {car.model}
                                  </p>
                                )}
                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                  {car.fia_group && (
                                    <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                                      {car.fia_group}
                                    </span>
                                  )}
                                  {!isPrivate && isRentable && (
                                    <span className="text-xs font-black text-gray-800">
                                      {rentalRate ?? 0} € / cursa
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="mt-auto">
                              {isAvailable ? (
                                <button
                                  type="button"
                                  onClick={() => openBookingModal(modalEvent, car)}
                                  className="w-full rounded-lg bg-yellow-400 py-2.5 text-xs font-black uppercase text-red-700 shadow-xs transition hover:bg-yellow-300"
                                >
                                  Sol·licitar reserva &rarr;
                                </button>
                              ) : isPastEvent ? (
                                <Link
                                  href={`/rallys/${modalEvent.id}`}
                                  className="block w-full rounded-lg bg-gray-200 py-2 text-center text-xs font-black uppercase text-gray-700 transition hover:bg-gray-300"
                                >
                                  Veure resultats
                                </Link>
                              ) : isPrivate ? (
                                <div className="w-full rounded-lg bg-gray-200 py-2 text-center text-[11px] font-bold uppercase text-gray-600">
                                  Vehicle particular · només participació
                                </div>
                              ) : isMaintenance ? (
                                <div className="w-full rounded-lg bg-gray-300 py-2 text-center text-[11px] font-bold uppercase text-gray-700">
                                  En manteniment
                                </div>
                              ) : (
                                <div className="w-full rounded-lg bg-red-100 py-2 text-center text-[11px] font-bold uppercase text-red-800">
                                  {isBooked ? "Vehicle reservat" : "No disponible per aquesta modalitat"}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* SERVEI 2: ASSISTÈNCIA A PARTICULAR */}
                <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border-2 border-gray-200 bg-gray-50 p-5 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <img
                      src="/images/icons/icon-tools.png"
                      alt=""
                      aria-hidden="true"
                      className="mt-0.5 h-8 w-8 shrink-0 object-contain"
                    />
                    <div>
                      <h5 className="font-display text-base font-black uppercase text-gray-950">
                        Assistència tècnica a particular
                      </h5>
                      <p className="mt-0.5 text-xs leading-relaxed text-gray-600">
                        Competeixes amb el teu propi vehicle? Oferim estructura de parc d&apos;assistència i suport mecànic integral durant tota la prova.
                      </p>
                    </div>
                  </div>
                  <Link
                    href={assistanceContactUrl}
                    className="w-full shrink-0 rounded-xl bg-gray-950 px-5 py-3 text-center text-xs font-black uppercase text-yellow-400 shadow-xs transition hover:bg-red-600 hover:text-white sm:w-auto"
                  >
                    Sol·licitar assistència &rarr;
                  </Link>
                </div>
              </div>

              {/* PEU DE LA FINESTRA: DEMANAR MÉS INFO + BOTÓ TANCAR */}
              <div className="flex flex-col-reverse gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                <button
                  type="button"
                  onClick={() => setModalEvent(null)}
                  className="rounded-xl border-2 border-gray-300 bg-white px-5 py-2.5 text-xs font-black uppercase text-gray-800 transition hover:border-gray-950 hover:text-gray-950"
                >
                  Tancar
                </button>
                <Link
                  href={moreInfoContactUrl}
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-2.5 text-xs font-black uppercase text-white shadow transition hover:bg-red-700 active:scale-[0.98]"
                >
                  <span>Demanar més informació</span>
                  <span
                    aria-hidden="true"
                    className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                  >
                    &rarr;
                  </span>
                </Link>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL DE SOL·LICITUD DE RESERVA */}
      {bookingModalOpen && bookingEvent && bookingCar && (
        <div
          className="vc-modal-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setBookingModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-booking-dialog-title"
            className="vc-modal-panel relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border-t-8 border-yellow-400 bg-white p-6 shadow-2xl sm:p-8"
          >
            <button
              type="button"
              aria-label="Tancar la sol·licitud de reserva"
              onClick={() => setBookingModalOpen(false)}
              className="absolute right-4 top-4 font-bold text-gray-400 hover:text-red-600"
            >
              ✕
            </button>
            <button
              type="button"
              onClick={() => setBookingModalOpen(false)}
              className="mb-3 inline-flex items-center gap-1 text-xs font-black uppercase text-gray-500 transition hover:text-red-600"
            >
              &larr; Tornar a la prova
            </button>
            <h3
              id="calendar-booking-dialog-title"
              className="mb-2 text-2xl font-black uppercase italic text-gray-900"
            >
              Sol·licitud de Cessió
            </h3>
            <p className="mb-5 text-sm font-medium text-gray-600">
              Estàs a punt de sol·licitar el <span className="font-bold text-gray-900">{bookingCar.model}</span> per al{" "}
              <span className="font-bold text-gray-900">{bookingEvent.name.trim()}</span>.
            </p>

            {bookingStatus === "success" ? (
              <div role="status" aria-live="polite" className="rounded-xl bg-green-100 p-5 text-green-900">
                <p className="text-center font-black uppercase">Sol·licitud rebuda!</p>
                <p className="mt-2 text-center text-sm">
                  Hem registrat la teva sol·licitud per a l&apos;esdeveniment. Aquí tens el resum:
                </p>
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="font-bold">{getEventTypeMeta(bookingEvent.event_type).label}</dt>
                    <dd className="text-right">{bookingEvent.name.trim()}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="font-bold">Vehicle</dt>
                    <dd className="text-right">{bookingCar.model}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="font-bold">Preu</dt>
                    <dd className="text-right">
                      {(bookingEvent.event_type === "rally" ? bookingCar.daily_rate : bookingCar.sprint_rate) ?? 0}€ /
                      cursa
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 text-center text-xs">
                  La disponibilitat s&apos;actualitzarà en tancar aquest resum.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBookingModalOpen(false);
                    setModalEvent(null);
                    router.refresh();
                  }}
                  className="mt-5 w-full rounded bg-gray-900 py-3 font-black uppercase text-white transition-colors hover:bg-yellow-400 hover:text-red-700"
                >
                  Tancar i actualitzar disponibilitat
                </button>
              </div>
            ) : (
              <form onSubmit={submitBooking} className="flex flex-col gap-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="cal-booking-firstName"
                      className="mb-1 block text-xs font-bold uppercase text-gray-700"
                    >
                      Nom *
                    </label>
                    <input
                      id="cal-booking-firstName"
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      autoComplete="given-name"
                      value={bookingFirstName}
                      onChange={(e) => setBookingFirstName(e.target.value)}
                      placeholder="El teu nom"
                      className="w-full rounded-lg border-2 border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-red-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cal-booking-lastName"
                      className="mb-1 block text-xs font-bold uppercase text-gray-700"
                    >
                      Cognoms *
                    </label>
                    <input
                      id="cal-booking-lastName"
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      autoComplete="family-name"
                      value={bookingLastName}
                      onChange={(e) => setBookingLastName(e.target.value)}
                      placeholder="Els teus cognoms"
                      className="w-full rounded-lg border-2 border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-red-600"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="cal-booking-email"
                      className="mb-1 block text-xs font-bold uppercase text-gray-700"
                    >
                      Correu electrònic *
                    </label>
                    <input
                      id="cal-booking-email"
                      type="email"
                      required
                      maxLength={254}
                      autoComplete="email"
                      value={bookingEmail}
                      onChange={(e) => setBookingEmail(e.target.value)}
                      placeholder="nom@exemple.cat"
                      className="w-full rounded-lg border-2 border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-red-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cal-booking-phone"
                      className="mb-1 block text-xs font-bold uppercase text-gray-700"
                    >
                      Mòbil *
                    </label>
                    <input
                      id="cal-booking-phone"
                      type="tel"
                      required
                      minLength={6}
                      maxLength={30}
                      autoComplete="tel"
                      value={bookingPhone}
                      onChange={(e) => setBookingPhone(e.target.value)}
                      placeholder="612 345 678"
                      className="w-full rounded-lg border-2 border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-red-600"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="cal-booking-postalCode"
                      className="mb-1 block text-xs font-bold uppercase text-gray-700"
                    >
                      Codi postal
                    </label>
                    <input
                      id="cal-booking-postalCode"
                      type="text"
                      maxLength={20}
                      autoComplete="postal-code"
                      value={bookingPostalCode}
                      onChange={(e) => setBookingPostalCode(e.target.value)}
                      placeholder="08500"
                      className="w-full rounded-lg border-2 border-gray-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cal-booking-city"
                      className="mb-1 block text-xs font-bold uppercase text-gray-700"
                    >
                      Població
                    </label>
                    <input
                      id="cal-booking-city"
                      type="text"
                      maxLength={100}
                      autoComplete="address-level2"
                      value={bookingCity}
                      onChange={(e) => setBookingCity(e.target.value)}
                      placeholder="Vic"
                      className="w-full rounded-lg border-2 border-gray-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cal-booking-province"
                      className="mb-1 block text-xs font-bold uppercase text-gray-700"
                    >
                      Província
                    </label>
                    <input
                      id="cal-booking-province"
                      type="text"
                      maxLength={100}
                      autoComplete="address-level1"
                      value={bookingProvince}
                      onChange={(e) => setBookingProvince(e.target.value)}
                      placeholder="Barcelona"
                      className="w-full rounded-lg border-2 border-gray-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                    />
                  </div>
                </div>

                <ConsentCheckboxes
                  idPrefix="cal-booking"
                  privacyAccepted={bookingPrivacyAccepted}
                  onPrivacyChange={setBookingPrivacyAccepted}
                  marketingOptIn={bookingMarketingOptIn}
                  onMarketingChange={setBookingMarketingOptIn}
                  theme="light"
                />

                {bookingStatus === "error" && (
                  <p role="alert" className="text-sm font-bold text-red-600">
                    {bookingErrorMsg || "Hi ha hagut un error en enviar la sol·licitud."}
                  </p>
                )}

                <button
                  disabled={bookingStatus === "loading"}
                  type="submit"
                  className="mt-2 w-full rounded-lg bg-gray-900 py-3.5 font-black uppercase text-white shadow transition-colors hover:bg-yellow-400 hover:text-red-700 disabled:opacity-60"
                >
                  {bookingStatus === "loading" ? "Enviant..." : "Confirmar Sol·licitud"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return <div id={sectionId}>{content}</div>;
  }

  return (
    <section id={sectionId} className="relative border-t-2 border-gray-200 bg-gray-100 py-20">
      {content}
    </section>
  );
}
