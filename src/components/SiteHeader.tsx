"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import LiveBanner from "./LiveBanner";

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() || "/";

  const links = [
    { label: "Inici", href: "/" },
    { label: "Pilots", href: "/pilots" },
    { label: "Junior Racing Team", href: "/junior-racing-team" },
    { label: "Calendari", href: "/rallys" },
    { label: "Rally LIVE", href: "/live" },
    { label: "Contacte", href: "/contacte" },
  ];

  const isLinkActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <LiveBanner />
      <header className="sticky top-0 z-40 border-b-4 border-yellow-400 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:px-8">
          {/* Logo VelociCAT Junior Team (esquerra) */}
          <Link
            href="/"
            className="group flex w-fit shrink-0 flex-col leading-none transition hover:scale-[1.02] lg:justify-self-start"
            aria-label="VelociCAT Junior Team - Inici"
          >
            <span className="font-display text-3xl font-black italic tracking-tight text-red-600 sm:text-[2rem]">
              VELOCI<span className="text-yellow-400">CAT</span>
            </span>
            <span className="mt-0.5 flex items-center gap-1.5 text-[10px] font-extrabold uppercase italic tracking-[.22em] text-gray-900">
              <svg className="h-2.5 w-3.5 shrink-0" viewBox="0 0 16 10" aria-hidden="true">
                <rect x="0" y="0" width="4" height="5" fill="#111827" />
                <rect x="4" y="5" width="4" height="5" fill="#111827" />
                <rect x="8" y="0" width="4" height="5" fill="#111827" />
                <rect x="12" y="5" width="4" height="5" fill="#111827" />
              </svg>
              <span>Junior Team</span>
              <svg className="h-2.5 w-3.5 shrink-0" viewBox="0 0 16 10" aria-hidden="true">
                <rect x="0" y="0" width="4" height="5" fill="#eab308" />
                <rect x="4" y="5" width="4" height="5" fill="#eab308" />
                <rect x="8" y="0" width="4" height="5" fill="#eab308" />
                <rect x="12" y="5" width="4" height="5" fill="#eab308" />
              </svg>
            </span>
          </Link>

          {/* Navegació escriptori perfectament centrada al mig */}
          <nav
            className="hidden items-center justify-center gap-5 lg:flex lg:justify-self-center xl:gap-8"
            aria-label="Navegació principal"
          >
            {links.map(({ label, href }) => {
              const active = isLinkActive(href);
              const isLive = href === "/live";

              return (
                <Link
                  key={href}
                  href={href}
                  className={`relative whitespace-nowrap py-1.5 text-sm font-extrabold uppercase tracking-wide transition ${
                    isLive
                      ? "inline-flex items-center gap-1.5 text-red-600"
                      : active
                      ? "text-gray-950"
                      : "text-gray-800 hover:text-red-600"
                  }`}
                >
                  {isLive && <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse" />}
                  <span>{label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-0.5 h-[3px] rounded-full bg-red-600"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Espaiador dret per centrar exactament el menú en escriptori */}
          <div className="hidden lg:block" aria-hidden="true" />

          {/* Botó mòbil */}
          <button
            type="button"
            aria-label={open ? "Tancar menú" : "Obrir menú"}
            aria-controls="mobile-navigation"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="rounded-lg border-2 border-gray-900 px-3 py-1.5 font-black text-gray-900 lg:hidden"
          >
            {open ? "✕" : "☰"}
          </button>
        </div>

        {/* Navegació mòbil */}
        {open && (
          <nav
            id="mobile-navigation"
            aria-label="Navegació mòbil"
            className="border-t border-gray-200 bg-white px-4 pb-5 lg:hidden"
          >
            {links.map(({ label, href }) => {
              const active = isLinkActive(href);
              const isLive = href === "/live";
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between border-b border-gray-100 py-3 text-sm font-extrabold uppercase ${
                    active ? "text-red-600" : isLive ? "text-red-600" : "text-gray-800"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    {isLive && <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse" />}
                    {label}
                  </span>
                  {active && <span className="h-2 w-2 rounded-full bg-red-600" />}
                </Link>
              );
            })}
          </nav>
        )}
      </header>
    </>
  );
}
