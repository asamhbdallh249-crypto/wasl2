"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  resendRegistrationOtpAction,
  verifyRegistrationOtpAction,
} from "@/app/actions/auth";
import LanguageToggle from "@/components/LanguageToggle";
import { useLanguage } from "@/components/LanguageProvider";
import { translateAuthMessage } from "@/lib/i18n";

function maskTarget(target: string, channel: "email" | "phone"): string {
  if (channel === "email") {
    const [name, domain] = target.split("@");
    if (!name || !domain) return target;
    const visible = name.slice(0, Math.min(2, name.length));
    return `${visible}•••@${domain}`;
  }
  return `••••••${target.slice(-4)}`;
}

export default function OtpVerifyForm({
  channel,
  target,
}: {
  uid: number;
  channel: "email" | "phone";
  target: string;
}) {
  const [verifyState, verifyAction, verifying] = useActionState(
    verifyRegistrationOtpAction,
    undefined,
  );
  const [resendState, resendAction, resending] = useActionState(
    resendRegistrationOtpAction,
    undefined,
  );
  const [code, setCode] = useState("");
  const codeRef = useRef<HTMLInputElement>(null);
  const { language, t } = useLanguage();
  const maskedTarget = maskTarget(target, channel);
  const codeError = translateAuthMessage(language, verifyState?.fieldErrors?.code);
  const generalError = translateAuthMessage(language, verifyState?.error);

  useEffect(() => {
    if (codeError) codeRef.current?.focus();
  }, [codeError]);

  return (
    <div className="wasl-auth-screen relative flex min-h-screen items-center justify-center p-4">
      <div className="wasl-auth-controls"><LanguageToggle /></div>
      <div className="card wasl-auth-form w-full max-w-md space-y-4 border-t-4 border-t-wasl-gold p-6 md:p-8">
        <div className="text-center">
          <h1 className="text-2xl font-black text-wasl">{t("verifyAccount")}</h1>
          <p className="mt-1 text-sm text-muted">
            {t("otpInstruction")} {" "}
            <span dir="ltr" className="font-bold text-wasl">{maskedTarget}</span> {" "}
            {language === "ar" ? "عبر" : "via"} {channel === "phone" ? t("sms") : t("emailChannel")}.
          </p>
        </div>

        <form action={verifyAction} className="space-y-3">
          <input type="hidden" name="language" value={language} />
          <input
            ref={codeRef}
            id="otp-code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            dir="ltr"
            placeholder="000000"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
            className={`input text-center text-2xl font-black tracking-[0.5em]${codeError ? " wasl-field-invalid" : ""}`}
            aria-invalid={Boolean(codeError)}
            aria-describedby={codeError ? "otp-code-error" : undefined}
          />
          {codeError && <p id="otp-code-error" className="wasl-field-error" role="alert">{codeError}</p>}
          {generalError && !codeError && <div className="wasl-auth-alert" role="alert"><span aria-hidden="true">!</span><span>{generalError}</span></div>}
          <button disabled={verifying} className="btn btn-primary wasl-auth-submit w-full py-3 text-base">
            {verifying ? t("checking") : t("confirmAndLogin")}
          </button>
        </form>

        <form action={resendAction} className="text-center">
          <input type="hidden" name="language" value={language} />
          <button disabled={resending} className="text-sm font-bold text-wasl hover:underline">
            {resending ? t("sending") : t("resendCode")}
          </button>
          {resendState?.error && (
            <p className="mt-1 text-xs font-semibold text-rose-600">
              {translateAuthMessage(language, resendState.error)}
            </p>
          )}
          {resendState?.ok && (
            <p className="mt-1 text-xs font-semibold text-emerald-700">
              {translateAuthMessage(language, resendState.ok)}
            </p>
          )}
        </form>

        <div className="text-center text-xs text-muted">
          <Link href="/register" className="hover:underline">{t("backToRegister")}</Link>
        </div>
      </div>
    </div>
  );
}
