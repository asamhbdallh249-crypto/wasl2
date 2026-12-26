import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { charterAcceptances } from "@/db/schema";
import { CHARTER_ENFORCEMENT_START, CURRENT_CHARTER_VERSION } from "@/lib/charter-content";
export { CHARTER_WAIT_SECONDS, CHARTER_SECTIONS, CHARTER_ENFORCEMENT_START, CURRENT_CHARTER_VERSION } from "@/lib/charter-content";
export async function hasAcceptedCurrentCharter(userId: number, createdAt: Date) {
  if (createdAt < CHARTER_ENFORCEMENT_START) return true;
  const [acceptance] = await db.select({ userId: charterAcceptances.userId }).from(charterAcceptances)
    .where(and(eq(charterAcceptances.userId, userId), eq(charterAcceptances.charterVersion, CURRENT_CHARTER_VERSION))).limit(1);
  return Boolean(acceptance);
}
