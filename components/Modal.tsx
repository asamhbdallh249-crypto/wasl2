"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function Modal({
  title,
  onClose,
  children,
  panelClassName = "card w-full max-w-lg p-5",
  overlayClassName = "bg-black/50",
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  panelClassName?: string;
  overlayClassName?: string;
}) {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCloseRef.current();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto p-3 sm:p-5 ${overlayClassName}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`relative max-h-[calc(100dvh-1.5rem)] overflow-y-auto sm:max-h-[calc(100dvh-2.5rem)] ${panelClassName}`}
      >
        <header className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-[var(--wasl-ink)]">{title}</h2>
          <button
            type="button"
            aria-label="إغلاق"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl text-[var(--wasl-muted)] transition hover:bg-[var(--wasl-soft-bg)] hover:text-[var(--wasl-ink)]"
          >
            ×
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
