import { CSSProperties, Suspense } from "react";
import type { Metadata } from "next";
import PageShell from "../../components/PageShell";
import ContactForm, { ContactFormFields } from "../../components/ContactForm";

export const metadata: Metadata = {
  title: "Contacte | VelociCAT Junior Team",
  description:
    "Contacta amb VelociCAT Junior Team per a sol·licitud d'escuderia, reserva de vehicle en cessió, assistència a particular o el programa Junior Team promoció.",
  alternates: { canonical: "/contacte" },
};

export default function Page() {
  return (
    <PageShell>
      <div className="mx-auto grid max-w-6xl gap-10 overflow-x-clip px-4 py-12 sm:py-16 md:grid-cols-2 md:gap-12">
        <section style={{ "--vc-delay": "0ms" } as CSSProperties} className="vc-hero-left self-center">
          <p className="font-black uppercase tracking-widest text-red-600">Parlem</p>
          <h1 className="mt-2 text-4xl font-black italic uppercase text-gray-950 sm:text-5xl">
            Contacte
          </h1>
          <div className="mt-3 h-1 w-16 bg-red-600" />
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-gray-600">
            Sol·licitud d&apos;escuderia, cessió del Ford Focus, assistència a vehicles particulars, programa Junior Team Promoció o qualsevol altra consulta.
          </p>
        </section>

        <div style={{ "--vc-delay": "120ms" } as CSSProperties} className="vc-hero-right">
          <Suspense fallback={<ContactFormFields />}>
            <ContactForm />
          </Suspense>
        </div>
      </div>
    </PageShell>
  );
}
