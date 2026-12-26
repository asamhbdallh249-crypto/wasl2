"use client";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Modal from "@/components/Modal";
import { addComment, deletePost, editPost, setPostReaction, sharePost, toggleSave } from "@/app/actions/social";
import { blockUser, hideContent, muteUser, submitSafetyReport } from "@/app/actions/safety";

const REACTIONS = [
  { id: "like", emoji: "👍", label: "إعجاب" },
  { id: "love", emoji: "❤️", label: "أحببته" },
  { id: "care", emoji: "🥰", label: "أهتم" },
  { id: "haha", emoji: "😂", label: "أضحكني" },
  { id: "wow", emoji: "😮", label: "أذهلني" },
  { id: "sad", emoji: "😢", label: "أحزنني" },
  { id: "angry", emoji: "😡", label: "أغضبني" },
];

const actionBtn =
  "flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-1 py-2.5 text-[13px] font-bold text-[var(--wasl-muted)] transition-colors hover:bg-[var(--wasl-soft-bg)] hover:text-[var(--wasl-ink)] active:scale-[.97] disabled:opacity-50";

function HeartIcon({ filled = false, size = 20 }: { filled?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
    </svg>
  );
}

function CommentIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.6-.8L3 21l1.9-5.2A8.4 8.4 0 1 1 21 11.5z" />
    </svg>
  );
}

function RepostIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 1l4 4-4 4" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <path d="M7 23l-4-4 4-4" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </svg>
  );
}

function BookmarkIcon({ filled = false, size = 20 }: { filled?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function DotsIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  );
}

function ChevronIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export default function PostActions({ postId, authorId, viewerId, liked, myReaction, reactionCounts, saved, likeCount, commentCount, shareCount, views, isVideo, canDelete, content, children }: {
  postId: number; authorId: number; viewerId: number; liked: boolean; myReaction: string | null; reactionCounts: Record<string, number>; saved: boolean; likeCount: number; commentCount: number; shareCount: number; views: number; isVideo: boolean; canDelete: boolean; content: string; children: ReactNode;
}) {
  const [showComments, setShowComments] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportMessage, setReportMessage] = useState("");
  const [editText, setEditText] = useState(content);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();

  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFired = useRef(false);
  const hoverOpened = useRef(false);

  const current = REACTIONS.find(r => r.id === myReaction);
 const topReactions = Object.entries(reactionCounts)
  .filter(([, n]) => n > 0)
  .sort(([, a], [, b]) => b - a)
  .slice(0, 3);

  useEffect(() => {
    return () => {
      [openTimer, closeTimer, pressTimer].forEach(ref => {
        if (ref.current) clearTimeout(ref.current);
        ref.current = null;
      });
    };
  }, []);

  const canHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;

  const chooseReaction = (id: string | null) => {
    hoverOpened.current = false;
    setShowReactions(false);
    start(async () => { await setPostReaction(postId, id); });
  };

  const submitReport = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    start(async () => {
      const result = await submitSafetyReport(formData);
      setReportMessage(result.message);
      if (result.ok) setShowReport(false);
    });
  };

  // مرور المؤشر (كمبيوتر فقط) يفتح خيارات التفاعل
  const onWrapEnter = () => {
    if (!canHover()) return;
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; }
    openTimer.current = setTimeout(() => {
      hoverOpened.current = true;
      setShowReactions(true);
    }, 250);
  };

  const onWrapLeave = () => {
    if (openTimer.current) { clearTimeout(openTimer.current); openTimer.current = null; }
    if (!hoverOpened.current) return;
    closeTimer.current = setTimeout(() => {
      hoverOpened.current = false;
      setShowReactions(false);
    }, 300);
  };

  // الضغط المطوّل (جوال) يفتح خيارات التفاعل
  const onLikePointerDown = () => {
    longPressFired.current = false;
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = setTimeout(() => {
      longPressFired.current = true;
      hoverOpened.current = false;
      setShowReactions(true);
    }, 450);
  };

  const cancelPress = () => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  const onLikeClick = () => {
    if (longPressFired.current) {
      longPressFired.current = false;
      return;
    }
    chooseReaction(current ? null : "like");
  };

  return (
    <>
      <div className="wasl-post-actions px-4 pb-3">
        <div className="wasl-post-stats flex items-center justify-between border-b border-[var(--wasl-line)] px-1 pb-2.5 pt-1 text-xs font-semibold text-[var(--wasl-muted)]">
          <span className="flex items-center gap-2">
            {likeCount > 0 && (
              <>
                <span className="flex -space-x-1.5">
                  {topReactions.map(([id]) => (
                    <span key={id} className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-[var(--wasl-card)] bg-[var(--wasl-soft-bg)] text-[11px]">
                      {REACTIONS.find(r => r.id === id)?.emoji ?? "👍"}
                    </span>
                  ))}
                </span>
                <span>{likeCount} تفاعل</span>
              </>
            )}
          </span>
          <span className="flex gap-3">
            {isVideo && views > 0 && <span>{views} مشاهدة</span>}
            {commentCount > 0 && (
              <button type="button" onClick={() => setShowComments(s => !s)} className="hover:text-[var(--wasl-ink)]">
                {commentCount} تعليق
              </button>
            )}
            {shareCount > 0 && <span>{shareCount} إعادة نشر</span>}
          </span>
        </div>

        <div className="wasl-post-buttons grid grid-cols-4 gap-1 pt-1">
          <div className="relative flex min-w-0 items-center" onMouseEnter={onWrapEnter} onMouseLeave={onWrapLeave}>
            <button
              type="button"
              disabled={pending}
              onClick={onLikeClick}
              onPointerDown={onLikePointerDown}
              onPointerUp={cancelPress}
              onPointerLeave={cancelPress}
              onPointerCancel={cancelPress}
              onContextMenu={e => e.preventDefault()}
              aria-label="إعجاب"
              className={`${actionBtn} min-w-0 flex-1 ${current ? "text-[var(--wasl-purple)]" : ""}`}
            >
              {current
                ? <span className="text-lg leading-none">{current.emoji}</span>
                : <HeartIcon filled={liked} />}
              <span className="truncate">{current ? current.label : "إعجاب"}</span>
            </button>

            <button
              type="button"
              aria-label="اختيار تفاعل"
              aria-expanded={showReactions}
              onClick={() => {
                hoverOpened.current = false;
                setShowReactions(v => !v);
              }}
              className="flex h-9 w-5 shrink-0 items-center justify-center rounded-md text-[var(--wasl-muted)] hover:bg-[var(--wasl-soft-bg)] hover:text-[var(--wasl-ink)]"
            >
              <ChevronIcon />
            </button>

            {showReactions && (
              <>
                <div
                  className="fixed inset-0 z-[90]"
                  onClick={() => {
                    hoverOpened.current = false;
                    setShowReactions(false);
                  }}
                />
                <div dir="rtl" className="absolute bottom-full start-0 z-[100] mb-1 flex max-w-[calc(100vw-2rem)] gap-1 rounded-full border border-[var(--wasl-line)] bg-[var(--wasl-card)] p-1.5 shadow-xl">
                  {REACTIONS.map(r => (
                    <button
                      type="button"
                      key={r.id}
                      title={r.label}
                      aria-label={r.label}
                      onClick={() => chooseReaction(r.id)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl transition hover:scale-110 hover:bg-[var(--wasl-soft-bg)] active:scale-90"
                    >
                      {r.emoji}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button type="button" onClick={() => setShowComments(s => !s)} className={actionBtn}>
            <CommentIcon />
            <span>تعليق</span>
          </button>

          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (!window.confirm("إعادة نشر هذا المنشور على صفحتك؟")) return;
              start(async () => { await sharePost(postId); });
            }}
            className={actionBtn}
          >
            <RepostIcon />
            <span>إعادة النشر</span>
          </button>

          <button
            type="button"
            disabled={pending}
            onClick={() => start(async () => { await toggleSave(postId); })}
            className={`${actionBtn} ${saved ? "text-[var(--wasl-accent)]" : ""}`}
          >
            <BookmarkIcon filled={saved} />
            <span>{saved ? "محفوظ" : "حفظ"}</span>
          </button>
        </div>

        {showComments && (
          <div className="wasl-comments-panel mt-2 space-y-3 rounded-2xl bg-[var(--wasl-soft-bg)] p-3">
            {children}
            <form
              className="flex gap-2"
              onSubmit={e => {
                e.preventDefault();
                const t = text;
                if (!t.trim()) return;
                setText("");
                start(async () => { await addComment(postId, t); });
              }}
            >
              <input
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="اكتب تعليقاً..."
                className="min-w-0 flex-1 rounded-full border border-[var(--wasl-line)] bg-[var(--wasl-card)] px-4 py-2.5 text-sm text-[var(--wasl-ink)] outline-none focus:border-[var(--wasl-purple)]"
              />
              <button
                type="submit"
                disabled={pending}
                className="rounded-full bg-[var(--wasl-purple)] px-5 text-sm font-bold text-white disabled:opacity-50"
              >
                إرسال
              </button>
            </form>
          </div>
        )}
      </div>

      {(canDelete || authorId !== viewerId) && (
        <div className="absolute end-3 top-3">
          <button
            type="button"
            aria-label="خيارات المنشور"
            aria-expanded={showMenu}
            onClick={() => setShowMenu(v => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--wasl-muted)] transition hover:bg-[var(--wasl-soft-bg)] hover:text-[var(--wasl-ink)]"
          >
            <DotsIcon />
          </button>

          {showMenu && (
            <>
              <div className="fixed inset-0 z-[90]" onClick={() => setShowMenu(false)} />
              <div className="absolute end-0 top-full z-[100] mt-1 min-w-44 overflow-hidden rounded-xl border border-[var(--wasl-line)] bg-[var(--wasl-card)] py-1 text-[var(--wasl-ink)] shadow-xl">
                {canDelete && (
                  <>
                    <button type="button" onClick={() => { setEditText(content); setShowEdit(true); setShowMenu(false); }} className="block w-full px-4 py-2.5 text-right text-sm hover:bg-[var(--wasl-soft-bg)]">
                      ✏️ تعديل المنشور
                    </button>
                    <button type="button" onClick={() => { setShowStats(true); setShowMenu(false); }} className="block w-full px-4 py-2.5 text-right text-sm hover:bg-[var(--wasl-soft-bg)]">
                      📊 تحليل المنشور
                    </button>
                    <button type="button" onClick={() => { setShowMenu(false); if (window.confirm("حذف هذا المنشور نهائياً؟")) start(async () => { await deletePost(postId); }); }} className="block w-full px-4 py-2.5 text-right text-sm text-rose-600 hover:bg-rose-50">
                      🗑️ حذف المنشور
                    </button>
                  </>
                )}
                {authorId !== viewerId && (
                  <>
                    <button type="button" onClick={() => { setShowReport(true); setShowMenu(false); setReportMessage(""); }} className="block w-full px-4 py-2.5 text-right text-sm hover:bg-[var(--wasl-soft-bg)]">
                      ⚑ إبلاغ عن المنشور
                    </button>
                    <button type="button" onClick={() => { setShowMenu(false); start(async () => { await hideContent("post", postId); }); }} className="block w-full px-4 py-2.5 text-right text-sm hover:bg-[var(--wasl-soft-bg)]">
                      إخفاء هذا المنشور
                    </button>
                    <button type="button" onClick={() => { setShowMenu(false); start(async () => { await muteUser(authorId); }); }} className="block w-full px-4 py-2.5 text-right text-sm hover:bg-[var(--wasl-soft-bg)]">
                      كتم صاحب المنشور
                    </button>
                    <button type="button" onClick={() => { setShowMenu(false); if (window.confirm("حظر هذا الحساب؟ سيُلغى الاتصال القائم وتُخفى محتوياته.")) start(async () => { await blockUser(authorId); }); }} className="block w-full px-4 py-2.5 text-right text-sm text-rose-600 hover:bg-rose-50">
                      حظر الحساب
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {showEdit && (
        <Modal
          title="تعديل المنشور"
          onClose={() => setShowEdit(false)}
          panelClassName="w-full max-w-lg rounded-2xl bg-[var(--wasl-card)] p-5 text-[var(--wasl-ink)] shadow-2xl"
          overlayClassName="bg-black/40"
        >
          <form
            onSubmit={e => {
              e.preventDefault();
              start(async () => {
                await editPost(postId, editText);
                setShowEdit(false);
              });
            }}
            className="space-y-3"
          >
            <textarea
              value={editText}
              onChange={e => setEditText(e.target.value)}
              rows={5}
              className="w-full rounded-xl border border-[var(--wasl-line)] bg-transparent p-3 text-[var(--wasl-ink)] outline-none focus:border-[var(--wasl-purple)]"
            />
            <div className="mt-3 flex gap-2">
              <button
                type="submit"
                disabled={pending}
                className="rounded-xl bg-[var(--wasl-purple)] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
              >
                حفظ التعديلات
              </button>
              <button
                type="button"
                onClick={() => setShowEdit(false)}
                className="rounded-xl px-4 py-2.5 text-sm font-bold text-[var(--wasl-muted)] hover:bg-[var(--wasl-soft-bg)]"
              >
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}

      {showReport && (
        <Modal
          title="إبلاغ عن منشور"
          onClose={() => setShowReport(false)}
          panelClassName="w-full max-w-lg rounded-2xl bg-[var(--wasl-card)] p-5 text-[var(--wasl-ink)] shadow-2xl"
          overlayClassName="bg-black/40"
        >
          <form onSubmit={submitReport} className="space-y-3">
            <input type="hidden" name="targetType" value="post" />
            <input type="hidden" name="targetId" value={postId} />
            <label className="block space-y-1.5 text-sm font-semibold">
              <span>سبب البلاغ</span>
              <select name="reasonCode" required className="input">
                <option value="spam">محتوى مزعج أو احتيالي</option>
                <option value="harassment">تحرش أو تنمر</option>
                <option value="hate">خطاب كراهية</option>
                <option value="sexual_content">محتوى جنسي</option>
                <option value="violence">عنف أو تهديد</option>
                <option value="child_safety">سلامة قاصر</option>
                <option value="impersonation">انتحال شخصية</option>
                <option value="other">سبب آخر</option>
              </select>
            </label>
            <label className="block space-y-1.5 text-sm font-semibold">
              <span>تفاصيل إضافية (اختياري)</span>
              <textarea name="details" maxLength={800} rows={3} className="input resize-y" placeholder="لا تضف معلومات شخصية حساسة لا يحتاجها المراجع." />
            </label>
            {reportMessage && <p role="status" className="text-sm font-semibold text-[var(--wasl-muted)]">{reportMessage}</p>}
            <button type="submit" disabled={pending} className="btn btn-primary w-full disabled:opacity-50">إرسال البلاغ بسرية</button>
          </form>
        </Modal>
      )}

      {showStats && (
        <Modal
          title="تحليل المنشور"
          onClose={() => setShowStats(false)}
          panelClassName="w-full max-w-sm rounded-2xl bg-[var(--wasl-card)] p-5 text-[var(--wasl-ink)] shadow-2xl"
          overlayClassName="bg-black/40"
        >
            <div className="grid grid-cols-2 gap-3 text-center">
              {([["التفاعلات", likeCount], ["التعليقات", commentCount], ["المشاركات", shareCount], ["المشاهدات", views]] as const).map(([label, value]) => (
                <div key={label} className="rounded-xl bg-[var(--wasl-soft-bg)] p-4">
                  <div className="text-2xl font-extrabold text-[var(--wasl-purple)]">{value}</div>
                  <div className="mt-1 text-xs font-semibold text-[var(--wasl-muted)]">{label}</div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowStats(false)}
              className="mt-4 w-full rounded-xl bg-[var(--wasl-purple)] py-2.5 text-sm font-bold text-white"
            >
              إغلاق
            </button>
        </Modal>
      )}
    </>
  );
}
