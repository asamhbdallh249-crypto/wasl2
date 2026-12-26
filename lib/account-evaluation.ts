import { and, count, eq, gte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { comments, postLikes, posts, userFollows } from "@/db/schema";

export type AccountEvaluation = {
  level: string;
  message: string;
  insufficientData: boolean;
};

const LEVELS = [
  {
    minimum: 80,
    level: "⭐ استثنائي",
    message:
      "حسابك متألق! أنت تقدم محتوى مميزاً وتحقق تفاعلاً رائعاً. واصل إبداعك.",
  },
  {
    minimum: 60,
    level: "🟢 نشط جداً",
    message: "حسابك نشط ومؤثر، وتفاعلك ينمو بشكل جميل. استمر في هذا التقدم.",
  },
  {
    minimum: 35,
    level: "🔵 نشط",
    message: "حضورك جيد، ولديك فرصة للوصول إلى مستوى أعلى. واصل المشاركة والتفاعل.",
  },
  {
    minimum: 15,
    level: "🟡 يحتاج إلى تنشيط",
    message:
      "نثق أن لديك الكثير لتقدمه! زد مشاركاتك وتفاعلك لتمنح حسابك حضوراً أقوى.",
  },
  {
    minimum: 0,
    level: "🟠 بداية الانطلاق",
    message:
      "كل حساب مميز يبدأ بخطوة. ابدأ بالنشر والتواصل، ودع حضورك ينمو تدريجياً.",
  },
] as const;

const INSUFFICIENT_DATA: AccountEvaluation = {
  level: "🌱 رحلتك تبدأ هنا",
  message:
    "نحتاج إلى مزيد من النشاط والبيانات لنقدم تقييماً أدق. ابدأ بالنشر والتفاعل، فكل خطوة تصنع فرقاً.",
  insufficientData: true,
};

export async function getAccountEvaluation(
  userId: number,
  accountCreatedAt: Date,
): Promise<AccountEvaluation> {
  const now = new Date();
  const today = new Date(now);
  today.setUTCHours(0, 0, 0, 0);
  const recentStart = new Date(today);
  recentStart.setUTCDate(recentStart.getUTCDate() - 13);
  const windowStart = new Date(today);
  windowStart.setUTCDate(windowStart.getUTCDate() - 29);
  const previousStart = new Date(recentStart);
  previousStart.setUTCDate(previousStart.getUTCDate() - 14);
  const sharedSource = alias(posts, "evaluation_shared_source");

  const [
    postDays,
    likeTotals,
    commentDays,
    shareDays,
    followerDays,
    [lifetimePostTotals],
  ] = await db.transaction(
    async (tx) =>
      Promise.all([
        tx
          .select({
            day: sql<string>`to_char(${posts.createdAt}, 'YYYY-MM-DD')`,
            posts: count(),
            views: sql<number>`coalesce(sum(${posts.views}), 0)::int`,
          })
          .from(posts)
          .where(and(eq(posts.userId, userId), gte(posts.createdAt, windowStart)))
          .groupBy(sql`to_char(${posts.createdAt}, 'YYYY-MM-DD')`),
        tx
          .select({ likes: count() })
          .from(postLikes)
          .innerJoin(posts, eq(posts.id, postLikes.postId))
          .where(and(eq(posts.userId, userId), gte(posts.createdAt, recentStart))),
        tx
          .select({
            day: sql<string>`to_char(${comments.createdAt}, 'YYYY-MM-DD')`,
            comments: count(),
          })
          .from(comments)
          .innerJoin(posts, eq(posts.id, comments.postId))
          .where(
            and(
              eq(posts.userId, userId),
              eq(comments.isHidden, false),
              gte(comments.createdAt, windowStart),
            ),
          )
          .groupBy(sql`to_char(${comments.createdAt}, 'YYYY-MM-DD')`),
        tx
          .select({
            day: sql<string>`to_char(${posts.createdAt}, 'YYYY-MM-DD')`,
            shares: count(),
          })
          .from(posts)
          .innerJoin(sharedSource, eq(sharedSource.id, posts.sharedPostId))
          .where(and(eq(sharedSource.userId, userId), gte(posts.createdAt, windowStart)))
          .groupBy(sql`to_char(${posts.createdAt}, 'YYYY-MM-DD')`),
        tx
          .select({
            day: sql<string>`to_char(${userFollows.createdAt}, 'YYYY-MM-DD')`,
            followers: count(),
          })
          .from(userFollows)
          .where(
            and(
              eq(userFollows.followedId, userId),
              gte(userFollows.createdAt, windowStart),
            ),
          )
          .groupBy(sql`to_char(${userFollows.createdAt}, 'YYYY-MM-DD')`),
        tx
          .select({ posts: count() })
          .from(posts)
          .where(eq(posts.userId, userId)),
      ]),
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );

  const ageInDays = Math.floor(
    (today.getTime() - accountCreatedAt.getTime()) / 86_400_000,
  );
  const totalPosts = Number(lifetimePostTotals.posts);
  if (ageInDays < 14 || totalPosts < 2) return INSUFFICIENT_DATA;

  const rows = new Map<
    string,
    { posts: number; views: number; comments: number; shares: number; followers: number }
  >();

  for (const postDay of postDays) {
    rows.set(postDay.day, {
      posts: Number(postDay.posts),
      views: Number(postDay.views),
      comments: 0,
      shares: 0,
      followers: 0,
    });
  }

  function getDay(day: string) {
    const row = rows.get(day) ?? {
      posts: 0,
      views: 0,
      comments: 0,
      shares: 0,
      followers: 0,
    };
    rows.set(day, row);
    return row;
  }

  for (const row of commentDays) getDay(row.day).comments = Number(row.comments);
  for (const row of shareDays) getDay(row.day).shares = Number(row.shares);
  for (const row of followerDays) getDay(row.day).followers = Number(row.followers);

  let recentPosts = 0;
  let activePublishDays = 0;
  let recentViews = 0;
  let recentComments = 0;
  let recentShares = 0;
  let recentFollowers = 0;
  let recentActivity = 0;
  let previousActivity = 0;

  for (const [dayKey, row] of rows) {
    const day = new Date(`${dayKey}T00:00:00.000Z`);
    if (day >= recentStart && day <= today) {
      recentPosts += row.posts;
      activePublishDays += row.posts > 0 ? 1 : 0;
      recentViews += row.views;
      recentComments += row.comments;
      recentShares += row.shares;
      recentFollowers += row.followers;
      recentActivity += row.posts + row.comments + row.shares + row.followers;
    } else if (day >= previousStart && day < recentStart) {
      previousActivity += row.posts + row.comments + row.shares + row.followers;
    }
  }

  const engagementPerPost =
    (Number(likeTotals[0]?.likes ?? 0) + recentComments + recentShares) /
    Math.max(recentPosts, 1);
  const averageViewsPerPost = recentViews / Math.max(recentPosts, 1);
  const publishingPoints = Math.min(
    20,
    activePublishDays * 2 + Math.min(recentPosts, 6),
  );
  const engagementPoints = Math.min(25, Math.round(engagementPerPost * 5));
  const viewsPoints = Math.min(20, Math.round(averageViewsPerPost / 25));
  const followerPoints = Math.min(15, recentFollowers * 3);

  let trendPoints = 0;
  if (recentActivity > 0) {
    if (previousActivity === 0) {
      trendPoints = 12;
    } else {
      const ratio = recentActivity / previousActivity;
      trendPoints =
        ratio >= 1.5 ? 20 : ratio >= 1 ? 15 : ratio >= 0.75 ? 8 : 3;
    }
  }

  const score =
    publishingPoints +
    engagementPoints +
    viewsPoints +
    followerPoints +
    trendPoints;
  const level = LEVELS.find((item) => score >= item.minimum) ?? LEVELS[LEVELS.length - 1];

  return {
    level: level.level,
    message: level.message,
    insufficientData: false,
  };
}
