import { and, count, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { earnings, friendships, notifications, userFollows } from "@/db/schema";

export async function getFriendIds(userId: number): Promise<number[]> {
  const rows = await db
    .select()
    .from(friendships)
    .where(
      and(
        eq(friendships.status, "accepted"),
        or(
          eq(friendships.requesterId, userId),
          eq(friendships.addresseeId, userId),
        ),
      ),
    );
  return rows.map((r) =>
    r.requesterId === userId ? r.addresseeId : r.requesterId,
  );
}

export type FriendState = "self" | "friends" | "sent" | "received" | "none";

export async function getFriendState(
  me: number,
  other: number,
): Promise<{ state: FriendState; id?: number }> {
  if (me === other) return { state: "self" };
  const rows = await db
    .select()
    .from(friendships)
    .where(
      or(
        and(
          eq(friendships.requesterId, me),
          eq(friendships.addresseeId, other),
        ),
        and(
          eq(friendships.requesterId, other),
          eq(friendships.addresseeId, me),
        ),
      ),
    )
    .limit(1);
  const r = rows[0];
  if (!r) return { state: "none" };
  if (r.status === "accepted") return { state: "friends", id: r.id };
  return {
    state: r.requesterId === me ? "sent" : "received",
    id: r.id,
  };
}

export async function notify(
  userId: number,
  actorId: number | null,
  type: string,
  text: string,
  link = "/",
) {
  if (actorId === userId) return;
  await db.insert(notifications).values({ userId, actorId, type, text, link });
}

export async function credit(
  userId: number,
  amount: number,
  source: string,
  note = "",
) {
  if (!(amount > 0)) return;
  await db
    .insert(earnings)
    .values({ userId, amount: amount.toFixed(2), source, note });
}

export async function getUserFollowState(followerId: number, followedId: number): Promise<boolean> {
  if (followerId === followedId) return false;
  const [row] = await db
    .select({ followerId: userFollows.followerId })
    .from(userFollows)
    .where(and(eq(userFollows.followerId, followerId), eq(userFollows.followedId, followedId)))
    .limit(1);
  return Boolean(row);
}

export async function getUserFollowerCount(userId: number): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(userFollows)
    .where(eq(userFollows.followedId, userId));
  return row.total;
}
