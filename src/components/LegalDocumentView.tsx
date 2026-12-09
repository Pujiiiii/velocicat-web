import Link from "next/link";
import PageShell from "./PageShell";
import type { LegalDocument } from "../content/legal";

export default function LegalDocumentView({ document }: { document: LegalDocument }) {
  const blocks = document.content
    .trim()
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <PageShell>
      <section className="bg-gray-950 text-white">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="font-black uppercase tracking-[.25em] text-yellow-400 text-xs sm:text-sm">
            {document.eyebrow}
          </p>
          <h1 className="mt-3 text-4xl font-black uppercase italic sm:text-6xl">
            {document.title}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-gray-300 sm:text-lg">
            {document.subtitle}
          </p>
          {document.updatedAt && (
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-gray-400">
              Última actualització: {document.updatedAt}
            </p>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        {document.isDraft && (
          <div className="mb-8 rounded-2xl border-2 border-yellow-400 bg-yellow-50 p-5 text-sm text-gray-900">
            <p className="font-black uppercase text-red-700">
              Document preparat per a la versió definitiva
            </p>
            <p className="mt-1 text-gray-700">
              Aquesta pàgina ja està connectada a tots els formularis i caselles de consentiment del web. Quan estigui disponible el text legal redactat, es substituirà aquest contingut provisional.
            </p>
          </div>
        )}

        <article className="space-y-5 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10">
          {blocks.map((block, index) => {
            if (block.startsWith("## ")) {
              return (
                <h2
                  key={index}
                  className="pt-4 first:pt-0 text-xl font-black uppercase italic text-gray-950 sm:text-2xl"
                >
                  {block.replace(/^##\s+/, "")}
                </h2>
              );
            }
            return (
              <p
                key={index}
                className="whitespace-pre-line text-base leading-relaxed text-gray-700"
              >
                {block}
              </p>
            );
          })}
        </article>

        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href="/contacte"
            className="rounded-xl bg-gray-950 px-5 py-3 text-xs font-black uppercase text-yellow-400 transition hover:bg-red-600 hover:text-white"
          >
            Contactar amb VelociCAT
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-gray-300 bg-white px-5 py-3 text-xs font-black uppercase text-gray-700 transition hover:border-gray-950"
          >
            &larr; Tornar a l&apos;inici
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
