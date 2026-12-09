"use client";

import Link from "next/link";
import { useState } from "react";
import LiveBanner from "./LiveBanner";

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const links = [
    ["L'escuderia", "/escuderia"],
    ["Flota", "/flota"],
    ["Calendari", "/rallys"],
    ["Rally LIVE", "/live"],
    ["Resultats", "/resultats"],
    ["Actualitat", "/noticies"],
    ["Galeria", "/galeria"],
    ["Pilots", "/pilots"],
  ];

  return (
    <>
      <LiveBanner />
      <header className="sticky top-0 z-40 border-b-4 border-yellow-400 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="shrink-0 text-3xl font-black italic tracking-tighter text-red-600 transition hover:scale-105">
            VELOCI<span className="text-yellow-400">CAT</span>
          </Link>

          <nav className="hidden items-center gap-4 xl:gap-5 lg:flex">
            {links.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className={
                  "whitespace-nowrap text-xs xl:text-sm font-black uppercase tracking-wide transition hover:text-red-600 " +
                  (href === "/live"
                    ? "inline-flex items-center gap-1.5 text-red-600 font-extrabold"
                    : "text-gray-700")
                }
              >
                {href === "/live" && (
                  <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse" />
                )}
                {label}
              </Link>
            ))}
            <div className="flex items-center gap-2 pl-1">
              <Link
                href="/uneix-te"
                className="whitespace-nowrap rounded bg-yellow-400 px-3.5 py-2 text-xs xl:text-sm font-black uppercase text-red-700 shadow-sm transition hover:bg-yellow-300"
              >
                Corre amb nosaltres
              </Link>
              <Link
                href="/contacte"
                className="whitespace-nowrap rounded bg-gray-900 px-3.5 py-2 text-xs xl:text-sm font-black uppercase text-white shadow-sm transition hover:bg-red-600"
              >
                Contacte
              </Link>
            </div>
          </nav>

          <button
            aria-label={open ? "Tancar menú" : "Obrir menú"}
            aria-controls="mobile-navigation"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="rounded border-2 border-gray-900 px-3 py-2 font-black lg:hidden"
          >
            ☰
          </button>
        </div>

        {open && (
          <nav
            id="mobile-navigation"
            aria-label="Navegació mòbil"
            className="border-t bg-white px-4 pb-5 lg:hidden"
          >
            {links.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className="block border-b py-3 font-black uppercase"
              >
                {label}
              </Link>
            ))}
            <div className="mt-4 grid gap-2.5">
              <Link
                href="/uneix-te"
                onClick={() => setOpen(false)}
                className="block rounded bg-yellow-400 px-4 py-3 text-center font-black uppercase text-red-700"
              >
                Corre amb nosaltres
              </Link>
              <Link
                href="/contacte"
                onClick={() => setOpen(false)}
                className="block rounded bg-red-600 px-4 py-3 text-center font-black uppercase text-white"
              >
                Contacte
              </Link>
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
