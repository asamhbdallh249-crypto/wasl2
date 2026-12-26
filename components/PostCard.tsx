import Link from "next/link";
import Avatar from "@/components/Avatar";
import PostActions from "@/components/PostActions";
import CommentItem from "@/components/CommentItem";
import VideoPlayer from "@/components/VideoPlayer";
import type { FeedPost } from "@/lib/posts";
import { timeAgo, youtubeEmbed } from "@/lib/format";

const PRIVACY: Record<string, string> = {
  public: "عام",
  friends: "الأصدقاء",
  only_me: "أنا فقط",
};

export default function PostCard({
  post,
  viewerId,
  isAdmin,
}: {
  post: FeedPost;
  viewerId: number;
  isAdmin: boolean;
}) {
  const embed = post.video ? youtubeEmbed(post.video) : null;
  const hasMedia = Boolean(post.image || post.video || post.shared);
  const isShortText = !!post.content && post.content.length < 90 && !hasMedia;

  return (
    <article className="wasl-post-card card relative overflow-hidden">
      {/* الرأس: صاحب المنشور */}
      <header className="flex items-start gap-3 px-4 pt-4">
        <Link href={`/profile/${post.author.id}`} className="shrink-0">
          <Avatar user={post.author} size={44} />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1 text-[15px] font-bold leading-6 text-[var(--wasl-ink)]">
            <Link
              href={`/profile/${post.author.id}`}
              className="truncate text-[var(--wasl-purple)] hover:underline"
            >
              {post.author.name}
            </Link>

            {post.feeling && (
              <span className="font-normal text-[var(--wasl-muted)]">
                — يشعر {post.feeling}
              </span>
            )}

            {post.group && (
              <span className="font-normal text-[var(--wasl-muted)]">
                ◂{" "}
                <Link
                  href={`/groups/${post.group.id}`}
                  className="font-semibold text-[var(--wasl-purple)] hover:underline"
                >
                  {post.group.name}
                </Link>
              </span>
            )}

            {post.page && (
              <span className="font-normal text-[var(--wasl-muted)]">
                ◂{" "}
                <Link
                  href={`/pages/${post.page.id}`}
                  className="font-semibold text-[var(--wasl-purple)] hover:underline"
                >
                  {post.page.name}
                </Link>
              </span>
            )}
          </div>

          <div className="mt-0.5 text-xs text-[var(--wasl-muted)]">
            {timeAgo(post.createdAt)} · {PRIVACY[post.privacy] ?? "عام"}
          </div>
        </div>
      </header>

      {/* النص */}
      {post.content && (
        <p
          className={`wasl-post-content whitespace-pre-wrap px-4 pt-3 leading-8 text-[var(--wasl-ink)] ${
            isShortText ? "pb-5 text-lg" : "pb-3 text-[15px]"
          }`}
        >
          {post.content}
        </p>
      )}

      {/* منشور مُعاد نشره */}
      {post.shared && (
        <div className="mx-4 mb-3 overflow-hidden rounded-2xl border border-[var(--wasl-line)] bg-[var(--wasl-soft-bg)]">
          <div className="px-3 pt-2.5 text-[11px] font-semibold text-[var(--wasl-muted)]">
            أعاد نشر
          </div>
          <div className="flex items-center gap-2.5 p-3">
            <Avatar user={post.shared.author} size={34} />
            <div className="min-w-0">
              <Link
                href={`/profile/${post.shared.author.id}`}
                className="block truncate text-sm font-bold text-[var(--wasl-ink)] hover:underline"
              >
                {post.shared.author.name}
              </Link>
              <div className="text-xs text-[var(--wasl-muted)]">
                {timeAgo(post.shared.createdAt)}
              </div>
            </div>
          </div>

          {post.shared.content && (
            <p className="whitespace-pre-wrap px-3 pb-3 text-sm leading-7 text-[var(--wasl-ink)]">
              {post.shared.content}
            </p>
          )}

          {post.shared.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.shared.image} alt="" className="w-full object-cover" />
          )}
        </div>
      )}

      {/* الصورة */}
      {post.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.image}
          alt=""
          className="wasl-post-image w-full bg-[var(--wasl-soft-bg)] object-contain"
        />
      )}

      {/* الفيديو */}
      {post.video && (
        <VideoPlayer postId={post.id} src={post.video} embed={embed} />
      )}

      {/* التفاعلات والتعليقات */}
      <PostActions
        postId={post.id}
        liked={post.liked}
        myReaction={post.myReaction}
        reactionCounts={post.reactionCounts}
        content={post.content}
        saved={post.saved}
        likeCount={post.likeCount}
        commentCount={post.commentCount}
        shareCount={post.shareCount}
        views={post.views}
        isVideo={!!post.video}
        authorId={post.author.id}
        viewerId={viewerId}
        canDelete={post.author.id === viewerId || isAdmin}
      >
        {post.comments.map((c) => (
          <CommentItem
            key={c.id}
            commentId={c.id}
            content={c.content}
            author={c.author}
            timeLabel={timeAgo(c.createdAt)}
            canManage={c.author.id === viewerId || isAdmin}
            myReaction={c.myReaction}
            reactionCounts={c.reactionCounts}
          />
        ))}
      </PostActions>
    </article>
  );
}
