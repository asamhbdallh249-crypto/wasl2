"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState, useTransition } from "react";
import Avatar from "@/components/Avatar";
import ImagePicker from "@/components/ImagePicker";
import { createStory } from "@/app/actions/social";

type Story = {
  id: number;
  text: string;
  image: string;
  bg: string;
  user: { id: number; name: string; avatar: string };
};

const BGS = [
  "#0d4f4a",
  "#c89455",
  "#269b91",
  "#083f3b",
  "#e0ad78",
  "#245d96",
  "#102a5c",
];

const RING_GRADIENT = "linear-gradient(135deg, #c89455 0%, #269b91 100%)";

export default function StoriesBar({ stories }: { stories: Story[] }) {
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const [bg, setBg] = useState(BGS[0]);
  const [pending, start] = useTransition();

  const current = viewing !== null ? stories[viewing] : null;
  const hasPrev = viewing !== null && viewing > 0;
  const hasNext = viewing !== null && viewing < stories.length - 1;

  function go(step: number) {
    setViewing((v) => (v === null ? null : v + step));
  }

  // إغلاق بـ Escape والتنقل بالأسهم
  useEffect(() => {
    if (viewing === null && !creating) return;

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setCreating(false);
        setViewing(null);
        return;
      }
      if (viewing === null) return;
      if (e.key === "ArrowLeft" && viewing < stories.length - 1) {
        setViewing(viewing + 1);
      }
      if (e.key === "ArrowRight" && viewing > 0) {
        setViewing(viewing - 1);
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [creating, viewing, stories.length]);

  // منع تمرير الصفحة الخلفية أثناء فتح النوافذ
  useEffect(() => {
    const open = creating || viewing !== null;
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [creating, viewing]);

  return (
    <>
      <div className="flex gap-4 overflow-x-auto px-1 pb-2 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {/* زر إنشاء قصة */}
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="group flex w-[78px] shrink-0 flex-col items-center gap-2 text-center"
        >
          <span className="flex h-[74px] w-[74px] items-center justify-center rounded-full border-2 border-dashed border-[var(--wasl-accent)] bg-[var(--wasl-card)] text-3xl font-light text-[var(--wasl-purple)] shadow-sm transition group-hover:scale-105">
            +
          </span>
          <span className="text-xs font-semibold text-[var(--wasl-ink)]">
            إنشاء قصة
          </span>
        </button>

        {/* القصص */}
        {stories.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setViewing(i)}
            aria-label={`قصة ${s.user.name}`}
            className="group flex w-[78px] shrink-0 flex-col items-center gap-2 text-center"
          >
            <span
              className="flex h-[74px] w-[74px] items-center justify-center rounded-full p-[3px] transition group-hover:scale-105"
              style={{ background: RING_GRADIENT }}
            >
              <span
                className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-[3px] border-[var(--wasl-card)]"
                style={{ background: s.image ? "#000" : s.bg }}
              >
                {s.image ? (
                  <img src={s.image} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="px-2 text-center text-[10px] font-bold leading-tight text-white">
                    {s.text.slice(0, 24)}
                  </span>
                )}
              </span>
            </span>
            <span className="w-full truncate text-xs font-semibold text-[var(--wasl-ink)]">
              {s.user.name}
            </span>
          </button>
        ))}
      </div>

      {/* نافذة إنشاء قصة */}
      {creating && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="إنشاء قصة"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setCreating(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            className="card w-full max-w-md space-y-4 p-5"
            action={(fd) =>
              start(async () => {
                await createStory(fd);
                setCreating(false);
                setBg(BGS[0]);
              })
            }
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[var(--wasl-ink)]">
                إنشاء قصة
              </h3>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setCreating(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--wasl-muted)] hover:bg-[var(--wasl-soft-bg)]"
              >
                ✕
              </button>
            </div>

            <textarea
              name="text"
              rows={4}
              placeholder="اكتب نص القصة..."
              style={{ background: bg }}
              className="w-full resize-none rounded-2xl p-4 text-center text-xl font-bold text-white placeholder-white/70 outline-none"
            />

            <input type="hidden" name="bg" value={bg} />

            <div className="flex flex-wrap justify-center gap-2.5">
              {BGS.map((c) => (
                <button
                  type="button"
                  key={c}
                  aria-label={`لون الخلفية ${c}`}
                  aria-pressed={bg === c}
                  onClick={() => setBg(c)}
                  style={{ background: c }}
                  className={`h-8 w-8 rounded-full transition ${
                    bg === c
                      ? "ring-2 ring-[var(--wasl-accent)] ring-offset-2 ring-offset-[var(--wasl-card)]"
                      : ""
                  }`}
                />
              ))}
            </div>

            <ImagePicker label="📷 أو أضف صورة" />

            <button disabled={pending} className="btn btn-primary w-full">
              {pending ? "جارٍ النشر..." : "مشاركة في القصة"}
            </button>
          </form>
        </div>
      )}

      {/* نافذة عرض القصة */}
      {current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`قصة ${current.user.name}`}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setViewing(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: current.image ? "#000" : current.bg }}
            className="relative flex h-[85vh] w-full max-w-sm items-center justify-center overflow-hidden rounded-3xl text-white"
          >
            {current.image && (
              <img
                src={current.image}
                alt=""
                className="max-h-full max-w-full object-contain"
              />
            )}

            {/* الرأس: المستخدم وزر الإغلاق */}
            <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/50 to-transparent p-4">
              <div className="flex items-center gap-2">
                <Avatar user={current.user} size={36} />
                <span className="font-semibold drop-shadow">
                  {current.user.name}
                </span>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setViewing(null)}
                className="text-2xl leading-none"
              >
                ✕
              </button>
            </div>

            {current.text && (
              <p className="absolute inset-x-0 bottom-10 px-6 text-center text-2xl font-bold drop-shadow">
                {current.text}
              </p>
            )}

            {hasPrev && (
              <button
                type="button"
                aria-label="القصة السابقة"
                onClick={() => go(-1)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/30 px-2 py-1 text-3xl leading-none"
              >
                ›
              </button>
            )}
            {hasNext && (
              <button
                type="button"
                aria-label="القصة التالية"
                onClick={() => go(1)}
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/30 px-2 py-1 text-3xl leading-none"
              >
                ‹
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}