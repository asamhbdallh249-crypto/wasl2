import { and, eq, gt, gte, inArray, lt, sql } from "drizzle-orm";
import { isIP } from "node:net";
import { db } from "@/db";
import {
  adCampaigns,
  adCreatives,
  adEvents,
  adPlacements,
  adPricing,
  adWalletLedger,
} from "@/db/schema";
import { syncScheduledCampaigns } from "@/lib/ad-lifecycle";

export const AD_OBJECTIVES = [
  ["brand_awareness", "الوعي بالعلامة التجارية"],
  ["reach", "الوصول"],
  ["website_visits", "زيارات الموقع"],
  ["engagement", "التفاعل"],
  ["video_views", "مشاهدات الفيديو"],
  ["local_business", "الترويج لنشاط محلي"],
  ["product_service", "الترويج لمنتج أو خدمة"],
  ["event_promotion", "الترويج لفعالية"],
] as const;

export type AdEventType = "impression" | "click" | "video_view" | "engagement";

// Delivery remains off until billable events can be verified and settled server-side.
export const AD_METERING_READY = false;

export function parsePublicUrl(value: string) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (url.username || url.password) return null;
    const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
    if (
      hostname === "localhost" ||
      hostname === "localhost." ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".local") ||
      isIP(hostname)
    ) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function isValidCreative(data: string, mimeType: string) {
  if (data.length > 5_500_000) return false;
  const match = /^data:(image\/(?:jpeg|png|webp)|video\/(?:mp4|webm));base64,([A-Za-z0-9+/]+=*)$/.exec(data);
  if (!match || match[1] !== mimeType) return false;
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length > 4_000_000) return false;
  if (mimeType === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8;
  if (mimeType === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === "image/webp") return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (mimeType === "video/mp4") return bytes.toString("ascii", 4, 8) === "ftyp";
  return mimeType === "video/webm" && bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
}

export async function getMainFeedAds(viewerId: number) {
  if (!AD_METERING_READY) return [];
  await syncScheduledCampaigns();
  const now = new Date();
  const [[placement], [pricing]] = await Promise.all([
    db.select().from(adPlacements)
      .where(and(eq(adPlacements.key, "main_feed"), eq(adPlacements.enabled, true)))
      .limit(1),
    db.select().from(adPricing).where(eq(adPricing.id, 1)).limit(1),
  ]);
  if (!placement || !pricing) return [];

  const activeCampaignCondition = and(
    eq(adPlacements.key, "main_feed"),
    eq(adPlacements.enabled, true),
    eq(adCampaigns.status, "approved"),
    lt(adCampaigns.startsAt, now),
    gt(adCampaigns.endsAt, now),
  );
  const [activeCount] = await db.select({
    count: sql<number>`count(*)::int`,
  }).from(adCampaigns)
    .innerJoin(adPlacements, eq(adPlacements.id, adCampaigns.placementId))
    .where(activeCampaignCondition);
  if (!activeCount?.count) return [];

  const candidateOffset = Math.floor(now.getTime() / (5 * 60 * 1000)) * 30 % activeCount.count;
  const candidateQuery = () => db
    .select({
      campaign: adCampaigns,
    })
    .from(adCampaigns)
    .innerJoin(adPlacements, eq(adPlacements.id, adCampaigns.placementId))
    .where(activeCampaignCondition)
    .orderBy(adCampaigns.id);
  let rows = await candidateQuery().limit(30).offset(candidateOffset);
  if (candidateOffset > 0 && rows.length < 30) {
    rows = [...rows, ...await candidateQuery().limit(30 - rows.length)];
  }

  if (!rows.length) return [];
  const campaignIds = rows.map((row) => row.campaign.id);
  const accountIds = [...new Set(rows.map((row) => row.campaign.accountId))];
  const [spendingRows, balanceRows, recentRows] = await Promise.all([
    db.select({
      campaignId: adWalletLedger.campaignId,
      spent: sql<string>`coalesce(sum(-${adWalletLedger.amountMicros}),0)::text`,
      today: sql<string>`coalesce(sum(case when ${adWalletLedger.createdAt} >= date_trunc('day', now()) then -${adWalletLedger.amountMicros} else 0 end),0)::text`,
    }).from(adWalletLedger)
      .where(and(
        inArray(adWalletLedger.campaignId, campaignIds),
        eq(adWalletLedger.entryType, "charge"),
      ))
      .groupBy(adWalletLedger.campaignId),
    db.select({
      accountId: adWalletLedger.accountId,
      balance: sql<string>`coalesce(sum(${adWalletLedger.amountMicros}),0)::text`,
    }).from(adWalletLedger)
      .where(inArray(adWalletLedger.accountId, accountIds))
      .groupBy(adWalletLedger.accountId),
    db.select({ campaignId: adEvents.campaignId })
      .from(adEvents)
      .where(and(
        inArray(adEvents.campaignId, campaignIds),
        eq(adEvents.viewerUserId, viewerId),
        eq(adEvents.eventType, "impression"),
        gte(adEvents.createdAt, new Date(now.getTime() - placement.frequencyCapHours * 60 * 60 * 1000)),
      ))
      .groupBy(adEvents.campaignId),
  ]);
  const spendingByCampaign = new Map(
    spendingRows.map((row) => [row.campaignId, { spent: BigInt(row.spent), today: BigInt(row.today) }]),
  );
  const balanceByAccount = new Map(
    balanceRows.map((row) => [row.accountId, BigInt(row.balance)]),
  );
  const recentlySeen = new Set(recentRows.map((row) => row.campaignId));
  const visible = [];
  for (const row of rows) {
    const activeRate = row.campaign.billingModel === "cpm" ? pricing?.cpmMinor : pricing?.cpcMinor;
    if (activeRate === null || activeRate === undefined) continue;
    const spent = spendingByCampaign.get(row.campaign.id) ?? { spent: 0n, today: 0n };
    const spentMicros = spent.spent;
    const totalBudgetMicros = BigInt(row.campaign.totalBudgetMinor) * 10_000n;
    if (spentMicros >= totalBudgetMicros) continue;
    if (
      row.campaign.dailyBudgetMinor !== null &&
      spent.today >= BigInt(row.campaign.dailyBudgetMinor) * 10_000n
    ) continue;

    const deliveryRate = row.campaign.billingModel === "cpm"
      ? BigInt(activeRate) * 10n
      : BigInt(activeRate) * 10_000n;
    if ((balanceByAccount.get(row.campaign.accountId) ?? 0n) < deliveryRate) continue;
    if (!recentlySeen.has(row.campaign.id)) visible.push(row);
  }
  const selected = visible.slice(0, placement.maxAdsPerFeed);
  if (!selected.length) return [];
  const creatives = await db.select({
    campaignId: adCreatives.campaignId,
    mediaKind: adCreatives.mediaKind,
    mimeType: adCreatives.mimeType,
    altText: adCreatives.altText,
  }).from(adCreatives)
    .where(inArray(adCreatives.campaignId, selected.map((row) => row.campaign.id)));
  const creativeByCampaign = new Map(creatives.map((creative) => [creative.campaignId, creative]));
  return selected.flatMap((row) => {
    const creative = creativeByCampaign.get(row.campaign.id);
    return creative ? [{ ...row, creative }] : [];
  });
}
