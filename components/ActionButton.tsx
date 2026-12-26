"use client";

import { useTransition, type ReactNode } from "react";

export default function ActionButton({
  action,
  children,
  className = "btn",
  confirmText,
  title,
}: {
  action: () => Promise<unknown>;
  children: ReactNode;
  className?: string;
  confirmText?: string;
  title?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      title={title}
      disabled={pending}
      className={`${className} ${pending ? "opacity-60" : ""}`}
      onClick={() => {
        if (confirmText && !window.confirm(confirmText)) return;
        start(async () => {
          await action();
        });
      }}
    >
      {children}
    </button>
  );
}
