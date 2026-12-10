import type { Metadata } from "next";
import PageShell from "../../components/PageShell";
import ContactForm, { CONTACT_SUBJECTS, ContactSubject } from "../../components/ContactForm";

export const metadata: Metadata = {
  title: "Contacte | VelociCAT Junior Team",
  description:
    "Contacta amb VelociCAT Junior Team per a sol·licitud d'escuderia, reserva de vehicle en cessió, assistència a particular o el programa Junior Team promoció.",
  alternates: { canonical: "/contacte" },
};

function normalizeSubjectKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function resolveInitialSubject(raw?: string): ContactSubject | undefined {
  if (!raw) return undefined;
  const normalized = normalizeSubjectKey(raw);
  return CONTACT_SUBJECTS.find((opt) => normalizeSubjectKey(opt) === normalized);
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ motiu?: string }>;
}) {
  const params = await searchParams;
  const initialSubject = resolveInitialSubject(params?.motiu);

  return (
    <PageShell>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:py-16 md:grid-cols-2 md:gap-12">
        <section className="self-center">
          <p className="font-black uppercase tracking-widest text-red-600">Parlem</p>
          <h1 className="mt-2 text-4xl font-black italic uppercase text-gray-950 sm:text-5xl">
            Contacte
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-gray-600">
            Sol·licitud d&apos;escuderia, cessió del Ford Focus, assistència a vehicles particulars, programa Junior Team Promoció o qualsevol altra consulta.
          </p>
        </section>

        <ContactForm initialSubject={initialSubject} />
      </div>
    </PageShell>
  );
}
