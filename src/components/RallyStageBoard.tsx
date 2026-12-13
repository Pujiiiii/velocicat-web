"use client";

import LaurelBadge from "./LaurelBadge";

export interface StageBoardItem {
  id: number;
  stage: string | null;
  position: number | null;
  category_position: number | null;
  time: string | null;
  gap: string | null;
  message: string | null;
  created_at: string;
  drivers?: { name: string } | null;
  rally_events?: { name: string } | null;
}

interface RallyStageBoardProps {
  items: StageBoardItem[];
  isLive?: boolean;
  compact?: boolean;
  eventName?: string;
}

export function isFinalStageLabel(stage?: string | null): boolean {
  return /classificaci[oó]\s*(?:final|provisional)|posici[oó]\s*final|^final\b|^resultats?\s*finals?/i.test(
    String(stage || "").trim()
  );
}

function extractStageOrder(stage?: string | null): number {
  const s = String(stage || "").trim();
  const m = s.match(/(?:TC|SS|TRAM|TRAMO|PE|MANGA|PUJADA|SUBIDA)\s*[-:]?\s*(\d+)/i);
  if (m) return Number.parseInt(m[1], 10);
  const leadingNum = s.match(/^(\d+)\b/);
  if (leadingNum) return Number.parseInt(leadingNum[1], 10);
  return -1;
}

function extractCategoryAndNote(message?: string | null): {
  categoryName: string | null;
  cleanNote: string | null;
} {
  const raw = String(message || "").trim();
  if (!raw) return { categoryName: null, cleanNote: null };

  const catMatch = raw.match(/(?:^|\s*[·|]\s*)categoria\s*:\s*([^·|]+?)(?=\s*(?:[·|]|$))/i);
  const categoryName = catMatch?.[1]?.trim() || null;

  let rest = raw;
  if (catMatch) {
    rest = rest.replace(catMatch[0], " ").replace(/^\s*[·|]+\s*|\s*[·|]+\s*$/g, "").trim();
  }

  if (
    !rest ||
    rest === "Temps registrat" ||
    /^(?:1r|2n|3r|4t|\d+è|P\d+)\s+al tram$/i.test(rest)
  ) {
    return { categoryName, cleanNote: null };
  }

  return { categoryName, cleanNote: rest };
}

function detectRetirementStatus(item: StageBoardItem): "dsq" | "dns" | "dnf" | null {
  const hay = `${item.stage || ""} ${item.message || ""}`;
  if (/\bdsq\b|desqualif|excl[oò]s/i.test(hay)) return "dsq";
  if (/\bdns\b|no pren la sortida/i.test(hay)) return "dns";
  if (/\bdnf\b|aband[oó]|retirat|avaria|sortida de carretera/i.test(hay)) return "dnf";
  return null;
}

interface StageGroup {
  key: string;
  title: string;
  order: number;
  isFinal: boolean;
  isProvisional: boolean;
  rows: StageBoardItem[];
}

export default function RallyStageBoard({
  items,
  isLive = false,
  compact = false,
  eventName,
}: RallyStageBoardProps) {
  if (!items.length) return null;

  // Agrupem per tram (TC1, TC2, ...) i un sol bloc unificat per a Resultats Finals / Classificació Provisional
  const groupMap = new Map<string, StageGroup>();

  for (const item of items) {
    const rawStage = String(item.stage || "Tram").trim();
    const isFinal = isFinalStageLabel(rawStage);
    const isProvisional = isFinal && /provisional/i.test(rawStage);

    const groupKey = isFinal ? "__FINAL__" : rawStage.toUpperCase();
    let group = groupMap.get(groupKey);
    if (!group) {
      group = {
        key: groupKey,
        title: isFinal
          ? isProvisional
            ? "Classificació Provisional"
            : "Posició final"
          : rawStage,
        order: isFinal ? 1_000_000 : extractStageOrder(rawStage),
        isFinal,
        isProvisional,
        rows: [],
      };
      groupMap.set(groupKey, group);
    } else if (isFinal && !isProvisional && group.isProvisional) {
      // Si algun pilot ja té Posició final, elevem el títol del bloc
      group.isProvisional = false;
      group.title = "Posició final";
    }

    // Evitem duplicar el mateix pilot dins del mateix bloc (mantenint el registre més recent)
    const driverKey = (item.drivers?.name || `row-${item.id}`).trim().toLowerCase();
    const existingIdx = group.rows.findIndex(
      (r) => (r.drivers?.name || `row-${r.id}`).trim().toLowerCase() === driverKey
    );
    if (existingIdx >= 0) {
      if (new Date(item.created_at).getTime() >= new Date(group.rows[existingIdx].created_at).getTime()) {
        group.rows[existingIdx] = item;
      }
    } else {
      group.rows.push(item);
    }
  }

  // Ordenem els blocs del més recent al més antic: Posició final -> TC10 -> TC9 -> ... -> TC1
  const sortedGroups = Array.from(groupMap.values()).sort((a, b) => {
    if (a.isFinal && !b.isFinal) return -1;
    if (!a.isFinal && b.isFinal) return 1;
    if (a.order !== b.order) return b.order - a.order;
    return b.title.localeCompare(a.title, "ca", { numeric: true, sensitivity: "base" });
  });

  // Ordenem els pilots dins de cada bloc: 1r -> 2n -> 3r -> ... -> retirats
  for (const group of sortedGroups) {
    group.rows.sort((a, b) => {
      const aRet = detectRetirementStatus(a);
      const bRet = detectRetirementStatus(b);
      if (aRet && !bRet) return 1;
      if (!aRet && bRet) return -1;

      const aPos = a.category_position ?? a.position ?? 9999;
      const bPos = b.category_position ?? b.position ?? 9999;
      if (aPos !== bPos) return aPos - bPos;

      return String(a.drivers?.name || "").localeCompare(String(b.drivers?.name || ""), "ca", {
        sensitivity: "base",
      });
    });
  }

  // Identifiquem l'últim tram cronometrat (ara és el primer no-final, a dalt de tot)
  const nonFinalGroups = sortedGroups.filter((g) => !g.isFinal);
  const latestTimedKey = nonFinalGroups.length > 0 ? nonFinalGroups[0].key : null;

  return (
    <div className={compact ? "space-y-4" : "space-y-5"}>
      {sortedGroups.map((group) => {
        const isLatestTimed = isLive && !group.isFinal && group.key === latestTimedKey;

        return (
          <div
            key={group.key}
            className={`overflow-hidden rounded-2xl border shadow-sm transition ${
              group.isFinal
                ? "border-yellow-400 bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white ring-2 ring-yellow-400/30"
                : isLive
                  ? "border-gray-200 bg-white"
                  : "border-gray-200 bg-white"
            }`}
          >
            {/* Capçalera del tram / Resultats Finals */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5 ${
                group.isFinal
                  ? "border-b border-yellow-400/30 bg-red-600/20"
                  : isLive
                    ? "border-b border-gray-800 bg-gray-950 text-white"
                    : "border-b border-gray-200 bg-gray-100 text-gray-900"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  className={`font-black uppercase tracking-wide ${
                    group.isFinal
                      ? "text-sm sm:text-base text-yellow-400"
                      : compact
                        ? "text-xs sm:text-sm"
                        : "text-sm sm:text-base"
                  }`}
                >
                  {group.isFinal ? `🏁 ${group.title}` : group.title}
                </h3>
                {isLatestTimed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-black uppercase text-white">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-yellow-300" />
                    Últim tram
                  </span>
                )}
              </div>

              <span
                className={`text-[11px] font-bold uppercase ${
                  group.isFinal
                    ? "text-yellow-200/90"
                    : isLive
                      ? "text-gray-400"
                      : "text-gray-500"
                }`}
              >
                {group.rows.length} {group.rows.length === 1 ? "pilot" : "pilots"}
              </span>
            </div>

            {/* Files de pilots dins d'aquest tram */}
            <div
              className={
                group.isFinal
                  ? "divide-y divide-white/10"
                  : "divide-y divide-gray-100"
              }
            >
              {group.rows.map((row) => {
                const pos = row.category_position ?? row.position;
                const retiredStatus = detectRetirementStatus(row);
                const isPodium = !retiredStatus && (pos === 1 || pos === 2 || pos === 3);
                const resolvedEventName = eventName || row.rally_events?.name || "";
                const { categoryName, cleanNote } = extractCategoryAndNote(row.message);

                return (
                  <div
                    key={row.id}
                    className={`flex flex-wrap items-center justify-between gap-3 ${
                      compact ? "px-4 py-3" : "px-4 py-3.5 sm:px-5"
                    } ${group.isFinal ? "hover:bg-white/[0.03]" : "hover:bg-gray-50/80"} transition`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Medalla oficial (1r, 2n, 3r) o indicador compacte en trams */}
                      {isPodium ? (
                        <LaurelBadge position={pos} size={group.isFinal ? "sm" : "xs"} />
                      ) : retiredStatus ? (
                        <span className="inline-flex h-7 min-w-[2.5rem] items-center justify-center rounded-md bg-red-600 px-2 text-[10px] font-black uppercase text-white">
                          {retiredStatus.toUpperCase()}
                        </span>
                      ) : pos != null ? (
                        <span
                          className={`inline-flex h-7 min-w-[2.25rem] items-center justify-center rounded-md px-2 text-xs font-black ${
                            group.isFinal
                              ? "bg-white/15 text-yellow-300"
                              : "bg-gray-900 text-yellow-400"
                          }`}
                        >
                          P{pos}
                        </span>
                      ) : (
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-black ${
                            group.isFinal
                              ? "bg-white/10 text-gray-300"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          ·
                        </span>
                      )}

                      <div className="min-w-0">
                        <p
                          className={`font-black leading-tight ${
                            group.isFinal
                              ? "text-sm sm:text-base text-white"
                              : "text-sm sm:text-base text-gray-950"
                          }`}
                        >
                          {row.drivers?.name || "VelociCAT"}
                        </p>

                        {/* Nom de l'esdeveniment (en Posició final) + Categoria */}
                        {((group.isFinal && resolvedEventName) || categoryName) && (
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                            {group.isFinal && resolvedEventName && (
                              <span className="text-xs font-bold text-yellow-300">
                                {resolvedEventName}
                              </span>
                            )}
                            {categoryName && (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide ${
                                  group.isFinal
                                    ? "bg-white/15 text-yellow-200"
                                    : "bg-gray-100 text-gray-700"
                                }`}
                              >
                                {categoryName}
                              </span>
                            )}
                          </div>
                        )}

                        {retiredStatus && cleanNote ? (
                          <p className="mt-0.5 text-xs font-medium text-red-300">
                            {cleanNote}
                          </p>
                        ) : !group.isFinal && cleanNote ? (
                          <p className="mt-0.5 text-xs text-gray-500">{cleanNote}</p>
                        ) : null}
                      </div>
                    </div>

                    {/* Temps i diferència */}
                    {(row.time || row.gap) && (
                      <div className="flex items-center gap-2.5 text-right shrink-0">
                        {row.time && (
                          <span
                            className={`font-mono ${
                              group.isFinal
                                ? "text-xs font-bold text-gray-400"
                                : "text-sm sm:text-base font-black text-gray-950"
                            }`}
                          >
                            ⏱️ {row.time}
                          </span>
                        )}
                        {row.gap && (
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold ${
                              row.gap === "Líder"
                                ? group.isFinal
                                  ? "bg-yellow-400/20 text-yellow-300"
                                  : "bg-yellow-100 text-amber-900"
                                : group.isFinal
                                  ? "bg-white/10 text-gray-300"
                                  : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {row.gap}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
