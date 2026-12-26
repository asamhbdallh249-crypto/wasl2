"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { findWaslHelpAnswer, type WaslHelpSource } from "@/lib/wasl-help";

type Message = {
  id: number;
  role: "assistant" | "user";
  text: string;
  sources?: WaslHelpSource[];
};

const QUICK_ACTIONS = [
  "كيف أنشئ منشوراً؟",
  "أين أجد إعدادات السلامة؟",
  "كيف أنضم إلى مجموعة؟",
  "كيف أنشئ فعالية؟",
];

export default function WaslAIAssistant() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: "assistant",
      text: "مرحباً، أنا مساعد وصل الإرشادي. أبحث في دليل المنصة وأرفق رابط المصدر عندما أجد إجابة مناسبة.",
      sources: [{ href: "/", label: "الصفحة الرئيسية" }],
    },
  ]);
  const nextMessageId = useRef(2);

  function send(text: string) {
    const clean = text.trim().slice(0, 500);
    if (!clean) return;
    const userMessageId = nextMessageId.current;
    const assistantMessageId = userMessageId + 1;
    nextMessageId.current += 2;
    const answer = findWaslHelpAnswer(clean);
    setMessages((current) => [
      ...current,
      { id: userMessageId, role: "user", text: clean },
      { id: assistantMessageId, role: "assistant", text: answer.answer, sources: answer.sources },
    ]);
    setDraft("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(draft);
  }

  return (
    <div className="wasl-ai-assistant" dir="rtl">
      {open && (
        <section className="wasl-ai-panel" aria-labelledby="wasl-ai-title">
          <header className="wasl-ai-panel-header">
            <div className="flex min-w-0 items-center gap-3">
              <span className="wasl-ai-shield" aria-hidden="true">✦</span>
              <div className="min-w-0">
                <h2 id="wasl-ai-title">مساعد وصل</h2>
                <p><span className="wasl-ai-status-dot" /> دليل إرشادي · قراءة فقط</p>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="إغلاق المساعد" className="wasl-ai-close">×</button>
          </header>

          <p className="px-3 pt-3 text-xs leading-5 text-muted">
            تُبحث الأسئلة محلياً في دليل موجز ولا تُرسل إلى خدمة خارجية. لا يستطيع المساعد النشر أو تغيير إعدادات حسابك.
          </p>

          <div className="wasl-ai-messages" aria-live="polite" aria-relevant="additions text">
            {messages.map((message) => (
              <div key={message.id} className={`wasl-ai-message ${message.role === "user" ? "is-user" : "is-assistant"}`}>
                <p className="whitespace-pre-wrap">{message.text}</p>
                {message.role === "assistant" && message.sources && message.sources.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2 border-t border-[var(--wasl-line)] pt-2 text-xs">
                    <span className="text-muted">المصدر:</span>
                    {message.sources.map((source) => (
                      <Link key={`${source.href}-${source.label}`} href={source.href} className="font-bold text-fb underline underline-offset-2">
                        {source.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="wasl-ai-quick-actions">
            {QUICK_ACTIONS.map((action) => (
              <button key={action} type="button" onClick={() => send(action)}>{action}</button>
            ))}
          </div>

          <form className="wasl-ai-form" onSubmit={handleSubmit}>
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={500}
              placeholder="اكتب سؤالك هنا..."
              aria-label="اكتب سؤالك"
            />
            <button type="submit" aria-label="إرسال السؤال" disabled={!draft.trim()}>←</button>
          </form>
        </section>
      )}

      <button type="button" className="wasl-ai-launcher" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label="فتح مساعد وصل">
        <span className="wasl-ai-launcher-icon" aria-hidden="true">✦</span>
        <span>مساعد وصل</span>
      </button>
    </div>
  );
}
