"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";

export interface ContextMenuItem {
  label: string;
  href?: string;
  icon?: ReactNode;
  danger?: boolean;
  action?: () => Promise<unknown>;
  confirmText?: string;
}

export default function ContextMenu({
  items,
  label = "المزيد من الخيارات",
}: {
  items: ContextMenuItem[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismissOutside(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [open]);

  function run(item: ContextMenuItem) {
    if (!item.action || pending) return;
    if (item.confirmText && !window.confirm(item.confirmText)) return;

    startTransition(async () => {
      await item.action?.();
      setOpen(false);
    });
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        className="btn min-w-10 px-3 text-xl leading-none"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        ⋮
      </button>
      {open && (
        <div
          className="absolute left-0 top-12 z-30 min-w-52 rounded-2xl border border-[var(--wasl-line)] bg-[var(--wasl-card)] p-2 text-[var(--wasl-ink)] shadow-xl"
          role="menu"
        >
          {items.map((item) => {
            const className = `flex w-full items-center gap-2 rounded-xl px-3 py-2 text-right text-sm font-semibold transition hover:bg-[var(--wasl-soft-bg)] ${
              item.danger ? "text-red-600" : "text-[var(--wasl-ink)]"
            } ${pending ? "opacity-60" : ""}`;

            if (item.href) {
              return (
                <Link
                  key={`${item.label}-${item.href}`}
                  href={item.href}
                  className={className}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            }

            return (
              <button
                key={item.label}
                type="button"
                className={className}
                role="menuitem"
                disabled={pending}
                onClick={() => run(item)}
              >
                <span aria-hidden="true">{item.icon}</span>
                <span>{pending && item.action ? "جارٍ التنفيذ..." : item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
