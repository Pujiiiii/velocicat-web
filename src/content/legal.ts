/**
 * Contingut legal de VelociCAT.
 *
 * Quan rebis els textos definitius de Política de Privacitat i Avís Legal,
 * només cal enganxar-los dins dels camps `content` d'aquest fitxer i canviar
 * `isDraft` a `false` (i opcionalment posar la data a `updatedAt`).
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
  title: "Política de Privacitat",
  subtitle:
    "Informació sobre el tractament de dades personals recollides a través dels formularis de VelociCAT Racing Team.",
  isDraft: true,
  updatedAt: null,
  // ENGANXA AQUÍ EL TEXT DEFINITIU DE LA POLÍTICA DE PRIVACITAT:
  content: `## Text pendent d'incorporació definitiva

La Política de Privacitat definitiva de VelociCAT Racing Team es publicarà en aquesta pàgina abans del llançament oficial de la plataforma.

## Tractament bàsic previst

Les dades facilitades a través dels formularis de contacte, sol·licitud d'escuderia i reserves de vehicles s'utilitzaran exclusivament per atendre la consulta o sol·licitud realitzada i, únicament en cas d'autorització expressa mitjançant la casella opcional corresponent, per enviar novetats, llançaments de vehicles i promocions de VelociCAT.`,
};

export const LEGAL_NOTICE: LegalDocument = {
  eyebrow: "Informació legal · LSSI-CE",
  title: "Avís Legal",
  subtitle:
    "Condicions generals d'ús i dades identificatives del lloc web oficial de VelociCAT Racing Team.",
  isDraft: true,
  updatedAt: null,
  // ENGANXA AQUÍ EL TEXT DEFINITIU DE L'AVÍS LEGAL:
  content: `## Text pendent d'incorporació definitiva

L'Avís Legal definitiu amb les dades identificatives completes del titular del domini i les condicions d'ús del lloc web es publicarà en aquesta secció abans del llançament oficial.`,
};
