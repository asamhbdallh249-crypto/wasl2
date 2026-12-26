"use client";

import UiIcon from "@/components/UiIcon";
import { useTheme } from "@/components/ThemeProvider";
import { useLanguage } from "@/components/LanguageProvider";

export default function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const { language } = useLanguage();
  const isDark = theme === "dark";
  const isEnglish = language === "en";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={isDark
        ? (isEnglish ? "Switch to light mode" : "التبديل إلى الوضع النهاري")
        : (isEnglish ? "Switch to dark mode" : "التبديل إلى الوضع الليلي")}
      className={
        className ??
        "wasl-dropdown-row mt-3 flex min-h-12 w-full min-w-0 items-center gap-3 rounded-2xl border border-[var(--wasl-line)] p-3 text-start font-semibold"
      }
    >
      <span className="wasl-menu-icon shrink-0">
        <UiIcon name={isDark ? "sun" : "moon"} size={20} />
      </span>
      <span className="min-w-0 flex-1">
        {isDark
          ? (isEnglish ? "Light mode" : "الوضع النهاري")
          : (isEnglish ? "Dark mode" : "الوضع الليلي")}
      </span>
      <span className="shrink-0 text-xs text-[var(--wasl-muted)]">
        {isDark
          ? (isEnglish ? "On" : "مفعّل")
          : (isEnglish ? "Available" : "متاح")}
      </span>
    </button>
  );
}
