"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle } from "lucide-react";
import { usePathname } from "next/navigation";
import { Dialog } from "./dialog";
import { Button } from "./button";

type Confirmation = {
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
};
type Confirm = (options: Confirmation | string) => Promise<boolean>;
const ConfirmationContext = createContext<Confirm | null>(null);

export function ConfirmationProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [pending, setPending] = useState<Confirmation | null>(null);
  const resolve = useRef<((value: boolean) => void) | null>(null);
  const finish = useCallback((accepted: boolean) => {
    resolve.current?.(accepted);
    resolve.current = null;
    setPending(null);
  }, []);
  useEffect(() => {
    finish(false);
  }, [pathname, finish]);
  useEffect(
    () => () => {
      resolve.current?.(false);
    },
    [],
  );
  const confirm = useCallback<Confirm>((options) => {
    /* A second action cannot silently replace an unanswered decision. */
    if (resolve.current) return Promise.resolve(false);
    setPending(
      typeof options === "string"
        ? { title: "Confirm action", description: options }
        : options,
    );
    return new Promise<boolean>((done) => {
      resolve.current = done;
    });
  }, []);
  return (
    <ConfirmationContext.Provider value={confirm}>
      {children}
      {pending && (
        <Dialog
          label={pending.title}
          descriptionId="confirmation-description"
          onClose={() => finish(false)}
        >
          <section
            className="w-full max-w-md rounded-ui border border-border bg-surface p-6 shadow-xl"
            aria-describedby="confirmation-description"
          >
            <div className="mb-4 flex size-10 items-center justify-center rounded-full bg-danger-surface text-danger">
              <AlertTriangle aria-hidden="true" className="size-5" />
            </div>
            <h2 className="text-lg font-semibold">{pending.title}</h2>
            <p
              id="confirmation-description"
              className="mt-2 text-sm leading-6 text-muted"
            >
              {pending.description}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button autoFocus onClick={() => finish(false)}>
                Cancel
              </Button>
              <Button
                variant={pending.danger === false ? "primary" : "danger"}
                onClick={() => finish(true)}
              >
                {pending.confirmLabel ?? "Confirm"}
              </Button>
            </div>
          </section>
        </Dialog>
      )}
    </ConfirmationContext.Provider>
  );
}

export function useConfirm() {
  const confirm = useContext(ConfirmationContext);
  if (!confirm) throw new Error("ConfirmationProvider is required.");
  return confirm;
}
