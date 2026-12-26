"use client";

import { useLanguage } from "@/components/LanguageProvider";

export default function LanguageToggle({ fullWidth = false }: { fullWidth?: boolean }) {
  const { language, toggleLanguage, t } = useLanguage();
  const label = language === "ar" ? t("switchToEnglish") : t("switchToArabic");

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className={`wasl-language-toggle${fullWidth ? " wasl-language-toggle-wide" : ""}`}
      aria-label={label}
      title={label}
    >
      <span aria-hidden="true" className="wasl-language-toggle-mark">文</span>
      <span>{t("switchLanguage")}</span>
    </button>
  );
}
