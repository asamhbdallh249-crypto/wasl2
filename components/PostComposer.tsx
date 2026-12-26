"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPost } from "@/app/actions/social";
import Avatar from "@/components/Avatar";
import ImagePicker from "@/components/ImagePicker";

const FEELINGS = [
  "",
  "😊 سعيد",
  "😍 معجب",
  "😢 حزين",
  "😎 رائع",
  "🥳 محتفل",
  "😴 متعب",
  "🤩 متحمس",
  "🙏 ممتن",
];

export default function PostComposer({
  user,
  groupId,
  pageId,
  videoMode = false,
  variant = "default",
}: {
  user: { id: number; name: string; avatar: string };
  groupId?: number;
  pageId?: number;
  videoMode?: boolean;
  variant?: "default" | "community";
}) {
  const [open, setOpen] = useState(false);
  const [showVideo, setShowVideo] = useState(videoMode);
  const [resetKey, setResetKey] = useState(0);
  const [pending, start] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const first = user.name.split(" ")[0];

  useEffect(() => {
    const openComposer = () => {
      setShowVideo(videoMode);
      setOpen(true);
    };

    window.addEventListener("wasl:open-composer", openComposer);
    if (new URLSearchParams(window.location.search).get("compose") === "1") {
      openComposer();
      const url = new URL(window.location.href);
      url.searchParams.delete("compose");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    }

    return () => window.removeEventListener("wasl:open-composer", openComposer);
  }, [videoMode]);

  if (!open && variant === "community") {
    return (
      <div className="wasl-community-composer card">
        <Avatar user={user} size={40} />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="wasl-community-composer-trigger"
        >
          وصّل فكرة إلى مجتمعك
        </button>
        <button
          type="button"
          aria-label="إضافة صورة إلى منشورك"
          onClick={() => setOpen(true)}
          className="wasl-community-composer-image"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="m21 15-5-5L5 21" />
          </svg>
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <div className="card flex items-center gap-3 p-3">
        <Avatar user={user} size={40} />
        <button
          onClick={() => setOpen(true)}
          className="flex-1 rounded-full bg-surface px-4 py-2.5 text-right text-muted hover:bg-gray-200"
        >
          بماذا تفكر يا {first}؟
        </button>
        <button
          onClick={() => {
            setShowVideo(true);
            setOpen(true);
          }}
          className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:bg-surface sm:block"
        >
          🎥 فيديو
        </button>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      className="card space-y-3 p-4"
      action={(fd) =>
        start(async () => {
          await createPost(fd);
          formRef.current?.reset();
          setResetKey((k) => k + 1);
          setOpen(false);
          setShowVideo(videoMode);
        })
      }
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold">إنشاء منشور</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-full bg-surface px-2.5 py-1 text-muted hover:bg-gray-200"
        >
          ✕
        </button>
      </div>
      <div className="flex items-center gap-3">
        <Avatar user={user} size={40} />
        <div>
          <div className="font-semibold">{user.name}</div>
          {!groupId && (
            <select
              name="privacy"
              className="rounded bg-surface px-2 py-0.5 text-xs"
              defaultValue="public"
            >
              <option value="public">🌍 عام</option>
              <option value="friends">👥 الأصدقاء</option>
              <option value="only_me">🔒 أنا فقط</option>
            </select>
          )}
        </div>
      </div>
      {groupId ? <input type="hidden" name="groupId" value={groupId} /> : null}
      {pageId ? <input type="hidden" name="pageId" value={pageId} /> : null}
      <textarea
        name="content"
        rows={4}
        autoFocus
        placeholder={`بماذا تفكر يا ${first}؟`}
        className="w-full resize-none text-lg outline-none"
      />
      {showVideo && (
        <input
          name="video"
          dir="ltr"
          className="input"
          placeholder="رابط فيديو (YouTube أو رابط mp4 مباشر)"
        />
      )}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-300 p-2">
        <span className="px-1 text-sm font-semibold">أضف إلى منشورك</span>
        <ImagePicker key={resetKey} />
        <button
          type="button"
          className="btn text-sm"
          onClick={() => setShowVideo((v) => !v)}
        >
          🎥 فيديو
        </button>
        <select name="feeling" className="rounded-lg bg-gray-200 px-2 py-2 text-sm">
          {FEELINGS.map((f) => (
            <option key={f} value={f}>
              {f || "😀 شعور / نشاط"}
            </option>
          ))}
        </select>
      </div>
      <button disabled={pending} className="btn btn-primary w-full">
        {pending ? "جارٍ النشر..." : "نشر"}
      </button>
    </form>
  );
}
