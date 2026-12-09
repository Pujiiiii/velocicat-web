/**
 * Utilitats per classificar automàticament els membres de l'equip (taula `drivers`)
 * entre Propietaris / Direcció de l'escuderia i la resta de l'equip (pilots, copilots, mecànics...).
 */

const OWNER_ROLE_REGEX =
  /\b(propietari|propietaria|propietario|fundador|fundadora|co-?fundador|co-?fundadora|director|directora|direccio|direccion|president|presidenta|owner|founder|co-?founder|cap\s*d['’]?equip|team\s*principal|soci|socia|gerent)\b/i;

const RACING_ROLE_REGEX = /\b(pilot|piloto|copilot|copiloto|driver|co-?driver)\b/i;

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function isTeamOwner(member: { role?: string | null }): boolean {
  if (!member?.role) return false;
  return OWNER_ROLE_REGEX.test(normalizeText(member.role));
}

export function isRacingMember(member: { role?: string | null }): boolean {
  if (!member?.role) return true;
  if (!isTeamOwner(member)) return true;
  return RACING_ROLE_REGEX.test(normalizeText(member.role));
}

export function splitTeamMembers<T extends { role?: string | null }>(members: T[]): {
  owners: T[];
  others: T[];
} {
  const owners: T[] = [];
  const others: T[] = [];

  for (const member of members) {
    if (isTeamOwner(member)) {
      owners.push(member);
    } else {
      others.push(member);
    }
  }

  return { owners, others };
}

export const OWNER_ROLES_HINT =
  "Si la funció inclou «Propietari», «Fundador», «Director», «President» o «Cap d'equip», aquest membre apareixerà destacat a la secció principal de Propietaris / Direcció.";
