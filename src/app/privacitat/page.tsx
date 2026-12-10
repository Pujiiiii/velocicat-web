import type { Metadata } from "next";
import LegalDocumentView from "../../components/LegalDocumentView";
import { PRIVACY_POLICY } from "../../content/legal";

export const metadata: Metadata = {
  title: "Política de Privacitat | VelociCAT Junior Team",
  description:
    "Política de privacitat i informació sobre protecció de dades personals (RGPD) de VelociCAT Junior Team.",
  alternates: { canonical: "/privacitat" },
};

export default function PrivacitatPage() {
  return <LegalDocumentView document={PRIVACY_POLICY} />;
}
