"use client";

import { usePathname } from "next/navigation";
import BackButton from "@/components/BackButton";

function fallbackFor(pathname: string) {
  if (pathname.startsWith("/groups/")) return "/groups";
  if (pathname.startsWith("/pages/")) return "/pages";
  if (pathname.startsWith("/messages/")) return "/messages";
  return "/";
}

export default function GlobalBackButton() {
  const pathname = usePathname();

  return (
    <div className={pathname === "/" ? "hidden" : "mb-3"}>
      <BackButton
        fallbackHref={fallbackFor(pathname)}
        className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--wasl-line)] bg-[var(--wasl-card)] px-4 py-2 text-sm font-bold text-[var(--wasl-ink)] shadow-sm transition hover:bg-[var(--wasl-soft-bg)]"
      />
    </div>
  );
}
