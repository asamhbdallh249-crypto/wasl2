"use client";

import { useCallback, useState, useTransition, type ReactNode } from "react";
import Modal from "@/components/Modal";

export default function CreateForm({
  label,
  title,
  action,
  submitLabel = "حفظ",
  children,
}: {
  label: string;
  title?: string;
  action: (fd: FormData) => Promise<unknown>;
  submitLabel?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(0);
  const [pending, start] = useTransition();
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn btn-primary">
        {label}
      </button>
      {open && (
        <Modal title={title ?? label} onClose={close}>
          <form
            key={key}
            className="space-y-3"
            action={(fd) =>
              start(async () => {
                await action(fd);
                close();
                setKey((k) => k + 1);
              })
            }
          >
            {children}
            <button disabled={pending} className="btn btn-primary w-full">
              {pending ? "..." : submitLabel}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
