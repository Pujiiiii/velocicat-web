import { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import PageShell from "./PageShell";
import type { LegalDocument } from "../content/legal";

const LINK_PATTERN = /(https?:\/\/[^\s)]+|www\.[^\s)]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

function renderRichText(text: string): ReactNode[] {
  const parts = text.split(LINK_PATTERN);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(part)) {
      return (
        <a
          key={idx}
          href={`mailto:${part}`}
          className="font-bold text-red-600 underline decoration-red-600/40 underline-offset-4 transition hover:text-red-700"
        >
          {part}
        </a>
      );
    }
    if (/^https?:\/\//.test(part)) {
      const clean = part.replace(/[.,;]+$/, "");
      const trailing = part.slice(clean.length);
      return (
        <span key={idx}>
          <a
            href={clean}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-red-600 underline decoration-red-600/40 underline-offset-4 transition hover:text-red-700"
          >
            {clean}
          </a>
          {trailing}
        </span>
      );
    }
    if (/^www\./.test(part)) {
      const clean = part.replace(/[.,;]+$/, "");
      const trailing = part.slice(clean.length);
      return (
        <span key={idx}>
          <a
            href={`https://${clean}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-red-600 underline decoration-red-600/40 underline-offset-4 transition hover:text-red-700"
          >
            {clean}
          </a>
          {trailing}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export default function LegalDocumentView({ document }: { document: LegalDocument }) {
  const blocks = document.content
    .trim()
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <PageShell>
      <section className="overflow-hidden bg-gray-950 text-white">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
          <p
            style={{ "--vc-delay": "0ms" } as CSSProperties}
            className="vc-hero-up font-black uppercase tracking-[.25em] text-yellow-400 text-xs sm:text-sm"
          >
            {document.eyebrow}
          </p>
          <h1
            style={{ "--vc-delay": "90ms" } as CSSProperties}
            className="vc-hero-up mt-3 text-4xl font-black uppercase italic sm:text-6xl"
          >
            {document.title}
          </h1>
          <p
            style={{ "--vc-delay": "170ms" } as CSSProperties}
            className="vc-hero-up mt-4 max-w-2xl text-base text-gray-300 sm:text-lg"
          >
            {document.subtitle}
          </p>
          {document.updatedAt && (
            <p
              style={{ "--vc-delay": "230ms" } as CSSProperties}
              className="vc-hero-up mt-4 text-xs font-bold uppercase tracking-wider text-gray-400"
            >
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
                  className="border-b border-gray-100 pb-2 pt-4 first:pt-0 text-xl font-black uppercase italic text-gray-950 sm:text-2xl"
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
                {renderRichText(block)}
              </p>
            );
          })}
        </article>

        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href="/contacte"
            className="rounded-xl bg-gray-950 px-5 py-3 text-xs font-black uppercase text-yellow-400 transition hover:bg-red-600 hover:text-white active:scale-[0.98]"
          >
            Contactar amb VelociCAT
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-gray-300 bg-white px-5 py-3 text-xs font-black uppercase text-gray-700 transition hover:border-gray-950 active:scale-[0.98]"
          >
            &larr; Tornar a l&apos;inici
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
