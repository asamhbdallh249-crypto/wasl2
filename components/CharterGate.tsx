"use client";
import { useEffect, useState, useTransition } from "react";
import { acceptCurrentCharter } from "@/app/actions/charter";
import { CHARTER_WAIT_SECONDS, CHARTER_SECTIONS, CURRENT_CHARTER_VERSION } from "@/lib/charter-content";
export default function CharterGate() {
  const [seconds, setSeconds] = useState(CHARTER_WAIT_SECONDS);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  useEffect(() => { const id = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000); return () => window.clearInterval(id); }, []);
  return <div dir="rtl" className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/80 p-3 sm:p-6">
    <section className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-[var(--wasl-card)] text-[var(--wasl-ink)] shadow-2xl">
      <header className="flex items-center gap-3 border-b border-[var(--wasl-line)] p-5">{/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/wasl-logo.png" alt="WASL" className="h-12 w-12 rounded-xl object-cover" /><div><p className="text-xs font-bold tracking-widest text-[var(--wasl-purple)]">WASL | وصل</p><h1 className="text-xl font-black">ميثاق المجتمع الرقمي</h1><p className="text-xs text-[var(--wasl-muted)]">{CURRENT_CHARTER_VERSION}</p></div></header>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 leading-8"><p className="text-center font-bold">منصة تجمعنا.. وحقوقنا تحمينا.. واحترامنا يصنع مجتمعنا.</p>{CHARTER_SECTIONS.map((section, index) => <section key={section.title}><h2 className="mb-1 text-base font-black text-[var(--wasl-purple)]">{index + 1}. {section.title}</h2><p className="text-sm">{section.body}</p></section>)}<p className="rounded-2xl bg-[var(--wasl-soft-bg)] p-4 text-center font-black">خصوصيتك حق، وحرية تعبيرك حق، وكرامتك خط أحمر.</p></div>
      <footer className="border-t border-[var(--wasl-line)] p-4"><p className="mb-3 text-center text-sm text-[var(--wasl-muted)]">{seconds ? `يرجى قراءة الميثاق. يتاح زر الموافقة بعد ${seconds} ثانية.` : "يمكنك الآن تأكيد قراءتك للميثاق."}</p>{error && <p className="mb-2 text-center text-sm text-rose-600">{error}</p>}<button type="button" disabled={seconds > 0 || pending} onClick={() => startTransition(async () => { const result = await acceptCurrentCharter(); if (result?.error) setError(result.error); })} className="w-full rounded-xl bg-[var(--wasl-purple)] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">قرأت الميثاق وأوافق على الالتزام به</button></footer>
    </section>
  </div>;
}
