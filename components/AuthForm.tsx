"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { loginAction, registerAction, type AuthField } from "@/app/actions/auth";
import LanguageToggle from "@/components/LanguageToggle";
import { useLanguage } from "@/components/LanguageProvider";
import { translateAuthMessage } from "@/lib/i18n";

type FieldValues = Record<string, string>;

function InlineError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <p id={id} className="wasl-field-error" role="alert">{message}</p>;
}

function inferFieldErrors(message: string | undefined, mode: "login" | "register", contactMethod: "email" | "phone"): Partial<Record<AuthField, string>> {
  if (!message) return {};
  if (message.includes("رمز المصادقة الثنائية")) return { mfaCode: message };
  if (message.includes("بيانات الدخول غير صحيحة")) return { password: message };
  if (message.includes("اسم المستخدم")) return { username: message };
  if (message.includes("الاسم الكامل")) return { name: message };
  if (message.includes("الجنس")) return { gender: message };
  if (message.includes("تاريخ ميلاد") || message.includes("دون 13 سنة")) return { dateOfBirth: message };
  if (message.includes("كلمتا المرور")) return { confirmPassword: message };
  if (message.includes("كلمة المرور")) return { password: message };
  if (message.includes("البريد الإلكتروني")) return { [mode === "login" ? "identifier" : "email"]: message };
  if (message.includes("رقم الهاتف")) return { [mode === "login" ? "identifier" : "phone"]: message };
  if (message.includes("رمز التحقق")) return { code: message };
  if (message.includes("بيانات الاتصال")) return { [contactMethod]: message };
  return {};
}

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [state, action, pending] = useActionState(
    mode === "login" ? loginAction : registerAction,
    undefined,
  );
  const { language, t } = useLanguage();
  const [contactMethod, setContactMethod] = useState<"email" | "phone">("email");
  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [values, setValues] = useState<FieldValues>({});
  const currentYear = new Date().getFullYear();
  const daysInBirthMonth = birthMonth && birthYear
    ? new Date(Number(birthYear), Number(birthMonth), 0).getDate()
    : 31;
  const birthDateValue = birthDay && birthMonth && birthYear
    ? `${birthYear}-${birthMonth.padStart(2, "0")}-${birthDay.padStart(2, "0")}`
    : "";
  const isLogin = mode === "login";
  const fieldErrors = state?.fieldErrors ?? inferFieldErrors(state?.error, mode, contactMethod);
  const firstError = Object.keys(fieldErrors)[0] as AuthField | undefined;
  const firstErrorMessage = firstError ? fieldErrors[firstError] : undefined;

  const valueFor = (name: string) => values[name] ?? "";
  const setValue = (name: string, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
  };
  const errorFor = (field: AuthField) =>
    translateAuthMessage(language, fieldErrors[field]);
  const errorClass = (field: AuthField) =>
    `input${errorFor(field) ? " wasl-field-invalid" : ""}`;
  const errorAttrs = (field: AuthField) => ({
    "aria-invalid": Boolean(errorFor(field)),
    "aria-describedby": errorFor(field) ? `auth-${field}-error` : undefined,
  });

  useEffect(() => {
    if (!firstError) return;
    const targetId = firstError === "dateOfBirth" ? "auth-birth-day" : `auth-${firstError}`;
    document.getElementById(targetId)?.focus();
  }, [firstError, firstErrorMessage]);

  const localizedMonths = language === "ar"
    ? ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
    : ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  return (
    <div className={`wasl-auth-screen relative flex min-h-screen items-center justify-center overflow-hidden p-4${isLogin ? " wasl-auth-login" : " wasl-auth-register"}`}>
      <div className="wasl-auth-controls"><LanguageToggle /></div>
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-wasl-blue/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-wasl-gold/20 blur-3xl" />
      <div className="relative grid w-full max-w-5xl items-center gap-8 md:grid-cols-2">
        <div className="wasl-auth-hero relative order-2 min-h-[430px] overflow-hidden rounded-[2rem] text-center text-white shadow-2xl md:order-2 md:min-h-[620px]">
          <img src="/wasl-community-globe.png"
            alt={language === "ar" ? "أشخاص يتواصلون عبر وصل حول الكرة الأرضية" : "People connecting through Wasl around the world"}
            className="wasl-auth-visual absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#063f3b]/95 via-[#063f3b]/10 to-[#063f3b]/5" />
          <div className="relative z-10 flex h-full min-h-[430px] flex-col items-center justify-end px-6 pb-8 md:min-h-[620px] md:pb-10">
            <img src="/wasl-logo.png" alt="Wasl | وصل"
              className="mb-3 h-20 w-20 rounded-2xl object-cover shadow-xl ring-2 ring-white/70 md:h-24 md:w-24" />
            <h1 className="text-4xl font-black tracking-tight md:text-5xl">وصل</h1>
            <div className="mt-1 text-xl font-bold tracking-[.28em]">WASL</div>
            <p className="mt-4 text-xl font-extrabold leading-relaxed text-white">{t("brandTagline")}</p>
            <p className="mt-2 max-w-sm text-sm leading-7 text-white/90">{t("heroCopy")}</p>
          </div>
          <span className="wasl-orbit-decoration wasl-orbit-one" aria-hidden="true" />
          <span className="wasl-orbit-decoration wasl-orbit-two" aria-hidden="true" />
        </div>

        <form action={action} className="wasl-auth-form card order-1 space-y-3 border-t-4 border-t-wasl-gold p-6 md:order-1 md:p-8">
          <input type="hidden" name="language" value={language} />
          {!isLogin && <input type="hidden" name="contactMethod" value={contactMethod} />}
          <div className="wasl-auth-kicker" aria-label={t("secureAccount")}>
            <span className="wasl-auth-kicker-dot" aria-hidden="true" />
            <span>{isLogin ? t("loginKicker") : "WASL · وصل"}</span>
          </div>
          <div className="mb-2 text-center">
            <h2 className="text-2xl font-black text-wasl">
              {isLogin ? t("loginTitle") : t("registerTitle")}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {isLogin ? t("loginSubtitle") : t("registerSubtitle")}
            </p>
          </div>

          {!isLogin && (
            <>
              <div>
                <input id="auth-name" name="name" required placeholder={t("fullName")}
                  value={valueFor("name")} onChange={(event) => setValue("name", event.target.value)}
                  className={errorClass("name")} {...errorAttrs("name")} />
                <InlineError id="auth-name-error" message={errorFor("name")} />
              </div>
              <div>
                <input id="auth-username" name="username" required dir="ltr" placeholder={t("username")}
                  value={valueFor("username")} onChange={(event) => setValue("username", event.target.value)}
                  className={`${errorClass("username")} text-right`} {...errorAttrs("username")} />
                <InlineError id="auth-username-error" message={errorFor("username")} />
              </div>
              <div>
                <select id="auth-gender" name="gender" required className={errorClass("gender")}
                  value={valueFor("gender")} onChange={(event) => setValue("gender", event.target.value)}
                  {...errorAttrs("gender")}>
                  <option value="">{t("genderRequired")}</option>
                  <option value="male">{t("male")}</option>
                  <option value="female">{t("female")}</option>
                </select>
                <InlineError id="auth-gender-error" message={errorFor("gender")} />
              </div>
              <div className="wasl-birthdate">
                <label className="mb-2 block text-sm font-bold text-wasl" htmlFor="auth-birth-day">
                  {t("birthDate")} <span className="text-rose-500">*</span>
                </label>
                <input type="hidden" name="dateOfBirth" value={birthDateValue} />
                <div className="grid grid-cols-3 gap-2">
                  <select id="auth-birth-day" required value={birthDay}
                    onChange={(event) => setBirthDay(event.target.value)}
                    className={`input${errorFor("dateOfBirth") ? " wasl-field-invalid" : ""}`} aria-label={t("day")}
                    aria-invalid={Boolean(errorFor("dateOfBirth"))} aria-describedby={errorFor("dateOfBirth") ? "auth-dateOfBirth-error" : undefined}>
                    <option value="">{t("day")}</option>
                    {Array.from({ length: daysInBirthMonth }, (_, index) => index + 1).map((day) =>
                      <option key={day} value={String(day)}>{day}</option>
                    )}
                  </select>
                  <select required value={birthMonth}
                    onChange={(event) => { setBirthMonth(event.target.value); setBirthDay(""); }}
                    className={`input${errorFor("dateOfBirth") ? " wasl-field-invalid" : ""}`} aria-label={t("month")}>
                    <option value="">{t("month")}</option>
                    {localizedMonths.map((month, index) =>
                      <option key={month} value={String(index + 1)}>{month}</option>
                    )}
                  </select>
                  <select required value={birthYear}
                    onChange={(event) => { setBirthYear(event.target.value); setBirthDay(""); }}
                    className={`input${errorFor("dateOfBirth") ? " wasl-field-invalid" : ""}`} aria-label={t("year")}>
                    <option value="">{t("year")}</option>
                    {Array.from({ length: 88 }, (_, index) => currentYear - 13 - index).map((year) =>
                      <option key={year} value={String(year)}>{year}</option>
                    )}
                  </select>
                </div>
                <InlineError id="auth-dateOfBirth-error" message={errorFor("dateOfBirth")} />
                <p className="mt-2 text-xs leading-6 text-muted">{t("birthDatePrivate")}</p>
              </div>
              <p className="wasl-auth-age-note px-1 text-[11px]">{t("agePolicy")}</p>
            </>
          )}

          {isLogin ? (
            <div>
              <input id="auth-identifier" name="identifier" required dir="ltr" placeholder={t("emailOrPhone")}
                value={valueFor("identifier")} onChange={(event) => setValue("identifier", event.target.value)}
                className={`${errorClass("identifier")} text-right`} {...errorAttrs("identifier")} />
              <InlineError id="auth-identifier-error" message={errorFor("identifier")} />
            </div>
          ) : (
            <div className="space-y-2">
              <div className="wasl-contact-switch" role="group" aria-label={language === "ar" ? "طريقة التسجيل" : "Registration method"}>
                <button type="button" onClick={() => setContactMethod("email")} aria-pressed={contactMethod === "email"}
                  className={contactMethod === "email" ? "wasl-contact-option is-active" : "wasl-contact-option"}>
                  {t("emailRegistration")}
                </button>
                <button type="button" onClick={() => setContactMethod("phone")} aria-pressed={contactMethod === "phone"}
                  className={contactMethod === "phone" ? "wasl-contact-option is-active" : "wasl-contact-option"}>
                  {t("phoneRegistration")}
                </button>
              </div>
              {contactMethod === "email" ? (
                <div>
                  <input id="auth-email" name="email" type="email" required dir="ltr" placeholder={t("email")}
                    value={valueFor("email")} onChange={(event) => setValue("email", event.target.value)}
                    className={`${errorClass("email")} text-right`} {...errorAttrs("email")} />
                  <InlineError id="auth-email-error" message={errorFor("email")} />
                </div>
              ) : (
                <div>
                  <input id="auth-phone" name="phone" type="tel" required dir="ltr" placeholder={t("phoneExample")}
                    value={valueFor("phone")} onChange={(event) => setValue("phone", event.target.value)}
                    className={`${errorClass("phone")} text-right`} {...errorAttrs("phone")} />
                  <InlineError id="auth-phone-error" message={errorFor("phone")} />
                </div>
              )}
            </div>
          )}

          <div>
            <input id="auth-password" name="password" type="password" required dir="ltr" placeholder={t("password")}
              value={valueFor("password")} onChange={(event) => setValue("password", event.target.value)}
              className={`${errorClass("password")} text-right`} {...errorAttrs("password")} />
            <InlineError id="auth-password-error" message={errorFor("password")} />
          </div>

          {isLogin && (
            <div>
              <input id="auth-mfaCode" name="mfaCode" inputMode="numeric" autoComplete="one-time-code"
                pattern="[0-9]{6}" maxLength={6} dir="ltr" aria-label={t("mfaCode")} placeholder={t("mfaCode")}
                value={valueFor("mfaCode")} onChange={(event) => setValue("mfaCode", event.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                className={`${errorClass("mfaCode")} text-right text-sm`} {...errorAttrs("mfaCode")} />
              <InlineError id="auth-mfaCode-error" message={errorFor("mfaCode")} />
            </div>
          )}

          {!isLogin && (
            <div>
              <input id="auth-confirmPassword" name="confirmPassword" type="password" required dir="ltr" placeholder={t("confirmPassword")}
                value={valueFor("confirmPassword")} onChange={(event) => setValue("confirmPassword", event.target.value)}
                className={`${errorClass("confirmPassword")} text-right`} {...errorAttrs("confirmPassword")} />
              <InlineError id="auth-confirmPassword-error" message={errorFor("confirmPassword")} />
            </div>
          )}

          {state?.error && (
            <div className="wasl-auth-alert" role="alert">
              <span aria-hidden="true">!</span>
              <span>{translateAuthMessage(language, state.error)}</span>
            </div>
          )}

          <button disabled={pending} className="btn btn-primary wasl-auth-submit w-full py-3 text-base">
            {pending ? t("checking") : isLogin ? t("login") : t("createAccount")}
          </button>

          <div className="pt-2 text-center text-sm text-muted">
            {isLogin ? (
              <>
                {t("noAccount")} {" "}
                <Link href="/register" className="font-bold text-wasl hover:underline">{t("createAccountLink")}</Link>
              </>
            ) : (
              <>
                {t("haveAccount")} {" "}
                <Link href="/login" className="font-bold text-wasl hover:underline">{t("loginLink")}</Link>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
