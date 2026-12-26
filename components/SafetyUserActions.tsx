"use client";

import { useState, useTransition } from "react";
import { blockUser, muteUser, submitSafetyReport } from "@/app/actions/safety";

export default function SafetyUserActions({ userId }: { userId: number }) {
  const [showReport, setShowReport] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  function onReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    start(async () => {
      const result = await submitSafetyReport(formData);
      setMessage(result.message);
      if (result.ok) setShowReport(false);
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={() => { setShowReport((value) => !value); setMessage(""); }} className="btn">
        ⚑ إبلاغ عن الحساب
      </button>
      <button type="button" disabled={pending} onClick={() => start(async () => { await muteUser(userId); })} className="btn disabled:opacity-50">
        كتم الحساب
      </button>
      <button type="button" disabled={pending} onClick={() => {
        if (window.confirm("حظر هذا الحساب؟ سيُلغى الاتصال القائم وتُخفى محتوياته.")) {
          start(async () => { await blockUser(userId); });
        }
      }} className="btn text-rose-700 disabled:opacity-50">
        حظر الحساب
      </button>

      {showReport && (
        <form onSubmit={onReport} className="basis-full space-y-3 rounded-2xl border border-[var(--wasl-line)] bg-[var(--wasl-soft-bg)] p-4">
          <input type="hidden" name="targetType" value="account" />
          <input type="hidden" name="targetId" value={userId} />
          <label className="block space-y-1.5 text-sm font-semibold">
            <span>سبب البلاغ</span>
            <select name="reasonCode" required className="input">
              <option value="harassment">تحرش أو تنمر</option>
              <option value="impersonation">انتحال شخصية</option>
              <option value="spam">محتوى مزعج أو احتيالي</option>
              <option value="hate">خطاب كراهية</option>
              <option value="child_safety">سلامة قاصر</option>
              <option value="other">سبب آخر</option>
            </select>
          </label>
          <label className="block space-y-1.5 text-sm font-semibold">
            <span>تفاصيل اختيارية</span>
            <textarea name="details" maxLength={800} rows={3} className="input resize-y" />
          </label>
          {message && <p role="status" className="text-sm font-semibold">{message}</p>}
          <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-50">إرسال البلاغ بسرية</button>
        </form>
      )}
      {!showReport && message && <p role="status" className="basis-full text-sm font-semibold">{message}</p>}
    </div>
  );
}
