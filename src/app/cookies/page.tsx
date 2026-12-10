import type { Metadata } from "next";
import LegalDocumentView from "../../components/LegalDocumentView";
import { COOKIES_POLICY } from "../../content/legal";

export const metadata: Metadata = {
  title: "Política de Cookies | VelociCAT Junior Team",
  description:
    "Política de cookies i informació sobre galetes del lloc web oficial de VelociCAT Junior Team.",
  alternates: { canonical: "/cookies" },
};

export default function CookiesPage() {
  return <LegalDocumentView document={COOKIES_POLICY} />;
}
