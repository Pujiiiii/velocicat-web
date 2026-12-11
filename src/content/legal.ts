/**
 * Contingut legal oficial de VelociCAT.
 *
 * Format suportat dins de `content`:
 * - Les línies que comencen per "## " es mostren com a títols de secció.
 * - Els paràgrafs separats per una línia en blanc es formaten automàticament.
 * - Els enllaços i correus electrònics es detecten automàticament a LegalDocumentView.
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
  eyebrow: "VELOCICAT · Protecció de dades · RGPD",
  title: "Política de protecció de dades",
  subtitle:
    "Informació sobre el tractament de dades personals recollides a través del web i altres canals de contacte de Velocicat.",
  isDraft: false,
  updatedAt: "11/12/2026",
  content: `## 1. Responsable del tractament

De conformitat amb el Reglament (UE) 2016/679 (RGPD), la Llei orgànica 3/2018 (LOPDGDD) i la Llei 34/2002 (LSSI-CE), s’informa que el responsable del tractament és:

Nom comercial: Velocicat
Titular o raó social: Octavi Moreno Griera
NIF: 46643922Z
Domicili: Avellaners 18, 08480 l’Ametlla del Vallès
Correu electrònic de contacte i exercici de drets: info@veloci.cat
Web: https://www.veloci.cat

## 2. Dades personals tractades

Es tractaran les dades facilitades a través del formulari web i altres canals de contacte: nom, cognoms, correu electrònic, telèfon mòbil, consultes i comentaris, interessos i dades relatives al registre i als consentiments. En cas de contractació, es podran sol·licitar les dades addicionals necessàries per formalitzar i executar el servei.

Els camps obligatoris seran els estrictament necessaris per gestionar la sol·licitud. Si no es faciliten, és possible que no es pugui atendre. L’usuari haurà de proporcionar dades veraces i evitar incloure dades de tercers o informació sensible innecessària.

## 3. Finalitats i bases jurídiques

a) Atendre sol·licituds d’informació, disponibilitat, pressupostos i consultes sobre el lloguer de vehicles de competició i l’assistència tècnica o mecànica en ral·lis, incloent-hi l’enviament d’un correu electrònic de confirmació i el seguiment de la sol·licitud. Base jurídica: mesures precontractuals sol·licitades per la persona interessada (art. 6.1.b del RGPD) o, per a consultes generals, interès legítim a atendre-les (art. 6.1.f del RGPD).

b) Gestionar reserves, contractes, prestació de serveis, facturació i atenció al client. Base jurídica: execució contractual (art. 6.1.b del RGPD).

c) Mantenir una relació comercial continuada i enviar per correu electrònic novetats, ofertes, promocions, incorporacions de vehicles, informació sobre pròximes curses, esdeveniments i serveis d’assistència, així com notícies relacionades amb Velocicat i el món del ral·li. Base jurídica: consentiment voluntari i exprés (art. 6.1.a del RGPD i art. 21 de la LSSI-CE). L’autorització és independent de la sol·licitud d’informació i es pot retirar en qualsevol moment.

d) Complir les obligacions legals, fiscals, comptables i administratives. Base jurídica: compliment d’obligacions legals (art. 6.1.c del RGPD).

## 4. Conservació de les dades

Les dades de les consultes es conservaran durant el temps necessari per atendre-les i fer-ne el seguiment.

Els contactes que hagin autoritzat les comunicacions comercials romandran actius al CRM de Velocicat per mantenir una comunicació digital continuada, mentre no retirin el seu consentiment, sol·licitin la baixa o la supressió de les seves dades i sempre que el tractament continuï sent necessari per a aquesta finalitat. Velocicat revisarà periòdicament la pertinència i l’actualització de les dades, evitant conservar-les quan hagin deixat de ser necessàries.

Les dades dels clients es conservaran durant la relació contractual i els terminis legalment exigibles. Un cop exhaurida la finalitat, se suprimiran o es bloquejaran, quan escaigui, per atendre possibles responsabilitats. Es podrà conservar la informació mínima necessària per acreditar el consentiment i respectar les baixes, evitant nous enviaments no autoritzats.

## 5. Destinataris i proveïdors

Velocicat no vendrà les dades personals. Aquestes es podran comunicar a les autoritats quan existeixi una obligació legal i als destinataris necessaris per prestar els serveis contractats. Els proveïdors d’allotjament web, CRM, correu electrònic i suport tecnològic podran accedir a les dades com a encarregats del tractament, subjectes als acords establerts a l’article 28 del RGPD. No es preveuen transferències internacionals de dades personals fora de l’Espai Econòmic Europeu.

## 6. Comunicacions comercials i baixes

Els correus electrònics promocionals s’enviaran únicament als contactes captats a través del web que n’hagin autoritzat expressament la recepció. Aquests es podran donar de baixa gratuïtament mitjançant l’enllaç inclòs en cada comunicació comercial o escrivint a info@veloci.cat.

La retirada del consentiment no afecta la licitud del tractament anterior ni les comunicacions necessàries per gestionar sol·licituds o contractes. La baixa de les comunicacions comercials no implica necessàriament la supressió de les dades que s’hagin de conservar per a una altra finalitat legítima.

## 7. Drets de les persones interessades

L’usuari podrà exercir els drets d’accés, rectificació, supressió, oposició, limitació del tractament i portabilitat, quan escaigui, retirar el seu consentiment i no ser objecte de decisions basades exclusivament en tractaments automatitzats amb efectes jurídics o significativament similars, en els termes establerts pel RGPD. També podrà oposar-se en qualsevol moment al tractament amb finalitats de màrqueting directe.

Les sol·licituds es podran adreçar a info@veloci.cat o al domicili del responsable. Si existeixen dubtes raonables sobre la identitat de la persona interessada, es podrà sol·licitar informació addicional proporcionada a aquesta finalitat. L’usuari també podrà presentar una reclamació davant l’Agència Espanyola de Protecció de Dades (www.aepd.es).

## 8. Seguretat i confidencialitat

Velocicat aplicarà les mesures tècniques i organitzatives adequades per protegir les dades davant la pèrdua, l’alteració, la divulgació i l’accés no autoritzat, limitant-ne l’accés a les persones i als proveïdors autoritzats.

## 9. Actualitzacions

Aquesta política es podrà actualitzar per reflectir canvis normatius o en els tractaments de dades. S’informarà els usuaris dels canvis rellevants de conformitat amb la normativa aplicable.

Darrera actualització: 11/12/2026.`,
};
