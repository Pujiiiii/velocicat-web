"use client";

import { CSSProperties, useEffect, useRef } from "react";
import Link from "next/link";

export default function JuniorServicesStrip() {
  const stripRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;

    const show = () => {
      el.dataset.vcShown = "true";
    };

    if (
      typeof window === "undefined" ||
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      show();
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.9) {
      const raf = requestAnimationFrame(show);
      return () => cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.9) {
            show();
            observer.unobserve(el);
            break;
          }
        }
      },
      {
        threshold: 0.1,
        rootMargin: "0px 0px -28px 0px",
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={stripRef}
      className="vc-services-strip overflow-x-clip bg-[#141517] py-7 text-white sm:py-8"
    >
      <div className="mx-auto grid max-w-7xl gap-7 px-4 sm:px-6 lg:grid-cols-[auto_1fr_1fr_1fr] lg:items-stretch lg:gap-0 lg:px-8">
        {/* 1. Títol esquerra ("ELS NOSTRES" / "SERVEIS") */}
        <div
          className="vc-service-item flex flex-col justify-start lg:pr-8 lg:pt-1"
          style={{ "--vc-delay": "0ms" } as CSSProperties}
        >
          <h2 className="font-display text-2xl font-black uppercase italic leading-[1.06] text-white sm:text-[1.75rem]">
            <span className="block whitespace-nowrap">Els nostres</span>
            <span className="block whitespace-nowrap">serveis</span>
          </h2>
          <div className="vc-service-bar mt-2 h-[3px] w-14 bg-[#dc2626]" />
        </div>

        {/* 2. Servei 1: JUNIOR TEAM PROMOCIÓ */}
        <div
          className="vc-service-item relative flex flex-col justify-between border-t border-white/10 pt-5 lg:border-t-0 lg:px-7 lg:pt-0"
          style={{ "--vc-delay": "180ms" } as CSSProperties}
        >
          <span
            aria-hidden="true"
            className="vc-service-slash hidden lg:block absolute left-0 -inset-y-1 w-[3px] bg-[#dc2626]"
            style={{ "--vc-slash-delay": "150ms" } as CSSProperties}
          />
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/images/icons/icon-trophy.png"
                alt=""
                aria-hidden="true"
                className="h-9 w-9 shrink-0 object-contain"
              />
              <h3 className="font-display text-base font-extrabold uppercase leading-tight text-white sm:text-[1.08rem]">
                Junior Team
                <br />
                Promoció
              </h3>
            </div>
            <p className="mt-2 text-[13px] leading-snug text-gray-200">
              Viu l&apos;experiència de la competició i fes els teus primers passos al rally.
            </p>
          </div>
          <div className="mt-3.5">
            <Link
              href="/junior-racing-team/experiencia"
              className="group inline-flex w-full max-w-[245px] items-center justify-center gap-2 rounded-md bg-[#fde012] px-4 py-2 font-display text-xs font-extrabold uppercase tracking-wide text-gray-950 shadow transition hover:bg-yellow-300 active:scale-[0.98]"
            >
              <span>Descobreix l&apos;experiència</span>
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-200 group-hover:translate-x-1"
              >
                &rarr;
              </span>
            </Link>
          </div>
        </div>

        {/* 3. Servei 2: CESSIÓ DEL FORD FOCUS */}
        <div
          className="vc-service-item relative flex flex-col justify-between border-t border-white/10 pt-5 lg:border-t-0 lg:px-7 lg:pt-0"
          style={{ "--vc-delay": "360ms" } as CSSProperties}
        >
          <span
            aria-hidden="true"
            className="vc-service-slash hidden lg:block absolute left-0 -inset-y-1 w-[3px] bg-[#dc2626]"
            style={{ "--vc-slash-delay": "330ms" } as CSSProperties}
          />
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/images/icons/icon-car.png"
                alt=""
                aria-hidden="true"
                className="h-8 w-10 shrink-0 object-contain"
              />
              <h3 className="font-display text-base font-extrabold uppercase leading-tight text-white sm:text-[1.08rem]">
                Cessió del
                <br />
                Ford Focus
              </h3>
            </div>
            <p className="mt-2 text-[13px] leading-snug text-gray-200">
              Cessió del Ford Focus de competició amb assistència inclosa, per a totes les edats.
            </p>
          </div>
          <div className="mt-3.5">
            <Link
              href="/junior-racing-team/ford-focus"
              className="group inline-flex w-full max-w-[245px] items-center justify-center gap-2 rounded-md bg-[#fde012] px-4 py-2 font-display text-xs font-extrabold uppercase tracking-wide text-gray-950 shadow transition hover:bg-yellow-300 active:scale-[0.98]"
            >
              <span>Veure fitxa tècnica</span>
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-200 group-hover:translate-x-1"
              >
                &rarr;
              </span>
            </Link>
          </div>
        </div>

        {/* 4. Servei 3: ASSISTÈNCIA TÈCNICA I MECÀNICA */}
        <div
          className="vc-service-item relative flex flex-col justify-between border-t border-white/10 pt-5 lg:border-t-0 lg:pl-7 lg:pt-0"
          style={{ "--vc-delay": "540ms" } as CSSProperties}
        >
          <span
            aria-hidden="true"
            className="vc-service-slash hidden lg:block absolute left-0 -inset-y-1 w-[3px] bg-[#dc2626]"
            style={{ "--vc-slash-delay": "510ms" } as CSSProperties}
          />
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/images/icons/icon-tools.png"
                alt=""
                aria-hidden="true"
                className="h-8 w-9 shrink-0 object-contain"
              />
              <h3 className="font-display text-base font-extrabold uppercase leading-tight text-white sm:text-[1.08rem]">
                Assistència tècnica
                <br />
                i mecànica
              </h3>
            </div>
            <p className="mt-2 text-[13px] leading-snug text-gray-200">
              Suport tècnic i mecànic de vehicles particulars en competició.
            </p>
          </div>
          <div className="mt-3.5">
            <Link
              href="/contacte?motiu=Assist%C3%A8ncia%20a%20particular"
              className="group inline-flex w-full max-w-[245px] items-center justify-center gap-2 rounded-md bg-[#fde012] px-4 py-2 font-display text-xs font-extrabold uppercase tracking-wide text-gray-950 shadow transition hover:bg-yellow-300 active:scale-[0.98]"
            >
              <span>Sol·licita servei</span>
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
