"use client";

import { useState, useTransition } from "react";
import { confirmMfaSetup, startMfaSetup } from "@/app/actions/mfa";

export default function MfaSetup() {
  const [secret, setSecret] = useState("");
  const [uri, setUri] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function begin() {
    setError(""); setMessage("");
    startTransition(async () => {
      const result = await startMfaSetup();
      if (result.error) setError(result.error);
      else { setSecret(result.secret || ""); setUri(result.uri || ""); }
    });
  }

  function verify(formData: FormData) {
    setError(""); setMessage("");
    startTransition(async () => {
      const result = await confirmMfaSetup(formData);
      if (result.error) setError(result.error);
      if (result.success) { setMessage(result.success); setSecret(""); setUri(""); }
    });
  }

  return <section className="card space-y-4 p-5">
    <div><h2 className="text-lg font-black">المصادقة الثنائية للحساب الإداري</h2><p className="mt-1 text-sm text-muted">استخدم تطبيق مصادقة يدعم TOTP مثل Google Authenticator أو Microsoft Authenticator أو 2FAS.</p></div>
    {!secret ? <button type="button" disabled={pending} onClick={begin} className="btn btn-primary">{pending ? "جارٍ الإنشاء…" : "بدء إعداد المصادقة الثنائية"}</button> : <div className="space-y-3">
      <p className="text-sm">أضف حساباً يدوياً في تطبيق المصادقة، واختر نوع TOTP بفترة 30 ثانية و6 أرقام.</p>
      <div className="rounded-xl bg-slate-100 p-3"><div className="text-xs text-slate-600">المفتاح السري — لا تشاركه مع أحد</div><code dir="ltr" className="mt-1 block break-all text-sm font-bold">{secret}</code></div>
      <details><summary className="cursor-pointer text-sm font-semibold">عرض رابط إعداد التطبيق</summary><code dir="ltr" className="mt-2 block break-all text-xs">{uri}</code></details>
      <form action={verify} className="flex flex-wrap gap-2"><input name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="الرمز المكوّن من 6 أرقام" className="input max-w-xs" dir="ltr"/><button disabled={pending} className="btn btn-primary">تأكيد وتفعيل</button></form>
    </div>}
    {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}
    {message && <p role="status" className="text-sm font-semibold text-green-700">{message}</p>}
  </section>;
}
