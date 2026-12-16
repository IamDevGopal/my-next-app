"use client";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { getErrorMessage } from "@/lib/http/get-error-message";

export function CompanyDialog({
  title,
  description,
  children,
  busy = false,
  onClose,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  busy?: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog label={title} onClose={onClose} dismissible={!busy}>
      <section className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-ui border border-border bg-surface shadow-xl">
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border p-5 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            {description && (
              <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
            )}
          </div>
          <IconButton label="Close dialog" disabled={busy} onClick={onClose}>
            <X className="size-4" />
          </IconButton>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6">
          {children}
        </div>
      </section>
    </Dialog>
  );
}
export function CompanyActionDialog({
  title,
  description,
  submitLabel,
  children,
  sensitive = false,
  danger = false,
  submit,
  onCompleted,
  onClose,
}: {
  title: string;
  description: string;
  submitLabel: string;
  children?: ReactNode;
  sensitive?: boolean;
  danger?: boolean;
  submit: (data: FormData, signal: AbortSignal) => Promise<string>;
  onCompleted: (message: string) => void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = useRef<AbortController | null>(null);
  const lock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    active.current = controller;
    return () => controller.abort();
  }, []);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const controller = active.current;
    if (lock.current || !controller || controller.signal.aborted) return;
    const form = event.currentTarget;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      const message = await submit(new FormData(form), controller.signal);
      if (!controller.signal.aborted) {
        onCompleted(message);
        onClose();
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(getErrorMessage(failure));
    } finally {
      const password = form.elements.namedItem("currentPassword");
      if (password instanceof HTMLInputElement) password.value = "";
      lock.current = false;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return (
    <CompanyDialog
      title={title}
      description={description}
      busy={busy}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => void save(event)}
        aria-busy={busy}
        className="space-y-5"
      >
        <fieldset disabled={busy} className="space-y-4">
          {children}
          {sensitive && (
            <label className="block text-sm font-medium">
              Your current password
              <input
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                className="workspace-field mt-2"
              />
            </label>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-ui border border-danger/20 bg-danger-surface p-3 text-sm leading-6 text-danger"
            >
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <Button onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={danger ? "danger" : "primary"}
              disabled={busy}
            >
              {busy ? "Saving…" : submitLabel}
            </Button>
          </div>
        </fieldset>
      </form>
    </CompanyDialog>
  );
}
