import type { Metadata } from "next";
import LegalDocumentView from "../../components/LegalDocumentView";
import { LEGAL_NOTICE } from "../../content/legal";

export const metadata: Metadata = {
  title: "Avís Legal | VelociCAT Racing Team",
  description:
    "Avís legal i condicions generals d'ús del web oficial de VelociCAT Racing Team.",
  alternates: { canonical: "/avis-legal" },
};

export default function AvisLegalPage() {
  return <LegalDocumentView document={LEGAL_NOTICE} />;
}
