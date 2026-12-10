interface LaurelBadgeProps {
  position: number | null | undefined;
  size?: "sm" | "md" | "lg";
}

const MEDAL_STYLES: Record<
  1 | 2 | 3,
  {
    label: string;
    leafPrimary: string;
    leafAccent: string;
    textClass: string;
    bgClass: string;
  }
> = {
  1: {
    label: "1a posició · Or",
    leafPrimary: "#D97706",
    leafAccent: "#FACC15",
    textClass: "text-amber-600",
    bgClass: "bg-amber-50 border-amber-300",
  },
  2: {
    label: "2a posició · Plata",
    leafPrimary: "#64748B",
    leafAccent: "#CBD5E1",
    textClass: "text-slate-600",
    bgClass: "bg-slate-50 border-slate-300",
  },
  3: {
    label: "3a posició · Bronze",
    leafPrimary: "#9A3412",
    leafAccent: "#D97706",
    textClass: "text-orange-700",
    bgClass: "bg-orange-50 border-orange-300",
  },
};

export default function LaurelBadge({ position, size = "md" }: LaurelBadgeProps) {
  if (position !== 1 && position !== 2 && position !== 3) return null;

  const style = MEDAL_STYLES[position];
  const dims =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
      ? "h-12 w-12"
      : "h-10 w-10";

  return (
    <span
      title={style.label}
      aria-label={style.label}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border p-1 shadow-xs ${style.bgClass}`}
    >
      <svg className={dims} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        {/* Branca esquerra de llaurer */}
        <path
          d="M22 39C14 36 9 29 9 20.5C9 15 11.5 10 15.5 7"
          stroke={style.leafPrimary}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <ellipse cx="11.5" cy="11.5" rx="3.4" ry="1.8" transform="rotate(-35 11.5 11.5)" fill={style.leafAccent} stroke={style.leafPrimary} strokeWidth="0.9" />
        <ellipse cx="8.6" cy="17.5" rx="3.6" ry="1.9" transform="rotate(-15 8.6 17.5)" fill={style.leafAccent} stroke={style.leafPrimary} strokeWidth="0.9" />
        <ellipse cx="8.5" cy="24" rx="3.6" ry="1.9" transform="rotate(10 8.5 24)" fill={style.leafAccent} stroke={style.leafPrimary} strokeWidth="0.9" />
        <ellipse cx="11" cy="30.2" rx="3.5" ry="1.9" transform="rotate(32 11 30.2)" fill={style.leafAccent} stroke={style.leafPrimary} strokeWidth="0.9" />
        <ellipse cx="15.8" cy="35.3" rx="3.4" ry="1.8" transform="rotate(48 15.8 35.3)" fill={style.leafAccent} stroke={style.leafPrimary} strokeWidth="0.9" />
        <ellipse cx="14.5" cy="16.5" rx="2.8" ry="1.5" transform="rotate(28 14.5 16.5)" fill={style.leafPrimary} />
        <ellipse cx="14" cy="23.2" rx="2.8" ry="1.5" transform="rotate(45 14 23.2)" fill={style.leafPrimary} />
        <ellipse cx="16.2" cy="29.4" rx="2.8" ry="1.5" transform="rotate(60 16.2 29.4)" fill={style.leafPrimary} />

        {/* Branca dreta de llaurer */}
        <path
          d="M26 39C34 36 39 29 39 20.5C39 15 36.5 10 32.5 7"
          stroke={style.leafPrimary}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <ellipse cx="36.5" cy="11.5" rx="3.4" ry="1.8" transform="rotate(35 36.5 11.5)" fill={style.leafAccent} stroke={style.leafPrimary} strokeWidth="0.9" />
        <ellipse cx="39.4" cy="17.5" rx="3.6" ry="1.9" transform="rotate(15 39.4 17.5)" fill={style.leafAccent} stroke={style.leafPrimary} strokeWidth="0.9" />
        <ellipse cx="39.5" cy="24" rx="3.6" ry="1.9" transform="rotate(-10 39.5 24)" fill={style.leafAccent} stroke={style.leafPrimary} strokeWidth="0.9" />
        <ellipse cx="37" cy="30.2" rx="3.5" ry="1.9" transform="rotate(-32 37 30.2)" fill={style.leafAccent} stroke={style.leafPrimary} strokeWidth="0.9" />
        <ellipse cx="32.2" cy="35.3" rx="3.4" ry="1.8" transform="rotate(-48 32.2 35.3)" fill={style.leafAccent} stroke={style.leafPrimary} strokeWidth="0.9" />
        <ellipse cx="33.5" cy="16.5" rx="2.8" ry="1.5" transform="rotate(-28 33.5 16.5)" fill={style.leafPrimary} />
        <ellipse cx="34" cy="23.2" rx="2.8" ry="1.5" transform="rotate(-45 34 23.2)" fill={style.leafPrimary} />
        <ellipse cx="31.8" cy="29.4" rx="2.8" ry="1.5" transform="rotate(-60 31.8 29.4)" fill={style.leafPrimary} />

        {/* Llaç inferior */}
        <path d="M20.5 38.5L24 41.5L27.5 38.5" stroke={style.leafPrimary} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

        {/* Número central del podi */}
        <text
          x="24"
          y="27"
          textAnchor="middle"
          fill={style.leafPrimary}
          fontSize="14"
          fontWeight="900"
          fontStyle="italic"
          fontFamily="Arial, sans-serif"
        >
          {position}
        </text>
      </svg>
    </span>
  );
}
