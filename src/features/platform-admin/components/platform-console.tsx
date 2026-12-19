"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { PlatformMfaEnrollment } from "./platform-mfa-enrollment";
import { PlatformOperations } from "./platform-operations";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  platformLogin,
  platformCompanies,
  platformCompanyStatus,
  platformLogout,
  platformCapabilities,
} from "../api/platform.api";
export function PlatformConsole() {
  const [permissions, setPermissions] = useState<string[]>([]);
  const [session, setSession] = useState<Awaited<
    ReturnType<typeof platformLogin>
  > | null>(null);
  const [page, setPage] = useState<
    Awaited<ReturnType<typeof platformCompanies>>
  >({ companies: [], nextCursor: null });
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  const lock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    active.current = controller;
    return () => active.current?.abort();
  }, []);
  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(
      () => {
        active.current?.abort();
        active.current = new AbortController();
        lock.current = false;
        setBusy(false);
        setPermissions([]);
        setSession(null);
        setPage({ companies: [], nextCursor: null });
        setMessage(
          "Administrator session expired. Sign in again and check the current company state before retrying an action.",
        );
      },
      Math.max(0, Date.parse(session.expiresAt) - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [session]);
  async function load(token: string, signal: AbortSignal, after?: string) {
    const result = await platformCompanies(token, signal, after);
    if (!signal.aborted)
      setPage((old) =>
        after
          ? {
              ...result,
              companies: [
                ...old.companies,
                ...result.companies.filter(
                  (row) => !old.companies.some((item) => item.id === row.id),
                ),
              ],
            }
          : result,
      );
  }
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !active.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const controller = active.current;
    lock.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const result = await platformLogin(
        String(data.get("email")),
        String(data.get("password")),
        String(data.get("code")),
        controller.signal,
      );
      if (!controller.signal.aborted) {
        setPermissions([]);
        setSession(result);
        form.reset();
        const capabilities = await platformCapabilities(
          result.accessToken,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setPermissions(capabilities.permissions);
        if (capabilities.permissions.includes("companies.read"))
          await load(result.accessToken, controller.signal);
      }
    } catch (error) {
      if (!controller.signal.aborted) setMessage(getErrorMessage(error));
    } finally {
      if (active.current === controller && !controller.signal.aborted) {
        lock.current = false;
        setBusy(false);
      }
    }
  }
  async function changeStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !session || !active.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const controller = active.current;
    lock.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const result = await platformCompanyStatus(
        session.accessToken,
        controller.signal,
        String(data.get("companyId")),
        String(data.get("status")),
        String(data.get("currentPassword")),
      );
      if (!controller.signal.aborted) setMessage(result);
    } catch (error) {
      if (!controller.signal.aborted)
        setMessage(
          `${getErrorMessage(error)} Check the current company state before retrying.`,
        );
    } finally {
      form.reset();
      try {
        if (
          !controller.signal.aborted &&
          permissions.includes("companies.read")
        )
          await load(session.accessToken, controller.signal);
      } catch (error) {
        if (!controller.signal.aborted) setMessage(getErrorMessage(error));
      }
      if (active.current === controller && !controller.signal.aborted) {
        lock.current = false;
        setBusy(false);
      }
    }
  }
  async function logout() {
    if (lock.current || !session || !active.current) return;
    lock.current = true;
    setBusy(true);
    const controller = active.current;
    try {
      await platformLogout(session.accessToken, controller.signal);
      if (!controller.signal.aborted) {
        controller.abort();
        active.current = new AbortController();
        lock.current = false;
        setBusy(false);
        setPermissions([]);
        setSession(null);
        setPage({ companies: [], nextCursor: null });
        setMessage("Signed out.");
      }
    } catch (error) {
      if (!controller.signal.aborted) setMessage(getErrorMessage(error));
    } finally {
      if (active.current === controller && !controller.signal.aborted) {
        lock.current = false;
        setBusy(false);
      }
    }
  }
  const inputClass =
    "mt-1 block w-full rounded-ui border border-border bg-background p-2";
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-5 py-10">
      <h1 className="text-3xl font-semibold">
        Cohespace platform administration
      </h1>
      {!session && <PlatformMfaEnrollment />}
      {message && <p role="status">{message}</p>}
      {!session ? (
        <form
          className="max-w-md space-y-4"
          onSubmit={(event) => void login(event)}
        >
          <fieldset disabled={busy} className="space-y-4">
            <label className="block">
              Administrator email
              <input
                className={inputClass}
                name="email"
                type="email"
                autoComplete="username"
                required
              />
            </label>
            <label className="block">
              Password
              <input
                className={inputClass}
                name="password"
                type="password"
                autoComplete="current-password"
                required
                minLength={8}
                maxLength={128}
              />
            </label>
            <label className="block">
              Authenticator or recovery code
              <input
                className={inputClass}
                name="code"
                autoComplete="one-time-code"
                required
                maxLength={32}
              />
            </label>
            <Button type="submit">
              {busy ? "Signing in…" : "Sign in as administrator"}
            </Button>
          </fieldset>
        </form>
      ) : (
        <>
          <p>
            {session.administrator.name} · {session.administrator.email}
          </p>
          <Button disabled={busy} onClick={() => void logout()}>
            Sign out
          </Button>
          <ul className="grid gap-3 sm:grid-cols-2">
            {page.companies.map((company) => (
              <li
                key={company.id}
                className="rounded-ui border border-border p-4"
              >
                <strong>{company.name}</strong>
                <p>{company.status.toLowerCase()}</p>
              </li>
            ))}
          </ul>
          <PlatformOperations
            key={session.accessToken}
            token={session.accessToken}
            monitoring={permissions.includes("observability.read")}
            audit={permissions.includes("audit.read")}
          />
          {page.nextCursor && (
            <Button
              disabled={busy}
              onClick={() => {
                const controller = active.current;
                if (controller)
                  void load(
                    session.accessToken,
                    controller.signal,
                    page.nextCursor ?? undefined,
                  ).catch((error: unknown) => {
                    if (!controller.signal.aborted)
                      setMessage(getErrorMessage(error));
                  });
              }}
            >
              Load more companies
            </Button>
          )}
          {permissions.includes("companies.manage") && (
            <form
              onSubmit={(event) => void changeStatus(event)}
              className="space-y-4 rounded-ui border border-border p-5"
            >
              <h2 className="text-xl font-semibold">Company status</h2>
              <fieldset disabled={busy} className="space-y-4">
                <label className="block">
                  Company
                  {permissions.includes("companies.read") ? (
                    <select className={inputClass} name="companyId" required>
                      <option value="">Choose company</option>
                      {page.companies.map((company) => (
                        <option key={company.id} value={company.id}>
                          {company.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className={inputClass}
                      name="companyId"
                      placeholder="Company UUID"
                      required
                      pattern="[a-fA-F0-9-]{36}"
                    />
                  )}
                </label>
                <label className="block">
                  Status
                  <select className={inputClass} name="status">
                    <option value="SUSPENDED">Suspend</option>
                    <option value="ACTIVE">Reactivate</option>
                  </select>
                </label>
                <label className="block">
                  Your current password
                  <input
                    className={inputClass}
                    name="currentPassword"
                    type="password"
                    autoComplete="current-password"
                    required
                    minLength={8}
                    maxLength={128}
                  />
                </label>
                <p>
                  Suspension blocks managed accounts and workspace access.
                  Company work is preserved.
                </p>
                <Button type="submit">Confirm status change</Button>
              </fieldset>
            </form>
          )}
        </>
      )}
    </main>
  );
}
