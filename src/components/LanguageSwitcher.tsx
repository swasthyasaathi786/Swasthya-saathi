"use client";

import React, { useEffect } from "react";
import type { LangCode } from "../translations";

interface LanguageSwitcherProps {
  value: LangCode;
  onChange: (lang: LangCode) => void;
  className?: string;
}

const LANGUAGES: { code: LangCode; label: string }[] = [
  { code: "en", label: "English" },
  { code: "ur", label: "اردو" },
  { code: "hi", label: "हिंदी" },
  { code: "ml", label: "മലയാളം" },
];

export function LanguageSwitcher({
  value,
  onChange,
  className = "",
}: LanguageSwitcherProps) {
  useEffect(() => {
    document.documentElement.lang = value;
    document.documentElement.dir = value === "ur" ? "rtl" : "ltr";
  }, [value]);

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 p-1 ${className}`}
    >
      {LANGUAGES.map((lang) => {
        const active = lang.code === value;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => onChange(lang.code)}
            aria-pressed={active}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              active
                ? "bg-emerald-600 text-white"
                : "text-slate-300 hover:bg-slate-800 hover:text-white"
            }}
          >
            {lang.label}
          </button>
        );
      })}
    </div>
  );
}
