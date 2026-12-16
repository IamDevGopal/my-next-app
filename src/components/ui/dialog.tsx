"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function Dialog({
  children,
  label,
  onClose,
  open = true,
  dismissible = true,
  descriptionId,
}: {
  children: ReactNode;
  label: string;
  onClose: () => void | Promise<void>;
  open?: boolean;
  dismissible?: boolean;
  descriptionId?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [open]);
  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-label={label}
      aria-describedby={descriptionId}
      className="fixed inset-0 m-0 hidden h-dvh w-screen max-h-none max-w-none items-center justify-center overflow-y-auto border-0 bg-transparent p-4 open:flex backdrop:bg-slate-950/40"
      onClick={(event) => {
        if (event.target === event.currentTarget && dismissible) void onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (dismissible) void onClose();
      }}
    >
      {children}
    </dialog>
  );
}
