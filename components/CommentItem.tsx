"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import Modal from "@/components/Modal";
import Avatar from "@/components/Avatar";
import { deleteComment, editComment, toggleHideComment, setCommentReaction } from "@/app/actions/social";

type CommentAuthor = { id: number; name: string; avatar?: string };
const REACTIONS = [{ id: "like", emoji: "👍", label: "إعجاب" }, { id: "love", emoji: "❤️", label: "أحببته" }, { id: "care", emoji: "🥰", label: "أهتم" }, { id: "haha", emoji: "😂", label: "أضحكني" }, { id: "wow", emoji: "😮", label: "أذهلني" }, { id: "sad", emoji: "😢", label: "أحزنني" }, { id: "angry", emoji: "😡", label: "أغضبني" }] as const;

export default function CommentItem({
  commentId,
  content,
  author,
  timeLabel,
  canManage,
  isHidden = false,
  myReaction,
  reactionCounts,
}: {
  commentId: number;
  content: string;
  author: CommentAuthor;
  timeLabel: string;
  canManage: boolean;
  isHidden?: boolean;
  myReaction: string | null;
  reactionCounts: Record<string, number>;
}) {
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(content);
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();
  const [showReactions, setShowReactions] = useState(false);
  const currentReaction = REACTIONS.find((reaction) => reaction.id === myReaction);
  const reactionTotal = Object.values(reactionCounts).reduce((sum, value) => sum + value, 0);
  const chooseReaction = (reaction: string | null) => { setShowReactions(false); startTransition(async () => { await setCommentReaction(commentId, reaction); }); };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPress = useRef(false);

  const cancelTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const beginPress = () => {
    longPress.current = false;
    cancelTimer();
    timer.current = setTimeout(() => {
      longPress.current = true;
      setMenu(true);
    }, 550);
  };

  useEffect(() => () => cancelTimer(), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setNotice("تم نسخ التعليق");
    } catch {
      setNotice("تعذر النسخ من هذا المتصفح");
    }
    setMenu(false);
    setTimeout(() => setNotice(""), 1800);
  };

  const toggleHide = () => {
    setMenu(false);
    startTransition(async () => {
      await toggleHideComment(commentId);
    });
  };

  const remove = () => {
    setMenu(false);
    if (!window.confirm("هل تريد حذف هذا التعليق؟")) return;
    startTransition(async () => {
      await deleteComment(commentId);
    });
  };

  const save = () => {
    if (!draft.trim()) return;
    startTransition(async () => {
      await editComment(commentId, draft);
      setEditing(false);
    });
  };

  if (isHidden && !canManage) return null;

  return (
    <div className={`flex gap-2 ${isHidden ? "opacity-60" : ""}`}>
      <Link href={`/profile/${author.id}`} className="shrink-0">
        <Avatar user={author} size={32} />
      </Link>
      <div className="min-w-0">
        <div
          className="relative select-text rounded-2xl rounded-tr-md border border-slate-100 bg-slate-50 px-3 py-2"
          onTouchStart={beginPress}
          onTouchEnd={cancelTimer}
          onTouchMove={cancelTimer}
          onMouseDown={beginPress}
          onMouseUp={cancelTimer}
          onMouseLeave={cancelTimer}
          onContextMenu={(e) => {
            e.preventDefault();
            cancelTimer();
            setMenu(true);
          }}
          onClick={(e) => {
            if (longPress.current) {
              e.preventDefault();
              e.stopPropagation();
              longPress.current = false;
            }
          }}
        >
          <div className="flex items-center gap-2">
            <Link href={`/profile/${author.id}`} className="text-[13px] font-semibold hover:underline">
              {author.name}
            </Link>
            {isHidden && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                مخفي عن العامة
              </span>
            )}
          </div>
          <p className="whitespace-pre-wrap text-[14px]">{content}</p>
          {menu && (
            <>
              <button
                aria-label="إغلاق القائمة"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setMenu(false)}
              />
              <div
                dir="rtl"
                className="absolute right-0 top-full z-50 mt-1 min-w-44 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 shadow-xl"
              >
                <button
                  type="button"
                  onClick={copy}
                  className="block w-full px-4 py-2.5 text-right text-sm hover:bg-blue-50"
                >
                  📋 نسخ التعليق
                </button>
                {canManage && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(content);
                        setEditing(true);
                        setMenu(false);
                      }}
                      className="block w-full px-4 py-2.5 text-right text-sm hover:bg-blue-50"
                    >
                      ✏️ تعديل التعليق
                    </button>
                    <button
                      type="button"
                      onClick={toggleHide}
                      className="block w-full px-4 py-2.5 text-right text-sm text-amber-700 hover:bg-amber-50"
                    >
                      {isHidden ? "👁️ إظهار التعليق" : "🙈 إخفاء التعليق"}
                    </button>
                    <button
                      type="button"
                      onClick={remove}
                      className="block w-full px-4 py-2.5 text-right text-sm text-rose-600 hover:bg-rose-50"
                    >
                      🗑️ حذف التعليق
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 px-2 pt-1 text-xs text-muted">
          <div className="relative">
            <button type="button" disabled={pending} onClick={() => chooseReaction(currentReaction ? null : "like")} onContextMenu={(event) => { event.preventDefault(); setShowReactions((value) => !value); }} className={`font-bold hover:text-[var(--wasl-purple)] ${currentReaction ? "text-[var(--wasl-purple)]" : ""}`}>{currentReaction?.emoji ?? "👍"} {currentReaction?.label ?? "إعجاب"}{reactionTotal > 0 ? ` · ${reactionTotal}` : ""}</button>
            {showReactions && <div dir="rtl" className="absolute bottom-full right-0 z-50 mb-1 flex gap-1 rounded-full border border-[var(--wasl-line)] bg-[var(--wasl-card)] p-1 shadow-xl">{REACTIONS.map((reaction) => <button key={reaction.id} type="button" title={reaction.label} aria-label={reaction.label} onClick={() => chooseReaction(reaction.id)} className="flex h-8 w-8 items-center justify-center rounded-full text-lg hover:bg-[var(--wasl-soft-bg)]">{reaction.emoji}</button>)}</div>}
          </div>

          <span>{timeLabel}</span>
          {notice && (
            <span role="status" className="text-wasl">
              {notice}
            </span>
          )}
          <span className="text-slate-400">اضغط مطولاً للخيارات</span>
        </div>
      </div>

      {editing && (
        <Modal
          title="تعديل التعليق"
          onClose={() => setEditing(false)}
          panelClassName="w-full max-w-lg rounded-2xl bg-[var(--wasl-card)] p-5 text-[var(--wasl-ink)] shadow-2xl"
          overlayClassName="bg-slate-950/40"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            className="space-y-3"
          >
            <textarea
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={4}
              maxLength={2000}
              className="w-full rounded-xl border border-[var(--wasl-line)] bg-transparent p-3 text-sm text-[var(--wasl-ink)] outline-none focus:border-[var(--wasl-purple)]"
            />
            <div className="mt-3 flex gap-2">
              <button disabled={pending || !draft.trim()} className="btn btn-primary">
                حفظ التعديل
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-xl px-4 py-2 text-[var(--wasl-muted)] hover:bg-[var(--wasl-soft-bg)]"
              >
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
