"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { beginPlatformMfa, confirmPlatformMfa } from "../api/platform.api";
export function PlatformMfaEnrollment() {
  const [setup, setSetup] = useState<Awaited<
    ReturnType<typeof beginPlatformMfa>
  > | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null),
    lock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    active.current = controller;
    return () => controller.abort();
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const controller = active.current;
    if (!controller || lock.current) return;
    const form = event.currentTarget,
      data = new FormData(form);
    lock.current = true;
    setBusy(true);
    setMessage(null);
    try {
      if (!setup) {
        const result = await beginPlatformMfa(
          String(data.get("email")),
          String(data.get("password")),
          controller.signal,
          String(data.get("recoveryCode") ?? "") || undefined,
        );
        if (!controller.signal.aborted) setSetup(result);
      } else {
        const result = await confirmPlatformMfa(
          String(data.get("email")),
          String(data.get("password")),
          String(data.get("code")),
          setup.enrollmentToken,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setCodes(result.recoveryCodes);
          setSetup(null);
          form.reset();
          setMessage(
            "MFA enabled. Save recovery codes privately, then sign in using the next authenticator code.",
          );
        }
      }
    } catch (error) {
      if (!controller.signal.aborted) setMessage(getErrorMessage(error));
    } finally {
      const password = form.elements.namedItem("password");
      if (password instanceof HTMLInputElement) password.value = "";
      lock.current = false;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  const inputClass =
    "mt-1 block w-full rounded-ui border border-border bg-background p-2";
  return (
    <details className="rounded-ui border border-border p-5">
      <summary className="cursor-pointer font-semibold">
        Set up mandatory administrator MFA
      </summary>
      <div className="mt-4 space-y-4">
        {message && <p role="status">{message}</p>}
        {codes.length ? (
          <>
            <p>
              Each recovery code works once with your password. Store them in a
              password manager.
            </p>
            <ul>
              {codes.map((code) => (
                <li key={code}>
                  <code>{code}</code>
                </li>
              ))}
            </ul>
            <Button onClick={() => setCodes([])}>
              I saved my recovery codes; hide them
            </Button>
          </>
        ) : (
          <form onSubmit={(event) => void submit(event)}>
            <fieldset disabled={busy} className="space-y-4">
              <label className="block">
                Administrator email
                <input
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  className={inputClass}
                />
              </label>
              <label className="block">
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  minLength={8}
                  maxLength={128}
                  className={inputClass}
                />
              </label>
              {!setup && (
                <label className="block">
                  Saved recovery code (only to replace a lost authenticator)
                  <input
                    name="recoveryCode"
                    autoComplete="off"
                    maxLength={32}
                    className={inputClass}
                  />
                </label>
              )}
              {setup && (
                <>
                  <p>
                    Add this secret manually in your authenticator:{" "}
                    <code className="break-all">{setup.secret}</code>
                  </p>
                  <p>
                    Account: Cohespace, six digits, SHA-1, 30-second period.
                  </p>
                  <label className="block">
                    Authenticator code
                    <input
                      name="code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      required
                      className={inputClass}
                    />
                  </label>
                </>
              )}
              <Button type="submit">
                {busy
                  ? "Saving…"
                  : setup
                    ? "Confirm MFA"
                    : "Create authenticator setup"}
              </Button>
              {setup && (
                <Button
                  onClick={() => {
                    setSetup(null);
                    setMessage(
                      "Setup discarded. Start again; recovery requires another saved recovery code.",
                    );
                  }}
                >
                  Discard setup
                </Button>
              )}
            </fieldset>
          </form>
        )}
      </div>
    </details>
  );
}
