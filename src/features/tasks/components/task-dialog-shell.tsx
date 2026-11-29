"use client";

import type { ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog";

export function TaskDialogShell({
  children,
  label,
  onClose,
}: {
  children: ReactNode;
  label: string;
  onClose: () => void | Promise<void>;
}) {
  return (
    <Dialog label={label} onClose={onClose}>
      {children}
    </Dialog>
  );
}
