interface LaurelBadgeProps {
  position: number | null | undefined;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const MEDAL_META: Record<1 | 2 | 3, { src: string; label: string }> = {
  1: { src: "/images/medals/medal-1.png", label: "1r lloc" },
  2: { src: "/images/medals/medal-2.png", label: "2n lloc" },
  3: { src: "/images/medals/medal-3.png", label: "3r lloc" },
};

const SIZE_CLASS: Record<"xs" | "sm" | "md" | "lg", string> = {
  xs: "h-6 w-auto",
  sm: "h-8 w-auto",
  md: "h-10 w-auto",
  lg: "h-12 w-auto",
};

export default function LaurelBadge({ position, size = "md", className = "" }: LaurelBadgeProps) {
  if (position !== 1 && position !== 2 && position !== 3) return null;

  const meta = MEDAL_META[position];

  return (
    <img
      src={meta.src}
      alt={meta.label}
      title={meta.label}
      loading="lazy"
      decoding="async"
      className={`inline-block shrink-0 object-contain drop-shadow-xs ${SIZE_CLASS[size]} ${className}`}
    />
  );
}
