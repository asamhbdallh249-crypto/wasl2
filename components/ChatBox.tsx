"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markConversationRead, sendMessage } from "@/app/actions/social";
import { useLanguage } from "@/components/LanguageProvider";

type Msg = { id: number; mine: boolean; content: string; time: string };

export default function ChatBox({
  otherId,
  messages,
  hasUnread,
}: {
  otherId: number;
  messages: Msg[];
  hasUnread: boolean;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  useEffect(() => {
    if (hasUnread) void markConversationRead(otherId);
  }, [hasUnread, otherId]);

  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [router]);

  return (
    <div className="flex h-[min(72dvh,680px)] min-h-[360px] min-w-0 flex-col max-sm:h-[min(62dvh,620px)]">
      <div
        aria-live="polite"
        className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-3 sm:p-4"
      >
        {messages.length === 0 && (
          <p dir="auto" className="px-2 pt-10 text-center text-sm leading-7 text-muted">
            {t("chatStart")}
          </p>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex min-w-0 ${message.mine ? "justify-start" : "justify-end"}`}
          >
            <div
              dir="auto"
              className={`max-w-[88%] break-words whitespace-pre-wrap rounded-2xl px-3 py-2 leading-7 sm:max-w-[75%] sm:px-4 ${
                message.mine
                  ? "wasl-gradient text-white"
                  : "border border-[var(--wasl-line)] bg-[var(--wasl-soft-bg)] text-[var(--wasl-ink)]"
              }`}
              title={message.time}
            >
              {message.content}
            </div>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      <form
        className="flex shrink-0 items-end gap-2 border-t border-[var(--wasl-line)] p-2 sm:p-3"
        onSubmit={(event) => {
          event.preventDefault();
          const message = text;
          if (!message.trim()) return;
          setText("");
          start(async () => {
            await sendMessage(otherId, message);
          });
        }}
      >
        <input
          dir="auto"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t("chatPlaceholder")}
          aria-label={t("chatPlaceholder")}
          autoComplete="off"
          className="min-h-11 min-w-0 flex-1 rounded-full border border-[var(--wasl-line)] bg-[var(--wasl-card)] px-4 py-2 text-start text-[var(--wasl-ink)] outline-none placeholder:text-[var(--wasl-muted)] focus:border-wasl-teal"
        />
        <button
          type="submit"
          disabled={pending || !text.trim()}
          className="btn btn-primary min-h-11 shrink-0 rounded-full px-4"
          aria-label={pending ? t("sendingMessage") : t("sendMessage")}
        >
          {pending ? t("sendingMessage") : t("sendMessage")}
        </button>
      </form>
    </div>
  );
}
