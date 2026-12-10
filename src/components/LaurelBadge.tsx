interface LaurelBadgeProps {
  position: number | null | undefined;
  size?: "sm" | "md" | "lg";
}

const MEDAL_STYLES: Record<
  1 | 2 | 3,
  {
    label: string;
    gradient: string;
    numberClass: string;
  }
> = {
  1: {
    label: "1a posició · Or",
    gradient: "linear-gradient(135deg, #92400e 0%, #eab308 38%, #facc15 58%, #b45309 100%)",
    numberClass: "text-amber-600",
  },
  2: {
    label: "2a posició · Plata",
    gradient: "linear-gradient(135deg, #475569 0%, #94a3b8 40%, #cbd5e1 60%, #64748b 100%)",
    numberClass: "text-slate-600",
  },
  3: {
    label: "3a posició · Bronze",
    gradient: "linear-gradient(135deg, #7c2d12 0%, #c2410c 40%, #ea580c 60%, #9a3412 100%)",
    numberClass: "text-orange-800",
  },
};

export default function LaurelBadge({ position, size = "md" }: LaurelBadgeProps) {
  if (position !== 1 && position !== 2 && position !== 3) return null;

  const style = MEDAL_STYLES[position];
  const wrapperDims =
    size === "sm"
      ? "h-10 w-11"
      : size === "lg"
      ? "h-14 w-16"
      : "h-12 w-14";
  const numberSize =
    size === "sm"
      ? "text-sm"
      : size === "lg"
      ? "text-xl"
      : "text-lg";

  return (
    <span
      title={style.label}
      aria-label={style.label}
      className={`relative inline-flex shrink-0 items-center justify-center ${wrapperDims}`}
    >
      {/* Corona de llaurer exacta tenyida amb gradient metàl·lic Or / Plata / Bronze */}
      <span
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background: style.gradient,
          maskImage: "url('/images/laurel-wreath.png')",
          WebkitMaskImage: "url('/images/laurel-wreath.png')",
          maskSize: "contain",
          WebkitMaskSize: "contain",
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
          maskPosition: "center",
          WebkitMaskPosition: "center",
        }}
      />
      {/* Número de posició centrat dins la corona */}
      <span
        className={`relative pb-1 font-display font-black italic leading-none ${numberSize} ${style.numberClass}`}
      >
        {position}
      </span>
    </span>
  );
}
