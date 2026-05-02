import { useAppStore } from "../../store/useAppStore";
import type { Language } from "../../types";

const OPTIONS: { value: Language; label: string; aria: string }[] = [
  { value: "auto", label: "Auto", aria: "Auto-detect language" },
  { value: "en", label: "EN", aria: "English" },
  { value: "zh", label: "中", aria: "Chinese" },
];

export function LanguageToggle() {
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);

  return (
    <div
      className="glass rounded-full h-10 flex items-center px-1 gap-0.5"
      role="radiogroup"
      aria-label="Reply language"
    >
      {OPTIONS.map((opt) => {
        const active = language === opt.value;
        return (
          <button
            key={opt.value}
            role="radio"
            aria-checked={active}
            aria-label={opt.aria}
            onClick={() => setLanguage(opt.value)}
            className={[
              "h-8 px-3 rounded-full text-[12.5px] font-medium tracking-tight",
              "transition-all duration-150 active:scale-95",
              active
                ? "bg-accent text-white shadow-sm"
                : "text-white/65 hover:text-white hover:bg-white/8",
            ].join(" ")}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
