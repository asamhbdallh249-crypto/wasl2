"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { translate, type Language, type TranslationKey } from "@/lib/i18n";

const STORAGE_KEY = "wasl-language";
const LANGUAGE_SYNC_EVENT = "wasl-language-change";

type LanguageContextValue = {
  language: Language;
  direction: "rtl" | "ltr";
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function applyLanguage(language: Language) {
  const root = document.documentElement;
  root.lang = language;
  root.dir = language === "ar" ? "rtl" : "ltr";
  root.dataset.language = language;
}

function persistLanguage(language: Language) {
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Cookie persistence below remains available if localStorage is blocked.
  }
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${STORAGE_KEY}=${language}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  } catch {
    // The in-memory preference remains active for this page.
  }
  window.dispatchEvent(new CustomEvent<Language>(LANGUAGE_SYNC_EVENT, { detail: language }));
}

export function LanguageProvider({
  children,
  initialLanguage = "ar",
}: {
  children: ReactNode;
  initialLanguage?: Language;
}) {
  const [language, setLanguageState] = useState<Language>(initialLanguage);

  useEffect(() => {
    applyLanguage(initialLanguage);

    function syncLanguage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY) return;
      const next: Language = event.newValue === "en" ? "en" : "ar";
      applyLanguage(next);
      setLanguageState(next);
      persistLanguage(next);
    }

    function syncLanguageInTab(event: Event) {
      const next = (event as CustomEvent<Language>).detail;
      if (next !== "ar" && next !== "en") return;
      applyLanguage(next);
      setLanguageState(next);
    }

    window.addEventListener("storage", syncLanguage);
    window.addEventListener(LANGUAGE_SYNC_EVENT, syncLanguageInTab);
    return () => {
      window.removeEventListener("storage", syncLanguage);
      window.removeEventListener(LANGUAGE_SYNC_EVENT, syncLanguageInTab);
    };
  }, [initialLanguage]);

  const setLanguage = useCallback((next: Language) => {
    applyLanguage(next);
    setLanguageState(next);
    persistLanguage(next);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === "ar" ? "en" : "ar");
  }, [language, setLanguage]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      direction: language === "ar" ? "rtl" : "ltr",
      setLanguage,
      toggleLanguage,
      t: (key: TranslationKey) => translate(language, key),
    }),
    [language, setLanguage, toggleLanguage],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage must be used within LanguageProvider");
  return value;
}
