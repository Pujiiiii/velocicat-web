"use client";

import Link from "next/link";

interface ConsentCheckboxesProps {
  idPrefix: string;
  privacyAccepted: boolean;
  onPrivacyChange: (checked: boolean) => void;
  marketingOptIn: boolean;
  onMarketingChange: (checked: boolean) => void;
  theme?: "dark" | "light";
}

export default function ConsentCheckboxes({
  idPrefix,
  privacyAccepted,
  onPrivacyChange,
  marketingOptIn,
  onMarketingChange,
  theme = "dark",
}: ConsentCheckboxesProps) {
  const isDark = theme === "dark";
  const boxClass = isDark
    ? "space-y-3 rounded-xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-gray-300"
    : "space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4 text-xs leading-relaxed text-gray-700";
  const linkClass = isDark
    ? "font-bold text-yellow-400 underline hover:text-yellow-300"
    : "font-bold text-red-600 underline hover:text-red-700";
  const checkboxClass = isDark
    ? "mt-0.5 h-4 w-4 shrink-0 rounded border-gray-600 bg-gray-900 accent-yellow-400 cursor-pointer"
    : "mt-0.5 h-4 w-4 shrink-0 rounded border-gray-400 bg-white accent-red-600 cursor-pointer";

  return (
    <div className={boxClass}>
      <label htmlFor={`${idPrefix}-privacy`} className="flex items-start gap-2.5 cursor-pointer">
        <input
          id={`${idPrefix}-privacy`}
          name="privacyAccepted"
          type="checkbox"
          required
          checked={privacyAccepted}
          onChange={(e) => onPrivacyChange(e.target.checked)}
          className={checkboxClass}
        />
        <span>
          He llegit i accepto la{" "}
          <Link href="/privacitat" target="_blank" className={linkClass}>
            Política de Privacitat
          </Link>{" "}
          i resto informat/da del tractament de les meves dades personals per part de VelociCAT per atendre aquesta sol·licitud.{" "}
          <span className={isDark ? "font-black text-yellow-400" : "font-black text-red-600"}>*</span>
        </span>
      </label>

      <label htmlFor={`${idPrefix}-marketing`} className="flex items-start gap-2.5 cursor-pointer">
        <input
          id={`${idPrefix}-marketing`}
          name="marketingOptIn"
          type="checkbox"
          checked={marketingOptIn}
          onChange={(e) => onMarketingChange(e.target.checked)}
          className={checkboxClass}
        />
        <span>
          Autoritzo VelociCAT a enviar-me comunicacions comercials, novetats, llançaments de nous vehicles i promocions de curses per correu electrònic{" "}
          <span className={isDark ? "text-gray-400" : "text-gray-500"}>(opcional)</span>.
        </span>
      </label>
    </div>
  );
}
