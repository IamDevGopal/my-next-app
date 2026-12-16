"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { activateManagedAccount } from "../api/managed-activation.api";
export function ManagedActivationForm() {
  const token = useRef("");
  const active = useRef<AbortController | null>(null);
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const proof = new URLSearchParams(window.location.hash.slice(1)).get(
      "token",
    );
    if (proof) token.current = proof;
    window.history.replaceState(null, "", window.location.pathname);
    const controller = new AbortController();
    active.current = controller;
    return () => controller.abort();
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !active.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = String(data.get("password"));
    const controller = active.current;
    if (!token.current) {
      setMessage(
        "Open the activation link from your email. Ask your company administrator for a fresh link if it has expired.",
      );
      return;
    }
    if (password !== data.get("confirmPassword")) {
      setMessage("Passwords must match.");
      return;
    }
    lock.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const result = await activateManagedAccount(
        token.current,
        password,
        controller.signal,
      );
      if (!controller.signal.aborted) {
        setDone(true);
        setMessage(result);
        token.current = "";
        form.reset();
      }
    } catch (error) {
      if (!controller.signal.aborted) setMessage(getErrorMessage(error));
    } finally {
      lock.current = false;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return (
    <section className="mx-auto max-w-lg space-y-5 rounded-ui border border-border bg-surface p-6">
      <h1 className="text-2xl font-semibold">Activate your company account</h1>
      <p>
        Your company manages this account. Choose your own password to activate
        access.
      </p>
      {!done && (
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <fieldset disabled={busy} className="space-y-4">
            <label className="block">
              New password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                className="mt-1 block w-full rounded-ui border border-border bg-background p-2"
              />
            </label>
            <label className="block">
              Confirm password
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                className="mt-1 block w-full rounded-ui border border-border bg-background p-2"
              />
            </label>
            <Button type="submit">
              {busy ? "Activating…" : "Activate account"}
            </Button>
          </fieldset>
        </form>
      )}
      {message && <p role="status">{message}</p>}
      <Link href="/login" className="font-semibold text-primary">
        Sign in
      </Link>
    </section>
  );
}
