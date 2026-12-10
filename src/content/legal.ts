/**
 * Contingut legal de VelociCAT Junior Team.
 *
 * Quan rebis els textos definitius de Política de Privacitat, Avís Legal i
 * Política de Cookies, només cal enganxar-los dins dels camps `content`
 * d'aquest fitxer i canviar `isDraft` a `false` (i posar la data a `updatedAt`).
 *
 * Format suportat dins de `content`:
 * - Les línies que comencen per "## " es mostren com a títols de secció.
 * - Els paràgrafs separats per una línia en blanc es formaten automàticament.
 */

export interface LegalDocument {
  title: string;
  eyebrow: string;
  subtitle: string;
  isDraft: boolean;
  updatedAt: string | null;
  content: string;
}

export const PRIVACY_POLICY: LegalDocument = {
  eyebrow: "Protecció de dades · RGPD",
  title: "Política de Protecció de Dades",
  subtitle:
    "Informació sobre el tractament de dades personals recollides a través dels formularis de VelociCAT Junior Team.",
  isDraft: true,
  updatedAt: null,
  // ENGANXA AQUÍ EL TEXT DEFINITIU DE LA POLÍTICA DE PROTECCIÓ DE DADES:
  content: `## Text pendent d'incorporació definitiva

La Política de Protecció de Dades definitiva de VelociCAT Junior Team es publicarà en aquesta pàgina abans del llançament oficial.`,
};

export const LEGAL_NOTICE: LegalDocument = {
  eyebrow: "Informació legal · LSSI-CE",
  title: "Avís Legal",
  subtitle:
    "Condicions generals d'ús i dades identificatives del lloc web oficial de VelociCAT Junior Team.",
  isDraft: true,
  updatedAt: null,
  // ENGANXA AQUÍ EL TEXT DEFINITIU DE L'AVÍS LEGAL:
  content: `## Text pendent d'incorporació definitiva

L'Avís Legal definitiu amb les dades identificatives completes del titular del domini i les condicions d'ús del lloc web es publicarà en aquesta secció abans del llançament oficial.`,
};

export const COOKIES_POLICY: LegalDocument = {
  eyebrow: "Informació sobre galetes",
  title: "Política de Cookies",
  subtitle:
    "Informació sobre l'ús de cookies i tecnologies similars al lloc web de VelociCAT Junior Team.",
  isDraft: true,
  updatedAt: null,
  // ENGANXA AQUÍ EL TEXT DEFINITIU DE LA POLÍTICA DE COOKIES:
  content: `## Text pendent d'incorporació definitiva

La Política de Cookies definitiva de VelociCAT Junior Team es publicarà en aquesta secció abans del llançament oficial.`,
};
