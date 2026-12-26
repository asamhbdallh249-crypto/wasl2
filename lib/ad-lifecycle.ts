import { and, eq, gt, isNull, lte, or } from "drizzle-orm";
import { db } from "@/db";
import {
  adAuditLogs,
  adCampaigns,
  adReviewHistory,
  advertiserAccounts,
  notifications,
} from "@/db/schema";

export async function syncScheduledCampaigns() {
  const now = new Date();
  await db.transaction(async (tx) => {
    const finished = await tx.select().from(adCampaigns)
      .where(and(
        or(eq(adCampaigns.status, "approved"), eq(adCampaigns.status, "paused")),
        lte(adCampaigns.endsAt, now),
      ))
      .for("update")
      .limit(100);

    for (const campaign of finished) {
      const [updated] = await tx.update(adCampaigns).set({
        status: "ended",
        pauseReason: "",
        updatedAt: now,
      }).where(and(
        eq(adCampaigns.id, campaign.id),
        or(eq(adCampaigns.status, "approved"), eq(adCampaigns.status, "paused")),
      )).returning({ id: adCampaigns.id });
      if (!updated) continue;

      await tx.insert(adReviewHistory).values({
        campaignId: campaign.id,
        reviewerUserId: null,
        decision: "ended",
        reason: "انتهت الفترة المجدولة.",
      });
      await tx.insert(adAuditLogs).values({
        actorUserId: null,
        actorRole: "system",
        accountId: campaign.accountId,
        campaignId: campaign.id,
        action: "campaign.ended",
        details: "انتهت الفترة المجدولة.",
      });
      const [account] = await tx.select().from(advertiserAccounts)
        .where(eq(advertiserAccounts.id, campaign.accountId)).limit(1);
      if (account?.ownerUserId) {
        await tx.insert(notifications).values({
          userId: account.ownerUserId,
          actorId: null,
          type: "ad_ended",
          text: `انتهت الحملة «${campaign.title}».`,
          link: "/advertising",
        });
      }
    }

    const started = await tx.select().from(adCampaigns)
      .where(and(
        eq(adCampaigns.status, "approved"),
        lte(adCampaigns.startsAt, now),
        gt(adCampaigns.endsAt, now),
        isNull(adCampaigns.startedNotifiedAt),
      ))
      .for("update")
      .limit(100);

    for (const campaign of started) {
      const [updated] = await tx.update(adCampaigns).set({
        startedNotifiedAt: now,
        updatedAt: now,
      }).where(and(
        eq(adCampaigns.id, campaign.id),
        eq(adCampaigns.status, "approved"),
        isNull(adCampaigns.startedNotifiedAt),
      )).returning({ id: adCampaigns.id });
      if (!updated) continue;
      const [account] = await tx.select().from(advertiserAccounts)
        .where(eq(advertiserAccounts.id, campaign.accountId)).limit(1);
      if (account?.ownerUserId) {
        await tx.insert(notifications).values({
          userId: account.ownerUserId,
          actorId: null,
          type: "ad_started",
          text: `بدأت الحملة «${campaign.title}».`,
          link: "/advertising",
        });
      }
    }
  });
}
