import { cache } from "react";
import { db } from "@/db";
import { settings } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth";

export const DEFAULT_SETTINGS = {
  siteName: "وصل | WASL",
  earningsVisible: "false", // الإعداد العام لإظهار الأرباح
  perLike: "0.01",
  perComment: "0.05",
  perShare: "0.10",
  currency: "$",
  announcement: "",
};

export type SiteSettings = {
  siteName: string;
  earningsVisible: boolean;
  perLike: number;
  perComment: number;
  perShare: number;
  currency: string;
  announcement: string;
};

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const rows = await db.select().from(settings);
  const map: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const r of rows) map[r.key] = r.value;
  if (map.siteName === "Osamabook" || map.siteName === "فيسبوك" || map.siteName === "Wasl | وَصل") {
    map.siteName = DEFAULT_SETTINGS.siteName;
  }
  return {
    siteName: map.siteName,
    earningsVisible: map.earningsVisible === "true",
    perLike: Number(map.perLike) || 0,
    perComment: Number(map.perComment) || 0,
    perShare: Number(map.perShare) || 0,
    currency: map.currency,
    announcement: map.announcement,
  };
});

export async function setSetting(key: string, value: string) {
  await db
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } });
}

/** هل يحق لهذا المستخدم رؤية قسم الأرباح؟ (يتحكم به المدير) */
export function canSeeEarnings(user: CurrentUser, s: SiteSettings) {
  if (user.role === "admin") return true;
  if (user.earningsMode === "show") return true;
  if (user.earningsMode === "hide") return false;
  return s.earningsVisible;
}
