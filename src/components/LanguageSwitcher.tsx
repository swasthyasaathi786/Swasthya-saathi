"use client";

import { useEffect, useState } from "react";

export type AppLanguage = "en" | "hi" | "ur" | "ml";

const STORAGE_KEY = "hayavox_lang";

const LANGUAGES: { code: AppLanguage; label: string; dir: "ltr" | "rtl" }[] = [
  { code: "en", label: "EN", dir: "ltr" },
  { code: "hi", label: "हिन्दी", dir: "ltr" },
  { code: "ur", label: "اردو", dir: "rtl" },
  { code: "ml", label: "മലയാളം", dir: "ltr" },
];

function applyDocumentLanguage(lang: AppLanguage) {
  if (typeof document === "undefined") return;
  const meta = LANGUAGES.find((item) => item.code === lang) ?? LANGUAGES[0];
  document.documentElement.lang = lang;
  document.documentElement.dir = meta.dir;
}

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const [lang, setLang] = useState<AppLanguage>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY) as AppLanguage | null;
    const initial: AppLanguage =
      saved && LANGUAGES.some((item) => item.code === saved) ? saved : "en";
    setLang(initial);
    applyDocumentLanguage(initial);
  }, []);

  const handleSelect = (next: AppLanguage) => {
    setLang(next);
    window.localStorage.setItem(STORAGE_KEY, next);
    applyDocumentLanguage(next);
    window.dispatchEvent(new CustomEvent("hayavox:lang-change", { detail: next }));
  };

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/30 p-1 text-xs ${className}`}
    >
      {LANGUAGES.map((item) => {
        const active = item.code === lang;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => handleSelect(item.code)}
            aria-pressed={active}
            className={`rounded-md px-2 py-1 font-medium transition ${
              active
                ? "bg-white text-slate-950"
                : "text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
