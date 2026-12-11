"use client";

import { CSSProperties, useEffect, useRef } from "react";
import Link from "next/link";

const SPECIALTIES = [
  "Rally sprint",
  "Campionat de Catalunya de Promoció de rallys",
  "Pujades en costa",
];

export default function FocusDriveSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const carWrapRef = useRef<HTMLDivElement | null>(null);
  const specsWrapRef = useRef<HTMLDivElement | null>(null);
  const ctaWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    const carEl = carWrapRef.current;
    const specsEl = specsWrapRef.current;
    const ctaEl = ctaWrapRef.current;

    if (!sectionEl) return;

    const showAllImmediate = () => {
      sectionEl.dataset.vcDrive = "true";
      if (carEl) carEl.dataset.vcMobileShown = "true";
      if (specsEl) specsEl.dataset.vcMobileShown = "true";
      if (ctaEl) ctaEl.dataset.vcMobileShown = "true";
    };

    if (
      typeof window === "undefined" ||
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      showAllImmediate();
      return;
    }

    const observers: IntersectionObserver[] = [];

    const observeOnce = (
      el: HTMLElement | null,
      attrName: "vcDrive" | "vcMobileShown",
      threshold: number,
      rootMargin: string
    ) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.88) {
        requestAnimationFrame(() => {
          el.dataset[attrName] = "true";
        });
        return;
      }

      const obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.9) {
              el.dataset[attrName] = "true";
              obs.unobserve(el);
              break;
            }
          }
        },
        { threshold, rootMargin }
      );
      obs.observe(el);
      observers.push(obs);
    };

    // Escriptori: coreografia única sincronitzada on el cotxe creua de dreta a esquerra destapant la resta
    observeOnce(sectionEl, "vcDrive", 0.14, "0px 0px -36px 0px");

    // Mòbil / tauleta: cada bloc apilat s'anima en entrar en pantalla de forma neta i sense solapaments
    observeOnce(carEl, "vcMobileShown", 0.15, "0px 0px -24px 0px");
    observeOnce(specsEl, "vcMobileShown", 0.12, "0px 0px -24px 0px");
    observeOnce(ctaEl, "vcMobileShown", 0.12, "0px 0px -24px 0px");

    return () => {
      observers.forEach((obs) => obs.disconnect());
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="vc-focus-section overflow-x-clip bg-white py-10 sm:py-12"
    >
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.02fr_1.02fr_1.08fr] lg:items-center lg:px-8">
        {/* Esquerra: línia diagonal vermella + Ford Focus HD conduint des de la dreta */}
        <div
          ref={carWrapRef}
          className="vc-focus-car-wrap relative z-20 flex items-center justify-center pl-4"
        >
          <span
            aria-hidden="true"
            className="vc-focus-slash absolute left-1.5 inset-y-2 w-[3.5px] bg-gradient-to-b from-[#dc2626] via-[#dc2626] to-transparent"
          />
          <img
            src="/images/focus-cutout.png"
            alt="Ford Focus de competició VelociCAT Junior Team"
            decoding="async"
            className="vc-focus-car pointer-events-none w-full max-w-[460px] object-contain select-none"
          />
        </div>

        {/* Centre: FORD FOCUS DE COMPETICIÓ (apareix darrere l'estela del cotxe a desktop, o vertical a mòbil) */}
        <div ref={specsWrapRef} className="vc-focus-specs-wrap relative z-10">
          <div className="vc-focus-specs-head">
            <h2 className="font-display text-2xl font-black uppercase italic tracking-tight text-gray-950 sm:text-[1.65rem]">
              Ford Focus de competició
            </h2>
            <div className="vc-focus-specs-bar mt-1.5 h-[3px] w-14 bg-[#dc2626]" />
            <p className="mt-3 text-[15px] leading-snug text-gray-800">
              Un vehicle versàtil, fiable i amb prestacions dissenyat per a diferents especialitats:
            </p>
          </div>

          <ul className="mt-3.5 space-y-1.5">
            {SPECIALTIES.map((specialty, idx) => (
              <li
                key={specialty}
                className="vc-focus-spec-row flex items-center gap-3 rounded-sm bg-gradient-to-r from-gray-100 via-gray-100 to-gray-50/30 px-3.5 py-2 text-[15px] font-bold text-gray-950 transition-colors hover:from-yellow-50"
                style={
                  {
                    "--vc-row-delay": `${560 + idx * 110}ms`,
                    "--vc-mobile-row-delay": `${140 + idx * 95}ms`,
                  } as CSSProperties
                }
              >
                <img
                  src="/images/icons/icon-flag.png"
                  alt=""
                  aria-hidden="true"
                  className="h-5 w-6 shrink-0 object-contain"
                />
                <span>{specialty}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Dreta: Targeta vermella COM PODEM AJUDAR-TE? (primera en destapar-se al pas del cotxe a desktop) */}
        <div
          ref={ctaWrapRef}
          className="vc-focus-cta relative z-10 overflow-hidden rounded-2xl bg-gradient-to-br from-[#d91a21] via-[#b81219] to-[#870a10] p-7 text-white shadow-xl"
        >
          <svg
            className="pointer-events-none absolute -bottom-1 -right-1 h-28 w-28 opacity-20"
            viewBox="0 0 80 80"
            fill="currentColor"
            aria-hidden="true"
          >
            <rect x="48" y="0" width="16" height="16" />
            <rect x="64" y="16" width="16" height="16" />
            <rect x="32" y="16" width="16" height="16" />
            <rect x="48" y="32" width="16" height="16" />
            <rect x="16" y="32" width="16" height="16" />
            <rect x="64" y="48" width="16" height="16" />
            <rect x="32" y="48" width="16" height="16" />
            <rect x="0" y="48" width="16" height="16" />
            <rect x="48" y="64" width="16" height="16" />
            <rect x="16" y="64" width="16" height="16" />
          </svg>

          <div className="relative">
            <div className="flex items-center gap-3">
              <img
                src="/images/icons/icon-envelope.png"
                alt=""
                aria-hidden="true"
                className="h-7 w-9 shrink-0 object-contain"
              />
              <h2 className="font-display text-2xl font-black uppercase italic leading-none sm:text-[1.7rem]">
                Com podem ajudar-te?
              </h2>
            </div>

            <p className="mt-3.5 text-sm leading-relaxed text-red-50/95 sm:text-[15px]">
              Necessites més informació sobre els nostres serveis, disponibilitat o condicions? Estem aquí per ajudar-te.
            </p>

            <Link
              href="/contacte"
              className="group mt-5 inline-flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#fde012] px-6 py-3 font-display text-xs sm:text-sm font-extrabold uppercase tracking-wide text-gray-950 shadow-md transition hover:bg-yellow-300 active:scale-[0.98]"
            >
              <img
                src="/images/icons/icon-send.png"
                alt=""
                aria-hidden="true"
                className="h-4 w-4 shrink-0 object-contain transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
              <span>Contacta amb nosaltres</span>
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-200 group-hover:translate-x-1"
              >
                &rarr;
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
