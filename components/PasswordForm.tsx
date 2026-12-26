"use client";

import { useActionState } from "react";
import { changePassword } from "@/app/actions/social";
import { useLanguage } from "@/components/LanguageProvider";

export default function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);
  const { language } = useLanguage();
  const isEnglish = language === "en";
  const errorMessage = state?.error
    ? isEnglish
      ? state.error === "كلمة المرور الحالية غير صحيحة"
        ? "The current password is incorrect."
        : state.error === "كلمة المرور الجديدة قصيرة (6 أحرف على الأقل)"
          ? "The new password must be at least 6 characters long."
          : state.error
      : state.error
    : undefined;

  return (
    <form action={action} className="grid min-w-0 gap-3 sm:grid-cols-2" dir={isEnglish ? "ltr" : "rtl"}>
      <label className="block min-w-0 space-y-1.5 text-sm font-semibold">
        <span>{isEnglish ? "Current password" : "كلمة المرور الحالية"}</span>
        <input
          name="old"
          type="password"
          required
          autoComplete="current-password"
          aria-label={isEnglish ? "Current password" : "كلمة المرور الحالية"}
          placeholder={isEnglish ? "Enter your current password" : "أدخل كلمة المرور الحالية"}
          className="input min-h-11 w-full min-w-0"
        />
      </label>
      <label className="block min-w-0 space-y-1.5 text-sm font-semibold">
        <span>{isEnglish ? "New password" : "كلمة المرور الجديدة"}</span>
        <input
          name="new"
          type="password"
          required
          autoComplete="new-password"
          aria-label={isEnglish ? "New password" : "كلمة المرور الجديدة"}
          placeholder={isEnglish ? "Enter your new password" : "أدخل كلمة المرور الجديدة"}
          className="input min-h-11 w-full min-w-0"
        />
      </label>
      {errorMessage && (
        <p role="alert" dir="auto" className="min-w-0 break-words rounded-lg bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">
          {errorMessage}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="min-w-0 rounded-lg bg-green-50 p-3 text-sm text-green-700 sm:col-span-2">
          {isEnglish ? "Password changed successfully." : "تم تغيير كلمة المرور بنجاح."}
        </p>
      )}
      <button
        disabled={pending}
        className="btn btn-primary min-h-11 w-full sm:col-span-2 sm:w-auto"
      >
        {pending
          ? (isEnglish ? "Updating…" : "جارٍ التغيير…")
          : (isEnglish ? "Change password" : "تغيير كلمة المرور")}
      </button>
    </form>
  );
}
