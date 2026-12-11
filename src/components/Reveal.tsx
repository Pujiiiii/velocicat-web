"use client";

import { CSSProperties, ReactNode, useEffect, useRef } from "react";

export type RevealVariant = "up" | "left" | "right" | "scale" | "line-x" | "line-y" | "crown";

interface RevealProps {
  children?: ReactNode;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  mobileKeep?: boolean;
  className?: string;
  as?: "div" | "section" | "article" | "li" | "span";
}

export default function Reveal({
  children,
  variant = "up",
  delay = 0,
  duration,
  mobileKeep = false,
  className = "",
  as = "div",
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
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

    // Si l'element ja és dins la pantalla o per sobre en muntar-se, revelar-lo de seguida
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      const raf = requestAnimationFrame(show);
      return () => cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.96) {
            show();
            observer.unobserve(el);
            break;
          }
        }
      },
      {
        threshold: 0.05,
        rootMargin: "0px 0px -24px 0px",
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const style = {
    "--vc-delay": `${delay}ms`,
    ...(duration ? { "--vc-duration": `${duration}ms` } : {}),
  } as CSSProperties;

  const commonProps = {
    className: `vc-reveal ${className}`.trim(),
    style,
    "data-variant": variant,
    "data-mobile-keep": mobileKeep ? "true" : undefined,
  };

  if (as === "section") {
    return (
      <section ref={ref as React.RefObject<HTMLElement>} {...commonProps}>
        {children}
      </section>
    );
  }
  if (as === "article") {
    return (
      <article ref={ref as React.RefObject<HTMLElement>} {...commonProps}>
        {children}
      </article>
    );
  }
  if (as === "li") {
    return (
      <li ref={ref as React.RefObject<HTMLLIElement>} {...commonProps}>
        {children}
      </li>
    );
  }
  if (as === "span") {
    return (
      <span ref={ref as React.RefObject<HTMLSpanElement>} {...commonProps}>
        {children}
      </span>
    );
  }

  return (
    <div ref={ref as React.RefObject<HTMLDivElement>} {...commonProps}>
      {children}
    </div>
  );
}
