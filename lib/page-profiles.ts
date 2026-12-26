import type { Language } from "@/lib/i18n";

export const PAGE_PROFILE_TYPES = [
  { value: "general", labelAr: "صفحة عامة", labelEn: "General page" },
  { value: "creator", labelAr: "مبدع", labelEn: "Creator" },
  { value: "local_business", labelAr: "نشاط تجاري محلي", labelEn: "Local business" },
  { value: "service", labelAr: "خدمة محلية", labelEn: "Local service" },
] as const;

export type PageProfileType = (typeof PAGE_PROFILE_TYPES)[number]["value"];

export function isPageProfileType(value: string): value is PageProfileType {
  return PAGE_PROFILE_TYPES.some((item) => item.value === value);
}

export function getPageProfileTypeLabel(value: string, language: Language = "ar") {
  const item = PAGE_PROFILE_TYPES.find((candidate) => candidate.value === value);
  if (!item) return language === "en" ? "General page" : "صفحة عامة";
  return language === "en" ? item.labelEn : item.labelAr;
}
