"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { ReactNode } from "react";
import type { AccountEvaluation } from "@/lib/account-evaluation";

type Props = {
  name: string;
  avatarUrl?: string | null;
  evaluation: AccountEvaluation;
};

const MENU = [
  { href: "/", label: "آخر الأخبار", icon: "news" },
  { href: "/groups", label: "المجموعات المشترك بها", icon: "groups" },
  { href: "/events", label: "المناسبات", icon: "calendar" },
  { href: "/support", label: "مركز البلاغات والدعم", icon: "support" },
  { href: "/earnings", label: "لوحة الأرباح والمكافآت", icon: "wallet" },
] as const;

type IconName = (typeof MENU)[number]["icon"];

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function MenuIcon({ name }: { name: IconName }) {
  switch (name) {
    case "news":
      return <Svg><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 8h10M7 12h10M7 16h6" /></Svg>;
    case "groups":
      return <Svg><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.5A6.5 6.5 0 0 1 21.5 20" /></Svg>;
    case "calendar":
      return <Svg><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M8 2v4M16 2v4" /></Svg>;
    case "support":
      return <Svg><path d="M4 13v-2a8 8 0 0 1 16 0v2" /><path d="M4 13h3v6H6a2 2 0 0 1-2-2v-4Zm16 0h-3v6h1a2 2 0 0 0 2-2v-4ZM8 20h5" /></Svg>;
    case "wallet":
      return <Svg><circle cx="12" cy="12" r="9" /><path d="M14.5 9.5c-.4-.8-1.3-1.2-2.5-1.2-1.5 0-2.5.7-2.5 1.8 0 2.4 5 1.2 5 3.6 0 1.1-1 1.8-2.5 1.8-1.2 0-2.1-.4-2.5-1.2M12 6.5v1.3M12 16.2v1.3" /></Svg>;
  }
}

function EvaluationPanel({
  name,
  avatarUrl,
  evaluation,
  summary = false,
}: Props & { summary?: boolean }) {
  const initial = name.trim().charAt(0) || "و";

  return (
    <div className="flex items-start gap-3 p-4 text-white">
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt=""
          className="h-12 w-12 shrink-0 rounded-full border-2 border-white/80 object-cover"
        />
      ) : (
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-white/80 bg-white/20 text-lg font-extrabold">
          {initial}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-extrabold">{name}</div>
        <p className="mt-1 text-sm font-extrabold">{evaluation.level}</p>
        <p className="mt-1 text-xs leading-5 text-white/90">
          {evaluation.message}
        </p>
      </div>
      {summary && (
        <span className="mt-1 shrink-0 text-xl text-white/90" aria-hidden="true">
          ⌄
        </span>
      )}
    </div>
  );
}

function MainMenu({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="القائمة الجانبية"
      className="rounded-2xl border border-[var(--wasl-line)] bg-[var(--wasl-card)] p-2 shadow-sm"
    >
      {MENU.map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-12 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
              active
                ? "bg-[var(--wasl-soft-bg)] font-extrabold text-[var(--wasl-purple)]"
                : "font-semibold text-[var(--wasl-ink)] hover:bg-[var(--wasl-soft-bg)]"
            }`}
          >
            <span className="shrink-0 text-[var(--wasl-muted)]">
              <MenuIcon name={item.icon} />
            </span>
            <span className="min-w-0 flex-1">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function SecurityBox({
  guardOn,
  onToggle,
}: {
  guardOn: boolean;
  onToggle: () => void;
}) {
  return (
    <section className="rounded-2xl border border-[var(--wasl-line)] bg-[var(--wasl-card)] p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--wasl-soft-bg)] text-[var(--wasl-purple)]">
          <Svg><path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z" /><path d="M9 12l2 2 4-4" /></Svg>
        </span>
        <div className="min-w-0">
          <div className="text-sm font-extrabold text-[var(--wasl-ink)]">الحماية</div>
          <div className="text-xs text-[var(--wasl-muted)]">WASL AI GUARD · تصفح آمن وموثوق</div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-xs font-semibold text-[var(--wasl-muted)]">
          <span className={`h-2 w-2 rounded-full ${guardOn ? "bg-emerald-500" : "bg-slate-400"}`} />
          {guardOn ? "النظام يعمل بكفاءة" : "النظام متوقف"}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={guardOn}
          aria-label="تفعيل حماية WASL AI GUARD"
          onClick={onToggle}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${guardOn ? "bg-[var(--wasl-purple)]" : "bg-slate-300"}`}
        >
          <span className={`absolute start-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${guardOn ? "-translate-x-5" : ""}`} />
        </button>
      </div>
    </section>
  );
}

function AnalyticsBox({ active }: { active: boolean }) {
  return (
    <Link
      href="/performance"
      aria-current={active ? "page" : undefined}
      className={`flex min-h-14 items-center gap-3 rounded-2xl border border-[var(--wasl-line)] p-4 text-sm font-extrabold shadow-sm transition ${
        active
          ? "bg-[var(--wasl-soft-bg)] text-[var(--wasl-purple)]"
          : "bg-[var(--wasl-card)] text-[var(--wasl-ink)] hover:bg-[var(--wasl-soft-bg)]"
      }`}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--wasl-soft-bg)] text-[var(--wasl-purple)]">
        <Svg><path d="M3 3v18h18" /><path d="m7 14 4-4 3 3 6-7" /></Svg>
      </span>
      <span>أداء الحساب</span>
    </Link>
  );
}

function AdvertisingBox({ active }: { active: boolean }) {
  return (
    <Link
      href="/advertising"
      aria-current={active ? "page" : undefined}
      className={`flex min-h-14 items-center gap-3 rounded-2xl border border-[var(--wasl-line)] p-4 text-sm font-extrabold shadow-sm transition ${
        active
          ? "bg-[var(--wasl-soft-bg)] text-[var(--wasl-purple)]"
          : "bg-[var(--wasl-card)] text-[var(--wasl-ink)] hover:bg-[var(--wasl-soft-bg)]"
      }`}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--wasl-soft-bg)] text-[var(--wasl-purple)]">
        <Svg><path d="M3 11v2a2 2 0 0 0 2 2h2l9 5V4l-9 5H5a2 2 0 0 0-2 2Z" /><path d="m7 15 1.5 6" /><path d="M20 9a4 4 0 0 1 0 6" /></Svg>
      </span>
      <span>الإعلانات والترويج</span>
    </Link>
  );
}

export default function RightSidebar({ name, avatarUrl, evaluation }: Props) {
  const [guardOn, setGuardOn] = useState(true);
  const pathname = usePathname();
  const isPerformancePage = pathname === "/performance";
  const isAdvertisingPage = pathname === "/advertising" || pathname.startsWith("/advertising/");
  const toggleGuard = () => setGuardOn((enabled) => !enabled);

  return (
    <div className="space-y-3">
      <div className="hidden space-y-3 lg:block">
        <section className="overflow-hidden rounded-2xl border border-[var(--wasl-line)] shadow-sm">
          <div className="bg-gradient-to-l from-[#0d4f4a] to-[#269b91]">
            <EvaluationPanel name={name} avatarUrl={avatarUrl} evaluation={evaluation} />
          </div>
        </section>
        <MainMenu pathname={pathname} />
        <SecurityBox guardOn={guardOn} onToggle={toggleGuard} />
        <AnalyticsBox active={isPerformancePage} />
        <AdvertisingBox active={isAdvertisingPage} />
      </div>

      <details className="overflow-hidden rounded-2xl border border-[var(--wasl-line)] shadow-sm lg:hidden">
        <summary className="list-none cursor-pointer bg-gradient-to-l from-[#0d4f4a] to-[#269b91] [&::-webkit-details-marker]:hidden">
          <EvaluationPanel
            name={name}
            avatarUrl={avatarUrl}
            evaluation={evaluation}
            summary
          />
        </summary>
        <div className="space-y-3 bg-[var(--wasl-paper)] p-2">
          <MainMenu pathname={pathname} />
          <SecurityBox guardOn={guardOn} onToggle={toggleGuard} />
          <AnalyticsBox active={isPerformancePage} />
          <AdvertisingBox active={isAdvertisingPage} />
        </div>
      </details>
    </div>
  );
}
