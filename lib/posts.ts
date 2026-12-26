import {
  and,
  desc,
  eq,
  exists,
  inArray,
  isNull,
  ne,
  notExists,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import {
  comments,
  commentReactions,
  friendships,
  groupMembers,
  groups,
  moderationHiddenItems,
  pages,
  postLikes,
  posts,
  savedPosts,
  userBlocks,
  userHiddenItems,
  userMutes,
  users,
} from "@/db/schema";
import { isMinorAccount } from "@/lib/safety";

type QueryExecutor = Pick<typeof db, "select">;

type GroupViewer = { id: number; role: string };

const GROUP_MODERATOR_ROLES = ["admin", "super_admin"];

export async function canAccessGroup(
  viewer: GroupViewer,
  groupId: number,
): Promise<boolean> {
  const [group] = await db
    .select({
      id: groups.id,
      ownerId: groups.ownerId,
      privacy: groups.privacy,
    })
    .from(groups)
    .where(eq(groups.id, groupId))
    .limit(1);

  if (!group) return false;
  if (group.privacy === "public") return true;
  if (group.ownerId === viewer.id || GROUP_MODERATOR_ROLES.includes(viewer.role)) {
    return true;
  }

  const [member] = await db
    .select({ userId: groupMembers.userId })
    .from(groupMembers)
    .where(
      and(
        eq(groupMembers.groupId, groupId),
        eq(groupMembers.userId, viewer.id),
      ),
    )
    .limit(1);

  return Boolean(member);
}

export async function canAccessGroupPost(
  viewer: GroupViewer,
  postId: number,
): Promise<boolean> {
  const visited = new Set<number>();

  async function checkPost(id: number): Promise<boolean> {
    if (visited.has(id)) return false;
    visited.add(id);

    const [post] = await db
      .select({
        groupId: posts.groupId,
        sharedPostId: posts.sharedPostId,
      })
      .from(posts)
      .where(eq(posts.id, id))
      .limit(1);

    if (!post) return false;
    if (post.groupId && !(await canAccessGroup(viewer, post.groupId))) {
      return false;
    }

    return post.sharedPostId ? checkPost(post.sharedPostId) : true;
  }

  return checkPost(postId);
}

/** تحقق موحد من صلاحية مشاهدة منشور قبل القراءة أو التفاعل به من إجراء خادمي. */
export async function canViewPost(
  viewer: GroupViewer & { dateOfBirth?: string; accountTier?: string },
  postId: number,
): Promise<boolean> {
  const visited = new Set<number>();

  async function checkPost(id: number): Promise<boolean> {
    if (visited.has(id)) return false;
    visited.add(id);

    const [post] = await db.select({
      id: posts.id,
      userId: posts.userId,
      privacy: posts.privacy,
      groupId: posts.groupId,
      sharedPostId: posts.sharedPostId,
      isSensitive: posts.isSensitive,
      aiStatus: posts.aiStatus,
    }).from(posts).where(eq(posts.id, id)).limit(1);
    if (!post || post.aiStatus === "held_for_review") return false;
    if (post.groupId && !(await canAccessGroup(viewer, post.groupId))) return false;

    const [moderationHidden] = await db.select({ targetId: moderationHiddenItems.targetId })
      .from(moderationHiddenItems)
      .where(and(eq(moderationHiddenItems.targetType, "post"), eq(moderationHiddenItems.targetId, id)))
      .limit(1);
    if (moderationHidden) return false;

    if (post.userId !== viewer.id) {
      if (!["public", "friends"].includes(post.privacy)) return false;
      if (isMinorAccount(viewer) && post.isSensitive) return false;

      const [blocked] = await db.select({ blockerId: userBlocks.blockerId })
        .from(userBlocks)
        .where(or(
          and(eq(userBlocks.blockerId, viewer.id), eq(userBlocks.blockedId, post.userId)),
          and(eq(userBlocks.blockerId, post.userId), eq(userBlocks.blockedId, viewer.id)),
        )).limit(1);
      if (blocked) return false;

      const [hidden] = await db.select({ targetId: userHiddenItems.targetId })
        .from(userHiddenItems)
        .where(and(
          eq(userHiddenItems.userId, viewer.id),
          eq(userHiddenItems.targetType, "post"),
          eq(userHiddenItems.targetId, id),
        )).limit(1);
      if (hidden) return false;

      const [author] = await db.select({ dateOfBirth: users.dateOfBirth, accountTier: users.accountTier })
        .from(users).where(eq(users.id, post.userId)).limit(1);
      const minorAuthor = isMinorAccount(author ?? {});
      if (post.privacy === "friends" || (post.privacy === "public" && minorAuthor)) {
        const [friendship] = await db.select({ id: friendships.id }).from(friendships).where(and(
          eq(friendships.status, "accepted"),
          or(
            and(eq(friendships.requesterId, viewer.id), eq(friendships.addresseeId, post.userId)),
            and(eq(friendships.addresseeId, viewer.id), eq(friendships.requesterId, post.userId)),
          ),
        )).limit(1);
        if (!friendship) return false;
      }
    }

    return post.sharedPostId ? checkPost(post.sharedPostId) : true;
  }

  return checkPost(postId);
}

export type Author = { id: number; name: string; avatar: string };

export type FeedComment = {
  id: number;
  content: string;
  createdAt: Date;
  author: Author;
  reactionCounts: Record<string, number>;
  myReaction: string | null;
};

export type FeedPost = {
  id: number;
  content: string;
  image: string;
  video: string;
  feeling: string;
  privacy: string;
  kind: string;
  views: number;
  createdAt: Date;
  author: Author;
  group: { id: number; name: string } | null;
  page: { id: number; name: string } | null;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  liked: boolean;
  myReaction: string | null;
  reactionCounts: Record<string, number>;
  saved: boolean;
  comments: FeedComment[];
  shared: {
    id: number;
    content: string;
    image: string;
    createdAt: Date;
    author: Author;
  } | null;
};

/** شرط ظهور المنشورات حسب الخصوصية للمستخدم الحالي */
export async function visibilityCondition(
  viewerId: number,
  executor: QueryExecutor = db,
): Promise<SQL> {
  const areFriends = exists(
    executor.select({ one: sql`1` }).from(friendships).where(and(
      eq(friendships.status, "accepted"),
      or(
        and(eq(friendships.requesterId, viewerId), eq(friendships.addresseeId, posts.userId)),
        and(eq(friendships.addresseeId, viewerId), eq(friendships.requesterId, posts.userId)),
      ),
    )),
  );
  const nonMinorAuthor = notExists(
    executor.select({ one: sql`1` }).from(users).where(and(
      eq(users.id, posts.userId),
      eq(users.accountTier, "minor_13_17"),
    )),
  );
  const parts: (SQL | undefined)[] = [
    eq(posts.userId, viewerId),
    and(eq(posts.privacy, "public"), isNull(posts.groupId), or(nonMinorAuthor, areFriends)),
    and(eq(posts.privacy, "friends"), areFriends),
    exists(
      executor
        .select({ one: sql`1` })
        .from(groupMembers)
        .where(
          and(
            eq(groupMembers.groupId, posts.groupId),
            eq(groupMembers.userId, viewerId),
          ),
        ),
    ),
  ];
  return and(ne(posts.aiStatus, "held_for_review"), or(...parts.filter((p): p is SQL => !!p))) as SQL;
}

async function safetyFeedCondition(viewerId: number, executor: QueryExecutor): Promise<SQL> {
  const [viewer] = await executor.select({
    dateOfBirth: users.dateOfBirth,
    accountTier: users.accountTier,
  }).from(users).where(eq(users.id, viewerId)).limit(1);
  const parts: (SQL | undefined)[] = [
    notExists(executor.select({ one: sql`1` }).from(userBlocks).where(or(
      and(eq(userBlocks.blockerId, viewerId), eq(userBlocks.blockedId, posts.userId)),
      and(eq(userBlocks.blockerId, posts.userId), eq(userBlocks.blockedId, viewerId)),
    ))),
    notExists(executor.select({ one: sql`1` }).from(userMutes).where(and(
      eq(userMutes.muterId, viewerId), eq(userMutes.mutedId, posts.userId),
    ))),
    notExists(executor.select({ one: sql`1` }).from(userHiddenItems).where(and(
      eq(userHiddenItems.userId, viewerId),
      eq(userHiddenItems.targetType, "post"),
      eq(userHiddenItems.targetId, posts.id),
    ))),
    notExists(executor.select({ one: sql`1` }).from(userHiddenItems).where(and(
      eq(userHiddenItems.userId, viewerId),
      eq(userHiddenItems.targetType, "group"),
      eq(userHiddenItems.targetId, posts.groupId),
    ))),
    notExists(executor.select({ one: sql`1` }).from(moderationHiddenItems).where(and(
      eq(moderationHiddenItems.targetType, "post"),
      eq(moderationHiddenItems.targetId, posts.id),
    ))),
  ];
  if (viewer && isMinorAccount(viewer)) parts.push(eq(posts.isSensitive, false));
  return and(...parts.filter((part): part is SQL => !!part)) as SQL;
}

export async function loadPosts(
  viewerId: number,
  where: SQL | undefined,
  limit = 30,
): Promise<FeedPost[]> {
  return db.transaction(
    async (tx) => {
      const rows = await tx
        .select({
          post: posts,
          author: { id: users.id, name: users.name, avatar: users.avatar },
        })
        .from(posts)
        .innerJoin(users, eq(users.id, posts.userId))
        .where(and(where, await safetyFeedCondition(viewerId, tx)))
        .orderBy(desc(posts.createdAt))
        .limit(limit);

      if (!rows.length) return [];
      const ids = rows.map((r) => r.post.id);

      const [likeRows, commentCounts, shareRows, myLikes, mySaves, commentRows, commentReactionRows, myCommentReactionRows] =
        await Promise.all([
          tx
            .select({ postId: postLikes.postId, c: sql<number>`count(*)::int` })
            .from(postLikes)
            .where(inArray(postLikes.postId, ids))
            .groupBy(postLikes.postId),
          tx
            .select({ postId: comments.postId, c: sql<number>`count(*)::int` })
            .from(comments)
            .where(and(
              inArray(comments.postId, ids),
              eq(comments.isHidden, false),
              notExists(tx.select({ one: sql`1` }).from(moderationHiddenItems).where(and(
                eq(moderationHiddenItems.targetType, "comment"),
                eq(moderationHiddenItems.targetId, comments.id),
              ))),
              notExists(tx.select({ one: sql`1` }).from(userBlocks).where(or(
                and(eq(userBlocks.blockerId, viewerId), eq(userBlocks.blockedId, comments.userId)),
                and(eq(userBlocks.blockerId, comments.userId), eq(userBlocks.blockedId, viewerId)),
              ))),
              notExists(tx.select({ one: sql`1` }).from(userMutes).where(and(
                eq(userMutes.muterId, viewerId), eq(userMutes.mutedId, comments.userId),
              ))),
            ))
            .groupBy(comments.postId),
          tx
            .select({
              postId: posts.sharedPostId,
              c: sql<number>`count(*)::int`,
            })
            .from(posts)
            .where(inArray(posts.sharedPostId, ids))
            .groupBy(posts.sharedPostId),
          tx
            .select({ postId: postLikes.postId })
            .from(postLikes)
            .where(
              and(inArray(postLikes.postId, ids), eq(postLikes.userId, viewerId)),
            ),
          tx
            .select({ postId: savedPosts.postId })
            .from(savedPosts)
            .where(
              and(inArray(savedPosts.postId, ids), eq(savedPosts.userId, viewerId)),
            ),
          tx
            .select({
              c: comments,
              author: { id: users.id, name: users.name, avatar: users.avatar },
            })
            .from(comments)
            .innerJoin(users, eq(users.id, comments.userId))
            .where(and(
              inArray(comments.postId, ids),
              eq(comments.isHidden, false),
              notExists(tx.select({ one: sql`1` }).from(moderationHiddenItems).where(and(
                eq(moderationHiddenItems.targetType, "comment"),
                eq(moderationHiddenItems.targetId, comments.id),
              ))),
              notExists(tx.select({ one: sql`1` }).from(userBlocks).where(or(
                and(eq(userBlocks.blockerId, viewerId), eq(userBlocks.blockedId, comments.userId)),
                and(eq(userBlocks.blockerId, comments.userId), eq(userBlocks.blockedId, viewerId)),
              ))),
              notExists(tx.select({ one: sql`1` }).from(userMutes).where(and(
                eq(userMutes.muterId, viewerId), eq(userMutes.mutedId, comments.userId),
              ))),
            ))
            .orderBy(comments.createdAt),
          tx.select({ commentId: commentReactions.commentId, reaction: commentReactions.reaction, c: sql<number>`count(*)::int` })
            .from(commentReactions).innerJoin(comments, eq(comments.id, commentReactions.commentId))
            .where(and(inArray(comments.postId, ids), eq(comments.isHidden, false)))
            .groupBy(commentReactions.commentId, commentReactions.reaction),
          tx.select({ commentId: commentReactions.commentId, reaction: commentReactions.reaction })
            .from(commentReactions).innerJoin(comments, eq(comments.id, commentReactions.commentId))
            .where(and(inArray(comments.postId, ids), eq(commentReactions.userId, viewerId))),
        ]);

      const groupIds = [
        ...new Set(rows.map((r) => r.post.groupId).filter((x): x is number => !!x)),
      ];
      const pageIds = [
        ...new Set(rows.map((r) => r.post.pageId).filter((x): x is number => !!x)),
      ];
      const sharedIds = [
        ...new Set(
          rows.map((r) => r.post.sharedPostId).filter((x): x is number => !!x),
        ),
      ];
      const isPlatformAdmin =
        viewerId > 0 &&
        (await tx
          .select({ role: users.role })
          .from(users)
          .where(eq(users.id, viewerId))
          .limit(1))[0]?.role;
      const hasGroupAdminAccess =
        isPlatformAdmin === "admin" || isPlatformAdmin === "super_admin";

      const [groupRows, pageRows, sharedRows] = await Promise.all([
        groupIds.length
          ? tx
              .select({ id: groups.id, name: groups.name })
              .from(groups)
              .where(inArray(groups.id, groupIds))
          : [],
        pageIds.length
          ? tx
              .select({ id: pages.id, name: pages.name })
              .from(pages)
              .where(inArray(pages.id, pageIds))
          : [],
        sharedIds.length
          ? tx
              .select({
                p: posts,
                author: { id: users.id, name: users.name, avatar: users.avatar },
              })
              .from(posts)
              .innerJoin(users, eq(users.id, posts.userId))
              .where(
                and(
                  inArray(posts.id, sharedIds),
                  ne(posts.aiStatus, "held_for_review"),
                  or(
                    and(
                      isNull(posts.groupId),
                      await visibilityCondition(viewerId, tx),
                    ),
                    exists(
                      tx
                        .select({ one: sql`1` })
                        .from(groups)
                        .where(
                          and(
                            eq(groups.id, posts.groupId),
                            or(
                              eq(groups.privacy, "public"),
                              eq(groups.ownerId, viewerId),
                              hasGroupAdminAccess ? sql`true` : undefined,
                              exists(
                                tx
                                  .select({ one: sql`1` })
                                  .from(groupMembers)
                                  .where(
                                    and(
                                      eq(groupMembers.groupId, groups.id),
                                      eq(groupMembers.userId, viewerId),
                                    ),
                                  ),
                              ),
                            ),
                          ),
                        ),
                    ),
                  ),
                ),
              )
          : [],
      ]);

      const likeMap = new Map(likeRows.map((r) => [r.postId, r.c]));
      const cMap = new Map(commentCounts.map((r) => [r.postId, r.c]));
      const sMap = new Map(shareRows.map((r) => [r.postId, r.c]));
      const myLikeSet = new Set(myLikes.map((r) => r.postId));
      const reactionRows = await tx
        .select({
          postId: postLikes.postId,
          reaction: postLikes.reaction,
          c: sql<number>`count(*)::int`,
        })
        .from(postLikes)
        .where(inArray(postLikes.postId, ids))
        .groupBy(postLikes.postId, postLikes.reaction);
      const myReactionRows = await tx
        .select({ postId: postLikes.postId, reaction: postLikes.reaction })
        .from(postLikes)
        .where(
          and(inArray(postLikes.postId, ids), eq(postLikes.userId, viewerId)),
        );
      const reactionMap = new Map<number, Record<string, number>>();
      for (const r of reactionRows) {
        const m = reactionMap.get(r.postId) ?? {};
        m[r.reaction] = r.c;
        reactionMap.set(r.postId, m);
      }
      const myReactionMap = new Map(myReactionRows.map((r) => [r.postId, r.reaction]));
      const mySaveSet = new Set(mySaves.map((r) => r.postId));
      const groupMap = new Map(groupRows.map((g) => [g.id, g]));
      const pageMap = new Map(pageRows.map((g) => [g.id, g]));
      const sharedMap = new Map(sharedRows.map((s) => [s.p.id, s]));
      const commentReactionMap = new Map<number, Record<string, number>>();
      for (const r of commentReactionRows) { const m = commentReactionMap.get(r.commentId) ?? {}; m[r.reaction] = r.c; commentReactionMap.set(r.commentId, m); }
      const myCommentReactionMap = new Map(myCommentReactionRows.map((r) => [r.commentId, r.reaction]));
      const commentsByPost = new Map<number, FeedComment[]>();
      for (const r of commentRows) {
        const list = commentsByPost.get(r.c.postId) ?? [];
        list.push({ id: r.c.id, content: r.c.content, createdAt: r.c.createdAt, author: r.author, reactionCounts: commentReactionMap.get(r.c.id) ?? {}, myReaction: myCommentReactionMap.get(r.c.id) ?? null });
        commentsByPost.set(r.c.postId, list);
      }

      return rows.map(({ post, author }) => {
        const sh = post.sharedPostId ? sharedMap.get(post.sharedPostId) : null;
        return {
          id: post.id,
          content: post.content,
          image: post.image,
          video: post.video,
          feeling: post.feeling,
          privacy: post.privacy,
          kind: post.kind,
          views: post.views,
          createdAt: post.createdAt,
          author,
          group: post.groupId ? (groupMap.get(post.groupId) ?? null) : null,
          page: post.pageId ? (pageMap.get(post.pageId) ?? null) : null,
          likeCount: likeMap.get(post.id) ?? 0,
          commentCount: cMap.get(post.id) ?? 0,
          shareCount: sMap.get(post.id) ?? 0,
          liked: myLikeSet.has(post.id),
          myReaction: myReactionMap.get(post.id) ?? null,
          reactionCounts: reactionMap.get(post.id) ?? {},
          saved: mySaveSet.has(post.id),
          comments: commentsByPost.get(post.id) ?? [],
          shared: sh
            ? {
                id: sh.p.id,
                content: sh.p.content,
                image: sh.p.image,
                createdAt: sh.p.createdAt,
                author: sh.author,
              }
            : null,
        };
      });
    },
    { isolationLevel: "repeatable read" },
  );
}
