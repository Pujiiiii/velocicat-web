export const CONTACT_SUBJECTS = [
  "Sol·licitud d'escuderia",
  "Reserva vehicle",
  "Assistència a particular",
  "Junior Team promoció",
  "Altres",
] as const;

export type ContactSubject = (typeof CONTACT_SUBJECTS)[number];

function normalizeSubjectKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[·']/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();
}

export function resolveContactSubject(raw?: string | null): ContactSubject | undefined {
  if (!raw) return undefined;
  const normalized = normalizeSubjectKey(raw);
  if (normalized.startsWith("altres:") || normalized.startsWith("altres ")) {
    return "Altres";
  }
  return CONTACT_SUBJECTS.find((opt) => normalizeSubjectKey(opt) === normalized);
}
