import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userFollows } from "@/db/schema";

/** معرفات الأشخاص الذين يتابعهم المستخدم */
export async function getFollowingIds(userId: number): Promise<number[]> {
  const rows = await db
    .select({ id: userFollows.followedId })
    .from(userFollows)
    .where(eq(userFollows.followerId, userId));

  return rows.map((r) => r.id);
}