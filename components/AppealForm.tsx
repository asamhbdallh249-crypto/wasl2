"use client";

import { useState, useTransition } from "react";
import { submitModerationAppeal } from "@/app/actions/safety";

export default function AppealForm({ reportId }: { reportId: number }) {
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    start(async () => {
      const result = await submitModerationAppeal(formData);
      setMessage(result.message);
      if (result.ok) form.reset();
    });
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-2 rounded-xl border border-[var(--wasl-line)] bg-[var(--wasl-card)] p-3">
      <input type="hidden" name="reportId" value={reportId} />
      <label className="block space-y-1.5 text-sm font-semibold">
        <span>سبب الاعتراض (20 حرفاً على الأقل)</span>
        <textarea name="reason" required minLength={20} maxLength={1000} rows={3} className="input resize-y" />
      </label>
      {message && <p role="status" className="text-sm font-semibold">{message}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-50">إرسال الاعتراض</button>
    </form>
  );
}
