import { cookies } from "next/headers";
import type { Language } from "@/lib/i18n";

/** Resolves the language selected by the existing LanguageProvider cookie. */
export async function getServerLanguage(): Promise<Language> {
  const cookieStore = await cookies();
  return cookieStore.get("wasl-language")?.value === "en" ? "en" : "ar";
}

/** Keeps Arabic as the default while allowing server-rendered pages to localize copy. */
export function localize(language: Language, arabic: string, english: string): string {
  return language === "en" ? english : arabic;
}
