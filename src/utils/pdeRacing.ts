/**
 * Extractor natiu per a PDE-RACING (https://www.pde-racing.com).
 *
 * La portada (home.php) carrega les dades dinàmicament via jQuery AJAX contra:
 *  - ralli/p1.php?id=<ID>&id_trofeu=0         (títol, llista de trofeus/categories i llista de trams)
 *  - ralli/general.php?id=<ID>&id_trofeu=<T>  (classificació completa + taula de RETIRATS)
 *  - ralli/resultats.php?id=<ID>&id_trofeu=<T>&tram=<N> (temps i posicions per tram)
 *  - ralli/autoritzats.php?id=<ID>&id_trofeu=0 (llista d'inscrits abans d'iniciar-se els trams)
 */

const PDE_BASE = "https://www.pde-racing.com";
const FETCH_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "ca,es-ES;q=0.9,es;q=0.8,en;q=0.7",
};

export interface PdeCatalogEvent {
  id: number;
  type: string; // "R" (Rally/RallySprint), "M" (Muntanya/Tram), etc.
  date: string;
  title: string;
  subtitle: string;
  organizer: string;
  isFeatured?: boolean;
}

export interface PdeTrophy {
  id: number;
  name: string;
}

export interface PdeStageMeta {
  num: number;
  name: string;
  status: string;
  hasResults: boolean;
  isFinished: boolean;
}

export interface PdeEventMeta {
  eventId: number;
  title: string;
  dateText: string;
  championship: string;
  trophies: PdeTrophy[];
  stages: PdeStageMeta[];
}

export interface PdeExtractedStage {
  driverId?: number | null;
  driverName?: string;
  stage: string;
  time: string | null;
  gap: string | null;
  position: number | null;
  category_position: number | null;
  category_name: string | null;
  entry_type: "stage" | "final";
  message: string | null;
  status: "finished" | "dnf" | "dsq" | "dns";
}

export interface PdeDriverExtractionItem {
  driverId: number | null;
  driverName: string;
  selectedCategoryMode: string;
  selectedCategoryName: string;
  driverFullName: string | null;
  copilotName: string | null;
  carModel: string | null;
  enrolledOnly: boolean;
  stages: PdeExtractedStage[];
  note?: string;
}

export interface PdeMultiExtractionResult {
  eventId: number;
  eventTitle: string;
  dateText: string;
  championship: string;
  trophies: PdeTrophy[];
  drivers: PdeDriverExtractionItem[];
  stages: PdeExtractedStage[];
}

export interface PdeDetectedDriverEntry {
  matchedDriverId: number | null;
  matchedDriverName: string | null;
  pilotName: string;
  copilotName: string | null;
  carModel: string | null;
  competitor: string | null;
  isVelocicatTeam: boolean;
}

interface ParsedGeneralRow {
  pos: number | null;
  raceEntryKey: number;
  copCodes: string;
  pilotName: string;
  copilotName: string;
  carModel: string;
  competitor: string;
  groupName: string;
  groupPos: number | null;
  className: string;
  classPos: number | null;
  penalty: string | null;
  time: string | null;
  gapFirst: string | null;
}

interface ParsedRetiredRow {
  raceEntryKey: number;
  copCodes: string;
  pilotName: string;
  copilotName: string;
  carModel: string;
  competitor: string;
  control: string;
  reason: string;
  status: "dnf" | "dsq" | "dns";
}

interface ParsedStageRow {
  pos: number | null;
  raceEntryKey: number;
  copCodes: string;
  pilotName: string;
  copilotName: string;
  carModel: string;
  time: string | null;
  gapFirst: string | null;
  groupName: string;
  groupPos: number | null;
  className: string;
  classPos: number | null;
}

export function isPdeRacingUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    return host === "pde-racing.com" || host === "www.pde-racing.com" || host.endsWith(".pde-racing.com");
  } catch {
    return false;
  }
}

export function parsePdeRacingUrl(rawUrl: string): {
  eventId: number | null;
  trophyId: number | null;
  stageNum: number | null;
} {
  try {
    const parsed = new URL(rawUrl.trim());
    const idParam = parsed.searchParams.get("id") || parsed.searchParams.get("codi");
    const trofeuParam = parsed.searchParams.get("id_trofeu");
    const tramParam = parsed.searchParams.get("tram");

    const toPosInt = (v: string | null) => {
      if (!v) return null;
      const n = Number.parseInt(v, 10);
      return Number.isInteger(n) && n > 0 ? n : null;
    };

    return {
      eventId: toPosInt(idParam),
      trophyId: toPosInt(trofeuParam),
      stageNum: toPosInt(tramParam),
    };
  } catch {
    return { eventId: null, trophyId: null, stageNum: null };
  }
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;|&#x27;/gi, "'")
    .replace(/&aacute;/g, "á")
    .replace(/&eacute;/g, "é")
    .replace(/&iacute;/g, "í")
    .replace(/&oacute;/g, "ó")
    .replace(/&uacute;/g, "ú")
    .replace(/&agrave;/g, "à")
    .replace(/&egrave;/g, "è")
    .replace(/&igrave;/g, "ì")
    .replace(/&ograve;/g, "ò")
    .replace(/&ugrave;/g, "ù")
    .replace(/&ntilde;/g, "ñ")
    .replace(/&ccedil;/g, "ç")
    .replace(/&Aacute;/g, "Á")
    .replace(/&Eacute;/g, "É")
    .replace(/&Iacute;/g, "Í")
    .replace(/&Oacute;/g, "Ó")
    .replace(/&Uacute;/g, "Ú")
    .replace(/&Agrave;/g, "À")
    .replace(/&Egrave;/g, "È")
    .replace(/&Ograve;/g, "Ò")
    .replace(/&Ntilde;/g, "Ñ")
    .replace(/&Ccedil;/g, "Ç")
    .replace(/&ordm;/g, "º")
    .replace(/&ordf;/g, "ª")
    .replace(/&middot;/g, "·")
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)));
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function splitLinesFromHtml(html: string): string[] {
  return html
    .split(/<br\s*\/?>/i)
    .map((part) => stripTags(part))
    .filter(Boolean);
}

function normalizePersonText(value: string): string {
  return value
    .replace(/_/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toTitleCaseName(raw: string): string {
  const cleaned = raw.replace(/_/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  return cleaned
    .split(" ")
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1).toLowerCase() : ""))
    .join(" ");
}

function formatOrdinalCa(pos: number): string {
  if (pos === 1) return "1r";
  if (pos === 2) return "2n";
  if (pos === 3) return "3r";
  if (pos === 4) return "4t";
  return `${pos}è`;
}

/**
 * Converteix temps de PDE-Racing (ex: 7'37"4, 49'58"2, 1h02'15"3, 12"0) a format net (7:37.4, 49:58.2, 1:02:15.3, 12.0s).
 */
export function normalizePdeTime(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = raw.trim();
  if (!s || s === "--" || s === "---") return null;

  const hms = s.match(/^([+-]?)(\d{1,2})\s*[h:]\s*(\d{1,2})['’](\d{2})["”'.,](\d{1,3})$/i);
  if (hms) {
    return `${hms[1]}${hms[2]}:${hms[3].padStart(2, "0")}:${hms[4]}.${hms[5]}`;
  }

  const ms = s.match(/^([+-]?)(\d{1,3})['’](\d{2})["”'.,](\d{1,3})$/);
  if (ms) {
    return `${ms[1]}${ms[2]}:${ms[3]}.${ms[4]}`;
  }

  const secOnly = s.match(/^([+-]?)(\d{1,2})["”'.,](\d{1,3})$/);
  if (secOnly) {
    return `${secOnly[1]}${secOnly[2]}.${secOnly[3]}s`;
  }

  return s.replace(/['’]/g, ":").replace(/["”]/g, ".");
}

function normalizePdeGap(raw: string | null | undefined, isLeader: boolean): string | null {
  if (isLeader) return "Líder";
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "--" || /k\/h/i.test(trimmed)) return null;

  const firstPart = trimmed.split("/")[0]?.trim() || "";
  if (!firstPart || firstPart === "--") return null;

  const normalized = normalizePdeTime(firstPart);
  if (!normalized) return null;
  return normalized.startsWith("+") ? normalized : `+${normalized}`;
}

function parseNormalizedTimeToTenths(timeStr: string | null | undefined): number | null {
  if (!timeStr) return null;
  const hms = timeStr.match(/^(\d+):(\d{2}):(\d{2})\.(\d+)$/);
  if (hms) {
    const frac = Math.round(Number(`0.${hms[4]}`) * 10);
    return (Number(hms[1]) * 3600 + Number(hms[2]) * 60 + Number(hms[3])) * 10 + frac;
  }
  const ms = timeStr.match(/^(\d+):(\d{2})\.(\d+)$/);
  if (ms) {
    const frac = Math.round(Number(`0.${ms[3]}`) * 10);
    return (Number(ms[1]) * 60 + Number(ms[2])) * 10 + frac;
  }
  const s = timeStr.match(/^(\d+)\.(\d+)s?$/);
  if (s) {
    const frac = Math.round(Number(`0.${s[2]}`) * 10);
    return Number(s[1]) * 10 + frac;
  }
  return null;
}

function formatTenthsAsGap(diffTenths: number): string {
  if (diffTenths <= 0) return "Líder";
  const totalSec = Math.floor(diffTenths / 10);
  const tenths = diffTenths % 10;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins > 0) {
    return `+${mins}:${String(secs).padStart(2, "0")}.${tenths}`;
  }
  return `+${secs}.${tenths}s`;
}

function computeCategoryGap(
  driverTime: string | null,
  catPos: number | null,
  leaderTime: string | null
): string | null {
  if (catPos === 1) return "Líder";
  const dt = parseNormalizedTimeToTenths(driverTime);
  const lt = parseNormalizedTimeToTenths(leaderTime);
  if (dt != null && lt != null && dt >= lt) {
    return formatTenthsAsGap(dt - lt);
  }
  return null;
}

async function fetchPdeHtml(pathOrUrl: string, timeoutMs = 10000): Promise<string> {
  const targetUrl = pathOrUrl.startsWith("http")
    ? pathOrUrl
    : `${PDE_BASE}/${pathOrUrl.replace(/^\/+/, "")}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(targetUrl, {
      signal: controller.signal,
      headers: FETCH_HEADERS,
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) {
      throw new Error(`PDE-Racing ha respost amb HTTP ${res.status} (${pathOrUrl})`);
    }
    return await res.text();
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

function parseCatalogEntriesFromHtml(html: string): PdeCatalogEvent[] {
  const results: PdeCatalogEvent[] = [];
  const seen = new Set<number>();
  const articleRegex = /<article\s+class=['"]holder_news['"][^>]*>([\s\S]*?)<\/article>/gi;

  let match: RegExpExecArray | null;
  while ((match = articleRegex.exec(html)) !== null) {
    const block = match[1];
    const onclickMatch = block.match(/loadIframe\(\s*['"]?(\d+)['"]?\s*,\s*['"]([A-Z]+)['"]/i);
    if (!onclickMatch) continue;

    const id = Number.parseInt(onclickMatch[1], 10);
    const type = onclickMatch[2].toUpperCase();
    if (!Number.isInteger(id) || seen.has(id)) continue;
    seen.add(id);

    const dateMatch = block.match(/<span\s+class=['"]fonsdata['"][^>]*>([\s\S]*?)<\/span>/i);
    const titleMatch = block.match(/<strong[^>]*>([\s\S]*?)<\/strong>/i);
    const linkMatch = block.match(/<a\s+class=['"]llista['"][^>]*>([\s\S]*?)<\/a>/i);
    const afterLink = block.split(/<\/a>/i)[1] || "";

    const title = titleMatch ? stripTags(titleMatch[1]) : stripTags(linkMatch?.[1] || `Prova #${id}`);
    let subtitle = "";
    if (linkMatch) {
      const linkWithoutStrong = linkMatch[1].replace(/<strong[^>]*>[\s\S]*?<\/strong>/i, "");
      subtitle = stripTags(linkWithoutStrong);
    }

    results.push({
      id,
      type,
      date: dateMatch ? stripTags(dateMatch[1]) : "",
      title,
      subtitle,
      organizer: stripTags(afterLink),
    });
  }

  return results;
}

export async function fetchPdeRacingCatalog(): Promise<{
  featuredEventId: number | null;
  events: PdeCatalogEvent[];
}> {
  const [homeHtml, ralliesHtml] = await Promise.all([
    fetchPdeHtml("home.php"),
    fetchPdeHtml("home.php?t=5").catch(() => ""),
  ]);

  const featuredMatch = homeHtml.match(/loadIframe\(\s*['"](\d+)['"]\s*,\s*['"]([A-Z]+)['"]/i);
  const featuredEventId =
    featuredMatch && featuredMatch[2].toUpperCase() === "R"
      ? Number.parseInt(featuredMatch[1], 10)
      : null;

  const combined = [...parseCatalogEntriesFromHtml(ralliesHtml), ...parseCatalogEntriesFromHtml(homeHtml)];
  const deduped: PdeCatalogEvent[] = [];
  const seen = new Set<number>();

  for (const ev of combined) {
    if (ev.type !== "R") continue;
    if (seen.has(ev.id)) continue;
    seen.add(ev.id);
    deduped.push({
      ...ev,
      isFeatured: featuredEventId === ev.id,
    });
  }

  deduped.sort((a, b) => {
    if (a.isFeatured && !b.isFeatured) return -1;
    if (!a.isFeatured && b.isFeatured) return 1;
    return 0;
  });

  return {
    featuredEventId,
    events: deduped.slice(0, 40),
  };
}

export function matchBestPdeCatalogEvent(
  events: PdeCatalogEvent[],
  featuredEventId: number | null,
  rallyName?: string
): PdeCatalogEvent | null {
  if (events.length === 0) return null;

  if (rallyName && rallyName.trim()) {
    const baseName = rallyName.split("·")[0].trim();
    const stopWords = new Set([
      "rally",
      "ralli",
      "rallye",
      "rallysprint",
      "rallisprint",
      "trofeu",
      "campionat",
      "catalunya",
      "copa",
      "del",
      "dels",
      "les",
      "amb",
      "per",
      "ccrt",
      "ccr",
      "rls",
      "prm",
      "sbs",
    ]);
    const tokens = normalizePersonText(baseName)
      .split(" ")
      .filter((t) => t.length >= 3 && !/^\d+$/.test(t) && !stopWords.has(t));

    if (tokens.length > 0) {
      let best: { ev: PdeCatalogEvent; score: number } | null = null;
      for (const ev of events) {
        const hay = normalizePersonText(`${ev.title} ${ev.subtitle}`);
        let score = 0;
        for (const tok of tokens) {
          if (hay.includes(tok)) score += tok.length;
        }
        if (score > 0 && !/\bsbs\b/i.test(ev.title)) score += 1;
        if (score > 0 && (!best || score > best.score)) {
          best = { ev, score };
        }
      }
      if (best && best.score >= 4) {
        return best.ev;
      }
    }
  }

  if (featuredEventId) {
    const featured = events.find((e) => e.id === featuredEventId);
    if (featured) return featured;
  }

  return events[0];
}

function parseTrophiesFromHtml(html: string): PdeTrophy[] {
  const trophies: PdeTrophy[] = [];
  const seen = new Set<number>();

  const patterns = [
    /refrescar\(\s*\d+\s*,\s*['"][^'"]*['"]\s*,\s*(\d+)\s*\)\s*;?\s*['"]?>([\s\S]*?)<\/a>/gi,
    /id_trofeu=(\d+)[^>]*>([\s\S]*?)<\/a>/gi,
  ];

  for (const regex of patterns) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(html)) !== null) {
      const id = Number.parseInt(m[1], 10);
      const name = stripTags(m[2]);
      if (!Number.isInteger(id) || id <= 0 || !name || seen.has(id)) continue;
      if (/^(scratx|resultat scratx|inscrits|retirats|temps tram|classificaci)/i.test(name)) continue;
      seen.add(id);
      trophies.push({ id, name });
    }
  }

  return trophies;
}

function parseStagesFromP1Html(html: string): PdeStageMeta[] {
  const stages: PdeStageMeta[] = [];
  const seen = new Set<number>();

  const tableMatch = html.match(/<table\s+class=['"]tbl-home['"][^>]*>([\s\S]*?)<\/table>/i);
  if (!tableMatch) return stages;

  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let m: RegExpExecArray | null;
  while ((m = rowRegex.exec(tableMatch[1])) !== null) {
    const rowHtml = m[1];
    if (/Parc d'Assist|Trams cronometrats|nom-dia/i.test(rowHtml)) continue;

    const cells = Array.from(rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)).map((c) => c[1]);
    if (cells.length < 3) continue;

    const tramLinkMatch = rowHtml.match(/resultats\.php\?[^"']*tram=(\d+)/i);
    const numText = stripTags(cells[1]);
    const parsedNum = tramLinkMatch
      ? Number.parseInt(tramLinkMatch[1], 10)
      : Number.parseInt(numText, 10);

    if (!Number.isInteger(parsedNum) || parsedNum <= 0 || seen.has(parsedNum)) continue;
    seen.add(parsedNum);

    const rawName = stripTags(cells[2]);
    const cleanName = rawName.replace(/\s*\([^)]*km[^)]*\)/i, "").trim() || `TC${parsedNum}`;
    const statusText = cells[5] ? stripTags(cells[5]) : "";
    const isFinished = /finalitzat|finalizado/i.test(statusText);

    stages.push({
      num: parsedNum,
      name: cleanName,
      status: statusText || (tramLinkMatch ? "En curs" : "Pendent"),
      hasResults: Boolean(tramLinkMatch),
      isFinished,
    });
  }

  return stages.sort((a, b) => a.num - b.num);
}

export async function fetchPdeRacingEventMeta(eventId: number): Promise<PdeEventMeta> {
  const p1Html = await fetchPdeHtml(`ralli/p1.php?id=${eventId}&id_trofeu=0&perany=0&r=120`);

  const titleMatch = p1Html.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
  const pMatch = p1Html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  const spans = pMatch ? Array.from(pMatch[1].matchAll(/<span[^>]*>([\s\S]*?)<\/span>/gi)).map((s) => stripTags(s[1])) : [];

  return {
    eventId,
    title: titleMatch ? stripTags(titleMatch[1]) : `Prova PDE-Racing #${eventId}`,
    dateText: spans[0] || "",
    championship: spans[1] || "",
    trophies: parseTrophiesFromHtml(p1Html),
    stages: parseStagesFromP1Html(p1Html),
  };
}

function parseGroupOrClassCell(cellHtml: string): { label: string; pos: number | null } {
  const rawInner = cellHtml.replace(/^[\s\S]*?<div[^>]*>/i, "").replace(/<\/div>[\s\S]*$/i, "");
  const parts = rawInner.split(/<br\s*\/?>/i).map((p) => stripTags(p));
  if (parts.length >= 2) {
    const label = parts[0] || "";
    const pos = Number.parseInt(parts[1], 10);
    return { label, pos: Number.isInteger(pos) && pos > 0 ? pos : null };
  }
  const single = stripTags(cellHtml);
  return { label: single, pos: null };
}

function parseGeneralAndRetiredHtml(html: string): {
  classified: ParsedGeneralRow[];
  retired: ParsedRetiredRow[];
} {
  const classified: ParsedGeneralRow[] = [];
  const retired: ParsedRetiredRow[] = [];

  const retiredSplitIdx = html.search(/RETIRATS\s*<\/strong>/i);
  const mainHtml = retiredSplitIdx >= 0 ? html.slice(0, retiredSplitIdx) : html;
  const retiredHtml = retiredSplitIdx >= 0 ? html.slice(retiredSplitIdx) : "";

  const rowRegex = /<tr\s+class=['"]?canvi-tr['"]?[^>]*>([\s\S]*?)<\/tr>/gi;

  let m: RegExpExecArray | null;
  while ((m = rowRegex.exec(mainHtml)) !== null) {
    const rowHtml = m[1];
    const cells = Array.from(rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)).map((c) => c[1]);
    if (cells.length < 11) continue;

    const posNum = Number.parseInt(stripTags(cells[0]), 10);
    const entryMatch = cells[2].match(/class=['"]?t-num['"]?[^>]*>(\d+)/i);
    const raceEntryKey = entryMatch
      ? Number.parseInt(entryMatch[1], 10)
      : Number.parseInt(stripTags(cells[2]), 10);
    if (!Number.isInteger(raceEntryKey)) continue;

    const copCodes = stripTags(cells[3]);
    const names = splitLinesFromHtml(cells[5]);
    const pilotName = names[0] || "";
    const copilotName = names[1] || "";

    const carMatch = cells[6].match(/class=['"]?t-equ['"]?[^>]*>([\s\S]*?)<\/div>/i);
    const compMatch = cells[6].match(/class=['"]?t-mar['"]?[^>]*>([\s\S]*?)<\/div>/i);

    const grp = parseGroupOrClassCell(cells[7]);
    const cls = parseGroupOrClassCell(cells[8]);
    const penalty = stripTags(cells[9]) || null;
    const rawTime = stripTags(cells[10]);
    const rawGap = cells[11] ? stripTags(cells[11]) : "";

    classified.push({
      pos: Number.isInteger(posNum) && posNum > 0 ? posNum : null,
      raceEntryKey,
      copCodes,
      pilotName,
      copilotName,
      carModel: carMatch ? stripTags(carMatch[1]) : stripTags(cells[6]),
      competitor: compMatch ? stripTags(compMatch[1]) : "",
      groupName: grp.label,
      groupPos: grp.pos,
      className: cls.label,
      classPos: cls.pos,
      penalty,
      time: normalizePdeTime(rawTime),
      gapFirst: normalizePdeGap(rawGap, posNum === 1),
    });
  }

  if (retiredHtml) {
    const retRowRegex = /<tr\s+class=['"]?canvi-tr['"]?[^>]*>([\s\S]*?)<\/tr>/gi;
    while ((m = retRowRegex.exec(retiredHtml)) !== null) {
      const cells = Array.from(m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)).map((c) => c[1]);
      if (cells.length < 9) continue;

      const raceEntryKey = Number.parseInt(stripTags(cells[0]), 10);
      if (!Number.isInteger(raceEntryKey)) continue;

      const copCodes = stripTags(cells[2]);
      const names = splitLinesFromHtml(cells[3]);
      const carMatch = cells[4].match(/class=['"]?t-equ['"]?[^>]*>([\s\S]*?)<\/div>/i);
      const compMatch = cells[4].match(/class=['"]?t-mar['"]?[^>]*>([\s\S]*?)<\/div>/i);
      const control = stripTags(cells[7]);
      const reason = stripTags(cells[8]);

      let status: "dnf" | "dsq" | "dns" = "dnf";
      if (/desqualif|excl/i.test(reason)) status = "dsq";
      else if (/no pren la sortida|no toma la salida|dns/i.test(reason)) status = "dns";

      retired.push({
        raceEntryKey,
        copCodes,
        pilotName: names[0] || "",
        copilotName: names[1] || "",
        carModel: carMatch ? stripTags(carMatch[1]) : stripTags(cells[4]),
        competitor: compMatch ? stripTags(compMatch[1]) : "",
        control,
        reason,
        status,
      });
    }
  }

  return { classified, retired };
}

function parseAutoritzatsHtml(html: string): Array<{
  raceEntryKey: number;
  copCodes: string;
  pilotName: string;
  copilotName: string;
  carModel: string;
  competitor: string;
  groupName: string;
  className: string;
}> {
  const entries: Array<{
    raceEntryKey: number;
    copCodes: string;
    pilotName: string;
    copilotName: string;
    carModel: string;
    competitor: string;
    groupName: string;
    className: string;
  }> = [];

  const rowRegex = /<tr\s+class=['"]?canvi-tr['"]?[^>]*>([\s\S]*?)<\/tr>/gi;
  let m: RegExpExecArray | null;
  while ((m = rowRegex.exec(html)) !== null) {
    const cells = Array.from(m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)).map((c) => c[1]);
    if (cells.length < 7) continue;

    const raceEntryKey = Number.parseInt(stripTags(cells[0]), 10);
    if (!Number.isInteger(raceEntryKey)) continue;

    const copCodes = `${stripTags(cells[1])} ${stripTags(cells[2])}`.trim();
    const names = splitLinesFromHtml(cells[3]);
    const carMatch = cells[4].match(/class=['"]?t-mar['"]?[^>]*>([\s\S]*?)<\/div>/i);
    const compMatch = cells[4].match(/class=['"]?t-equ['"]?[^>]*>([\s\S]*?)<\/div>/i);

    entries.push({
      raceEntryKey,
      copCodes,
      pilotName: names[0] || "",
      copilotName: names[1] || "",
      carModel: carMatch ? stripTags(carMatch[1]) : stripTags(cells[4]),
      competitor: compMatch ? stripTags(compMatch[1]) : "",
      groupName: stripTags(cells[5]),
      className: stripTags(cells[6]),
    });
  }

  return entries;
}

function parseStageResultsHtml(html: string): {
  stageTitle: string;
  stageRows: ParsedStageRow[];
} {
  const titleMatch = html.match(/<div\s+class=['"]titol-tram['"][^>]*>([\s\S]*?)<\/div>/i);
  const stageTitle = titleMatch ? stripTags(titleMatch[1]) : "";

  const leftSplit = html.split(/class=['"]contenidor-dreta['"]/i)[0] || html;
  const leftStart = leftSplit.search(/class=['"]contenidor-esquerra['"]/i);
  const stageSection = leftStart >= 0 ? leftSplit.slice(leftStart) : leftSplit;

  const stageRows: ParsedStageRow[] = [];
  const rowRegex = /<tr\s+class=['"]?canvi-tr['"]?[^>]*>([\s\S]*?)<\/tr>/gi;
  let m: RegExpExecArray | null;

  while ((m = rowRegex.exec(stageSection)) !== null) {
    const rowHtml = m[1];
    const rawCells = rowHtml.split(/<td\b[^>]*>/i).slice(1);
    if (rawCells.length < 7) continue;

    const cleanCell = (c: string) => c.replace(/<\/td>\s*$/i, "");

    const posNum = Number.parseInt(stripTags(cleanCell(rawCells[0])), 10);
    const raceEntryKey = Number.parseInt(stripTags(cleanCell(rawCells[1])), 10);
    if (!Number.isInteger(raceEntryKey)) continue;

    const copCodes = stripTags(cleanCell(rawCells[2]));
    const eqCell = cleanCell(rawCells[3]);
    const namesBlock = eqCell.match(/class=['"]?t-equ['"]?[^>]*>([\s\S]*?)<\/div>/i)?.[1] || eqCell;
    const names = splitLinesFromHtml(namesBlock);
    const carModel = stripTags(eqCell.match(/class=['"]?t-mar['"]?[^>]*>([\s\S]*?)<\/div>/i)?.[1] || "");

    const timeCell = cleanCell(rawCells[4]);
    const rawTime = stripTags(timeCell.match(/class=['"]?t-tem['"]?[^>]*>([\s\S]*?)<\/div>/i)?.[1] || "");
    const rawDif = stripTags(timeCell.match(/class=['"]?t-dif['"]?[^>]*>([\s\S]*?)<\/div>/i)?.[1] || "");

    const parseStageClas = (cell: string): { label: string; pos: number | null } => {
      const parts = cleanCell(cell)
        .split(/<br\s*\/?>/i)
        .map((p) => stripTags(p));
      const label = parts[0] || "";
      const pos = parts[1] ? Number.parseInt(parts[1], 10) : NaN;
      return { label, pos: Number.isInteger(pos) && pos > 0 ? pos : null };
    };

    const grp = parseStageClas(rawCells[5]);
    const cls = parseStageClas(rawCells[6]);

    stageRows.push({
      pos: Number.isInteger(posNum) && posNum > 0 ? posNum : null,
      raceEntryKey,
      copCodes,
      pilotName: names[0] || "",
      copilotName: names[1] || "",
      carModel,
      time: normalizePdeTime(rawTime),
      gapFirst: normalizePdeGap(rawDif, posNum === 1),
      groupName: grp.label,
      groupPos: grp.pos,
      className: cls.label,
      classPos: cls.pos,
    });
  }

  return { stageTitle, stageRows };
}

function matchesDriverTarget(
  candidate: { pilotName: string; copilotName: string },
  driverName?: string
): number {
  if (!driverName || !driverName.trim()) return 0;

  const normQuery = normalizePersonText(driverName);
  const queryTokens = normQuery.split(" ").filter((t) => t.length >= 2);
  if (queryTokens.length === 0) return 0;

  const scoreAgainst = (fullName: string, isPrimaryPilot: boolean): number => {
    const norm = normalizePersonText(fullName);
    if (!norm) return 0;

    // 1. Coincidència exacta completa (normalitzada sense accents ni guions baixos)
    if (norm === normQuery) {
      return isPrimaryPilot ? 600 : 500;
    }

    const words = norm.split(" ").filter((w) => w.length >= 2);
    // Exigim com a mínim nom + cognom (2 paraules) a tots dos costats per evitar falsos positius per cognom sol
    if (words.length < 2 || queryTokens.length < 2) {
      return 0;
    }

    // 2. Totes les paraules del nom buscat apareixen exactament senceres dins la mateixa persona
    //    (ex: "Laura Banus" -> "LAURA_TATIANA BANUS" o "Laura_tatiana BANUS GARCIA")
    if (queryTokens.every((qt) => words.includes(qt))) {
      return isPrimaryPilot ? 550 : 450;
    }

    // 3. Totes les paraules del candidat de cronometratge (nom + 1r cognom) apareixen dins del nom buscat
    //    (ex: timing_name="Francisco Garcia Edo" -> "FRANCISCO GARCIA" a general.php)
    if (words.every((w) => queryTokens.includes(w))) {
      return isPrimaryPilot ? 520 : 420;
    }

    // Mai coincidència parcial ni només per cognom!
    return 0;
  };

  return Math.max(scoreAgainst(candidate.pilotName, true), scoreAgainst(candidate.copilotName, false));
}

function autoPickTrophyForDriver(
  copCodes: string,
  trophies: PdeTrophy[],
  className: string,
  classPos: number | null
): { mode: string; trophyId: number | null; categoryName: string } {
  const upper = copCodes.toUpperCase();
  const findTrophy = (regex: RegExp) => trophies.find((t) => regex.test(t.name));

  if (/\bPRM\b/.test(upper)) {
    const t = findTrophy(/promoci/i);
    if (t) return { mode: String(t.id), trophyId: t.id, categoryName: t.name };
  }

  if (/\bJR\b/.test(upper)) {
    const t = findTrophy(/junior/i);
    if (t) return { mode: String(t.id), trophyId: t.id, categoryName: t.name };
  }

  const cupRules: Array<[RegExp, RegExp]> = [
    [/\bVR\b|\bRACC\b/, /volant\s+racc/i],
    [/\bKUM\b/, /kumho/i],
    [/\bCL\b/, /classic/i],
    [/\bE1\b|\bE2\b/, /e1\s*\/\s*e2|open\s+e1/i],
    [/\bSBS\b/, /sbs/i],
    [/\bSAX\b/, /saxo/i],
    [/\bMI\b/, /michelin/i],
  ];
  for (const [codeRx, nameRx] of cupRules) {
    if (codeRx.test(upper)) {
      const t = findTrophy(nameRx);
      if (t) return { mode: String(t.id), trophyId: t.id, categoryName: t.name };
    }
  }

  if (className && classPos != null) {
    return {
      mode: "class",
      trophyId: null,
      categoryName: `Classe ${className}`,
    };
  }

  const tractionRules: Array<[RegExp, RegExp]> = [
    [/\b2FWD\b/, /2fwd/i],
    [/\b2RWD\b/, /2rwd/i],
    [/\b4RM\b/, /4rm/i],
  ];
  for (const [codeRx, nameRx] of tractionRules) {
    if (codeRx.test(upper)) {
      const t = findTrophy(nameRx);
      if (t) return { mode: String(t.id), trophyId: t.id, categoryName: t.name };
    }
  }

  return {
    mode: "class",
    trophyId: null,
    categoryName: className ? `Classe ${className}` : "",
  };
}

/**
 * Detecta automàticament quins pilots de VelociCAT participen en una prova de PDE-Racing
 * (creuant tant els pilots de la nostra BD com el camp Concursant = VELOCICAT).
 */
export async function detectPdeRacingVelocicatDrivers(
  eventId: number,
  knownDrivers: Array<{ id: number; name: string; timingName?: string | null }>
): Promise<{
  eventId: number;
  eventTitle: string;
  matchedDriverIds: number[];
  detectedEntries: PdeDetectedDriverEntry[];
}> {
  const [meta, generalHtml, authHtml] = await Promise.all([
    fetchPdeRacingEventMeta(eventId),
    fetchPdeHtml(`ralli/general.php?id=${eventId}&id_trofeu=0`).catch(() => ""),
    fetchPdeHtml(`ralli/autoritzats.php?id=${eventId}&id_trofeu=0`).catch(() => ""),
  ]);

  const { classified, retired } = parseGeneralAndRetiredHtml(generalHtml);
  const enrolled = parseAutoritzatsHtml(authHtml);

  // Consolidem tots els participants de la prova sense duplicar per equip
  const allCrewsMap = new Map<
    number,
    { pilotName: string; copilotName: string; carModel: string; competitor: string }
  >();

  for (const row of enrolled) {
    allCrewsMap.set(row.raceEntryKey, {
      pilotName: row.pilotName,
      copilotName: row.copilotName,
      carModel: row.carModel,
      competitor: row.competitor,
    });
  }
  for (const row of [...classified, ...retired]) {
    allCrewsMap.set(row.raceEntryKey, {
      pilotName: row.pilotName,
      copilotName: row.copilotName,
      carModel: row.carModel,
      competitor: row.competitor,
    });
  }

  const matchedDriverIds = new Set<number>();
  const detectedEntries: PdeDetectedDriverEntry[] = [];

  for (const crew of allCrewsMap.values()) {
    const isVelocicatTeam = /veloci\s*cat/i.test(crew.competitor || "");

    // Busquem tots els pilots coneguts de la nostra BD que encaixin exactament (per timingName o nom)
    const crewMatchedDrivers: Array<{ id: number; name: string; score: number }> = [];
    for (const kd of knownDrivers) {
      const searchTarget = kd.timingName?.trim() || kd.name;
      const score = matchesDriverTarget(crew, searchTarget);
      if (score >= 420) {
        crewMatchedDrivers.push({ id: kd.id, name: kd.name, score });
      }
    }

    if (crewMatchedDrivers.length > 0) {
      for (const m of crewMatchedDrivers) {
        matchedDriverIds.add(m.id);
        detectedEntries.push({
          matchedDriverId: m.id,
          matchedDriverName: m.name,
          pilotName: toTitleCaseName(crew.pilotName),
          copilotName: toTitleCaseName(crew.copilotName) || null,
          carModel: crew.carModel || null,
          competitor: crew.competitor || null,
          isVelocicatTeam,
        });
      }
    } else if (isVelocicatTeam) {
      detectedEntries.push({
        matchedDriverId: null,
        matchedDriverName: null,
        pilotName: toTitleCaseName(crew.pilotName),
        copilotName: toTitleCaseName(crew.copilotName) || null,
        carModel: crew.carModel || null,
        competitor: crew.competitor || null,
        isVelocicatTeam: true,
      });
    }
  }

  return {
    eventId,
    eventTitle: meta.title,
    matchedDriverIds: Array.from(matchedDriverIds),
    detectedEntries,
  };
}

/**
 * Extreu en UNA SOLA PASSADA tots els trams cronometrats + el resultat final/provisional
 * de diversos pilots (o d'un de sol) a PDE-Racing, prioritzant sempre la posició de categoria.
 */
export async function extractPdeRacingMultiDriverTimes(params: {
  eventId: number;
  drivers: Array<{ id?: number | null; name: string; timingName?: string | null }>;
  categoryMode?: string | null; // "auto" | "class" | "group" | "<trophyId>"
}): Promise<PdeMultiExtractionResult> {
  const { eventId, drivers, categoryMode } = params;

  const [meta, generalScratchHtml] = await Promise.all([
    fetchPdeRacingEventMeta(eventId),
    fetchPdeHtml(`ralli/general.php?id=${eventId}&id_trofeu=0`),
  ]);

  const { classified: scratchClassified, retired: scratchRetired } =
    parseGeneralAndRetiredHtml(generalScratchHtml);

  let cachedAutoritzats: ReturnType<typeof parseAutoritzatsHtml> | null = null;
  const getAutoritzats = async () => {
    if (cachedAutoritzats !== null) return cachedAutoritzats;
    const html = await fetchPdeHtml(`ralli/autoritzats.php?id=${eventId}&id_trofeu=0`).catch(() => "");
    cachedAutoritzats = parseAutoritzatsHtml(html);
    return cachedAutoritzats;
  };

  type ResolvedDriverPlan = {
    driverId: number | null;
    driverName: string;
    searchName: string;
    matchedClassified: ParsedGeneralRow | null;
    matchedRetired: ParsedRetiredRow | null;
    enrolledEntry: ReturnType<typeof parseAutoritzatsHtml>[number] | null;
    selectedMode: string;
    trophyIdToFetch: number | null;
    selectedCategoryName: string;
  };

  const plans: ResolvedDriverPlan[] = [];
  const neededTrophyIds = new Set<number>();
  const neededStageTrophyParams = new Set<number>(); // 0 o trophyId

  for (const drv of drivers) {
    const driverId = drv.id != null ? Number(drv.id) : null;
    const driverName = drv.name.trim();
    const searchName = drv.timingName?.trim() || driverName;

    let matchedClassified: ParsedGeneralRow | null = null;
    let bestScore = 0;
    for (const row of scratchClassified) {
      const s = matchesDriverTarget(row, searchName);
      if (s > bestScore) {
        bestScore = s;
        matchedClassified = row;
      }
    }

    let matchedRetired: ParsedRetiredRow | null = null;
    let bestRetScore = 0;
    for (const row of scratchRetired) {
      const s = matchesDriverTarget(row, searchName);
      if (s > bestRetScore) {
        bestRetScore = s;
        matchedRetired = row;
      }
    }

    if (matchedClassified && bestScore >= bestRetScore) {
      matchedRetired = null;
    } else if (matchedRetired) {
      matchedClassified = null;
    }

    if (!matchedClassified && !matchedRetired) {
      const entries = await getAutoritzats();
      let matchedEntry: (typeof entries)[number] | null = null;
      let bestAuthScore = 0;
      for (const entry of entries) {
        const s = matchesDriverTarget(entry, searchName);
        if (s > bestAuthScore) {
          bestAuthScore = s;
          matchedEntry = entry;
        }
      }

      if (matchedEntry) {
        const picked = autoPickTrophyForDriver(
          matchedEntry.copCodes,
          meta.trophies,
          matchedEntry.className,
          null
        );
        plans.push({
          driverId,
          driverName,
          searchName,
          matchedClassified: null,
          matchedRetired: null,
          enrolledEntry: matchedEntry,
          selectedMode: picked.mode,
          trophyIdToFetch: null,
          selectedCategoryName: picked.categoryName,
        });
      } else {
        plans.push({
          driverId,
          driverName,
          searchName,
          matchedClassified: null,
          matchedRetired: null,
          enrolledEntry: null,
          selectedMode: categoryMode || "auto",
          trophyIdToFetch: null,
          selectedCategoryName: "",
        });
      }
      continue;
    }

    const copCodes = matchedClassified ? matchedClassified.copCodes : matchedRetired!.copCodes;
    const groupName = matchedClassified?.groupName || "";
    const className = matchedClassified?.className || "";
    const classPos = matchedClassified?.classPos ?? null;

    let selectedMode = (categoryMode || "auto").trim();
    let trophyIdToFetch: number | null = null;
    let selectedCategoryName = "";

    if (selectedMode === "class") {
      selectedCategoryName = className ? `Classe ${className}` : "";
    } else if (selectedMode === "group") {
      selectedCategoryName = groupName ? `Grup ${groupName}` : "";
    } else if (/^\d+$/.test(selectedMode) && Number(selectedMode) > 0) {
      trophyIdToFetch = Number(selectedMode);
      selectedCategoryName =
        meta.trophies.find((t) => t.id === trophyIdToFetch)?.name || `Trofeu #${trophyIdToFetch}`;
    } else {
      const auto = autoPickTrophyForDriver(copCodes, meta.trophies, className, classPos);
      selectedMode = auto.mode;
      trophyIdToFetch = auto.trophyId;
      selectedCategoryName = auto.categoryName;
    }

    if (trophyIdToFetch) {
      neededTrophyIds.add(trophyIdToFetch);
      neededStageTrophyParams.add(trophyIdToFetch);
    } else {
      neededStageTrophyParams.add(0);
    }

    plans.push({
      driverId,
      driverName,
      searchName,
      matchedClassified,
      matchedRetired,
      enrolledEntry: null,
      selectedMode,
      trophyIdToFetch,
      selectedCategoryName,
    });
  }

  // Carreguem en paral·lel les classificacions filtrades per trofeu (un sol cop per trofeu)
  const trophyGeneralMap = new Map<number, ParsedGeneralRow[]>();
  await Promise.all(
    Array.from(neededTrophyIds).map(async (tId) => {
      try {
        const html = await fetchPdeHtml(`ralli/general.php?id=${eventId}&id_trofeu=${tId}`);
        const { classified } = parseGeneralAndRetiredHtml(html);
        trophyGeneralMap.set(tId, classified);
      } catch {
        trophyGeneralMap.set(tId, []);
      }
    })
  );

  // Carreguem en paral·lel tots els trams amb resultats (un sol cop per cada parella trofeu+tram)
  const stagesWithResults = meta.stages.filter((s) => s.hasResults).slice(0, 18);
  const stageCache = new Map<string, ReturnType<typeof parseStageResultsHtml>>();
  const stageTasks: Array<{ trophyKey: number; stMeta: PdeStageMeta }> = [];
  for (const tKey of neededStageTrophyParams) {
    for (const stMeta of stagesWithResults) {
      stageTasks.push({ trophyKey: tKey, stMeta });
    }
  }

  await Promise.all(
    stageTasks.map(async ({ trophyKey, stMeta }) => {
      try {
        const html = await fetchPdeHtml(
          `ralli/resultats.php?id=${eventId}&id_trofeu=${trophyKey}&tram=${stMeta.num}`
        );
        stageCache.set(`${trophyKey}:${stMeta.num}`, parseStageResultsHtml(html));
      } catch {
        // Ignorar tram puntual fallit
      }
    })
  );

  const allStagesFinished = meta.stages.length > 0 && meta.stages.every((s) => s.isFinished);
  const driverResults: PdeDriverExtractionItem[] = [];
  const flatStages: PdeExtractedStage[] = [];

  for (const plan of plans) {
    if (!plan.matchedClassified && !plan.matchedRetired) {
      if (plan.enrolledEntry) {
        driverResults.push({
          driverId: plan.driverId,
          driverName: plan.driverName,
          selectedCategoryMode: plan.selectedMode,
          selectedCategoryName: plan.selectedCategoryName,
          driverFullName: toTitleCaseName(plan.enrolledEntry.pilotName) || null,
          copilotName: toTitleCaseName(plan.enrolledEntry.copilotName) || null,
          carModel: plan.enrolledEntry.carModel || null,
          enrolledOnly: true,
          stages: [],
          note: `${plan.driverName} està inscrit a ${meta.title}, però encara no hi ha cap tram cronometrat publicat.`,
        });
      } else {
        driverResults.push({
          driverId: plan.driverId,
          driverName: plan.driverName,
          selectedCategoryMode: plan.selectedMode,
          selectedCategoryName: "",
          driverFullName: null,
          copilotName: null,
          carModel: null,
          enrolledOnly: false,
          stages: [],
          note:
            scratchClassified.length === 0 && scratchRetired.length === 0
              ? `A ${meta.title} encara no s'han publicat temps cronometrats.`
              : plan.searchName !== plan.driverName
                ? `No s'ha trobat «${plan.driverName}» (cerca: «${plan.searchName}») a ${meta.title}.`
                : `No s'ha trobat «${plan.driverName}» a ${meta.title}.`,
        });
      }
      continue;
    }

    const raceEntryKey = plan.matchedClassified
      ? plan.matchedClassified.raceEntryKey
      : plan.matchedRetired!.raceEntryKey;
    const pilotName = plan.matchedClassified
      ? plan.matchedClassified.pilotName
      : plan.matchedRetired!.pilotName;
    const copilotName = plan.matchedClassified
      ? plan.matchedClassified.copilotName
      : plan.matchedRetired!.copilotName;
    const carModel = plan.matchedClassified
      ? plan.matchedClassified.carModel
      : plan.matchedRetired!.carModel;

    const stageTrophyKey = plan.trophyIdToFetch ?? 0;
    const driverStages: PdeExtractedStage[] = [];

    for (const stMeta of stagesWithResults) {
      const parsed = stageCache.get(`${stageTrophyKey}:${stMeta.num}`);
      if (!parsed) continue;
      const row = parsed.stageRows.find((r) => r.raceEntryKey === raceEntryKey);
      if (!row) continue;

      let catPos: number | null = null;
      let catGap: string | null = row.gapFirst;

      if (plan.trophyIdToFetch) {
        catPos = row.pos;
        catGap = catPos === 1 ? "Líder" : row.gapFirst;
      } else if (plan.selectedMode === "group") {
        catPos = row.groupPos ?? row.classPos;
        const leaderRow = parsed.stageRows.find(
          (r) => r.groupName === row.groupName && r.groupPos === 1
        );
        catGap = computeCategoryGap(row.time, catPos, leaderRow?.time || null);
      } else {
        catPos = row.classPos ?? row.groupPos;
        const leaderRow = parsed.stageRows.find(
          (r) => r.className === row.className && r.classPos === 1
        );
        catGap = computeCategoryGap(row.time, catPos, leaderRow?.time || null);
      }

      const stageLabel =
        stMeta.name && !new RegExp(`^TC\\s*${stMeta.num}\\b`, "i").test(stMeta.name)
          ? `TC${stMeta.num} · ${stMeta.name}`
          : `TC${stMeta.num}`;

      driverStages.push({
        driverId: plan.driverId,
        driverName: plan.driverName,
        stage: stageLabel,
        time: row.time,
        gap: catGap,
        position: null,
        category_position: catPos,
        category_name: plan.selectedCategoryName || null,
        entry_type: "stage",
        message: plan.selectedCategoryName
          ? `Categoria: ${plan.selectedCategoryName}`
          : catPos != null
            ? `${formatOrdinalCa(catPos)} al tram`
            : "Temps registrat",
        status: "finished",
      });
    }

    const finalStageLabel = plan.matchedRetired
      ? `Classificació Final (${plan.matchedRetired.status.toUpperCase()})`
      : allStagesFinished
        ? "Classificació Final"
        : "Classificació Provisional";

    if (plan.matchedRetired) {
      const controlText = plan.matchedRetired.control ? ` · Control ${plan.matchedRetired.control}` : "";
      const reasonText = plan.matchedRetired.reason || "Abandó";
      driverStages.push({
        driverId: plan.driverId,
        driverName: plan.driverName,
        stage: finalStageLabel,
        time: null,
        gap: null,
        position: null,
        category_position: null,
        category_name: plan.selectedCategoryName || null,
        entry_type: "final",
        message: `${plan.matchedRetired.status.toUpperCase()} — ${reasonText}${controlText}${
          plan.selectedCategoryName ? ` · Categoria: ${plan.selectedCategoryName}` : ""
        }`,
        status: plan.matchedRetired.status,
      });
    } else if (plan.matchedClassified) {
      const trophyRows = plan.trophyIdToFetch ? trophyGeneralMap.get(plan.trophyIdToFetch) || [] : [];
      const trophyGeneralRow = trophyRows.find((r) => r.raceEntryKey === raceEntryKey) || null;

      let finalCatPos: number | null = null;
      let finalGap: string | null = null;
      let finalTime: string | null = plan.matchedClassified.time;

      if (trophyGeneralRow) {
        finalCatPos = trophyGeneralRow.pos;
        finalGap = finalCatPos === 1 ? "Líder" : trophyGeneralRow.gapFirst;
        finalTime = trophyGeneralRow.time || finalTime;
      } else if (plan.selectedMode === "group") {
        finalCatPos = plan.matchedClassified.groupPos ?? plan.matchedClassified.classPos;
        const leaderRow = scratchClassified.find(
          (r) => r.groupName === plan.matchedClassified!.groupName && r.groupPos === 1
        );
        finalGap = computeCategoryGap(finalTime, finalCatPos, leaderRow?.time || null);
      } else {
        finalCatPos = plan.matchedClassified.classPos ?? plan.matchedClassified.groupPos;
        const leaderRow = scratchClassified.find(
          (r) => r.className === plan.matchedClassified!.className && r.classPos === 1
        );
        finalGap = computeCategoryGap(finalTime, finalCatPos, leaderRow?.time || null);
      }

      driverStages.push({
        driverId: plan.driverId,
        driverName: plan.driverName,
        stage: finalStageLabel,
        time: finalTime,
        gap: finalGap,
        position: null,
        category_position: finalCatPos,
        category_name: plan.selectedCategoryName || null,
        entry_type: "final",
        message: plan.selectedCategoryName
          ? `Categoria: ${plan.selectedCategoryName}`
          : finalCatPos != null
            ? `${formatOrdinalCa(finalCatPos)} · ${meta.title}`
            : meta.title,
        status: "finished",
      });
    }

    driverResults.push({
      driverId: plan.driverId,
      driverName: plan.driverName,
      selectedCategoryMode: plan.selectedMode,
      selectedCategoryName: plan.selectedCategoryName,
      driverFullName: toTitleCaseName(pilotName) || null,
      copilotName: toTitleCaseName(copilotName) || null,
      carModel: carModel || null,
      enrolledOnly: false,
      stages: driverStages,
    });

    flatStages.push(...driverStages);
  }

  return {
    eventId,
    eventTitle: meta.title,
    dateText: meta.dateText,
    championship: meta.championship,
    trophies: meta.trophies,
    drivers: driverResults,
    stages: flatStages,
  };
}
