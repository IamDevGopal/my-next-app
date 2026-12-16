"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { IconButton } from "./icon-button";

export function ExpandableWorkspace({
  children,
  label,
  expanded,
  onCollapse,
}: {
  children: ReactNode;
  label: string;
  expanded: boolean;
  onCollapse: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!expanded || !dialog) return;
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    /*
     * Promote the existing nonmodal workspace into the browser's modal layer.
     * Keeping the same subtree preserves drafts, history and socket ownership.
     */
    dialog.close();
    dialog.showModal();
    document.body.style.overflow = "hidden";
    if (opener instanceof HTMLElement && dialog.contains(opener)) {
      opener.focus({ preventScroll: true });
    }

    return () => {
      dialog.close();
      if (dialog.isConnected) dialog.show();
      document.body.style.overflow = previousOverflow;
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [expanded]);

  return (
    <dialog
      ref={dialogRef}
      open
      aria-label={label}
      aria-modal={expanded}
      className={
        "workspace-panel expandable-workspace" +
        (expanded ? " is-expanded" : "")
      }
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        event.stopPropagation();
        if (expanded) onCollapse();
      }}
    >
      {children}
    </dialog>
  );
}

export function WorkspaceExpandButton({
  expanded,
  onToggle,
}: {
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <IconButton
      label={expanded ? "Exit full window" : "Expand to full window"}
      aria-expanded={expanded}
      onClick={onToggle}
    >
      {expanded ? (
        <Minimize2 aria-hidden="true" className="size-4" />
      ) : (
        <Maximize2 aria-hidden="true" className="size-4" />
      )}
    </IconButton>
  );
}
