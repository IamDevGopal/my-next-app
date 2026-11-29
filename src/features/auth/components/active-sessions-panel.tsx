"use client";

import { Laptop, LogOut, RefreshCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { listSessions } from "../api/auth.api";
import { revokeDeviceSession } from "../services/session-actions";
import { getAuthSessionVersion } from "../utils/auth-storage";
import { useSession } from "../providers/session-provider";
import type { SessionData } from "../types/auth.type";
import { getErrorMessage } from "@/lib/http/get-error-message";

type Status = "loading" | "ready" | "error";

export function ActiveSessionsPanel() {
  const router = useRouter();
  const { getRequestToken, sessionVersion } = useSession();
  const [sessions, setSessions] = useState<SessionData[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const requests = useRef(0);

  const load = useCallback(async () => {
    const request = ++requests.current;
    const version = sessionVersion;
    setStatus("loading");
    setErrorMessage(null);
    try {
      const response = await listSessions(getRequestToken());
      if (request !== requests.current || getAuthSessionVersion() !== version)
        return;
      setSessions(response.data.sessions);
      setStatus("ready");
    } catch (error) {
      if (request !== requests.current || getAuthSessionVersion() !== version)
        return;
      setErrorMessage(getErrorMessage(error));
      setStatus("error");
    }
  }, [getRequestToken, sessionVersion]);

  useEffect(() => {
    void load();
    return () => {
      requests.current += 1;
    };
  }, [load]);

  async function handleRevoke(session: SessionData) {
    const confirmMessage = session.isCurrent
      ? "Revoking this device signs you out immediately. Continue?"
      : `Revoke "${session.deviceName ?? "Unknown device"}"?`;
    if (!window.confirm(confirmMessage)) return;

    const version = getAuthSessionVersion();

    setRevokingId(session.id);
    try {
      const result = await revokeDeviceSession(session.id, session.isCurrent);
      if (result.sessionCleared) {
        router.replace("/login");
        return;
      }
      if (getAuthSessionVersion() !== version) return;
      await load();
    } catch (error) {
      if (getAuthSessionVersion() !== version) return;
      setErrorMessage(getErrorMessage(error));
    } finally {
      setRevokingId(null);
    }
  }

  if (status === "loading") {
    return (
      <div className="rounded-md border border-border bg-surface p-6 text-sm text-muted">
        Loading active sessions…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Active sessions
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Devices currently signed in to your account. Revoking a session ends
            access from that device immediately.
          </p>
        </div>
        <button
          className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-surface-muted"
          onClick={() => void load()}
          type="button"
        >
          <RefreshCcw aria-hidden="true" className="mr-2 inline size-4" />Refresh
        </button>
      </header>

      {errorMessage ? (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {errorMessage}
        </p>
      ) : null}

      {sessions.length === 0 ? (
        <p className="rounded-md border border-border bg-surface px-4 py-6 text-center text-sm text-muted">
          No active sessions found.
        </p>
      ) : (
        <ul className="space-y-2">
          {sessions.map((session) => (
            <li
              key={session.id}
              className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <Laptop aria-hidden="true" className="size-6 shrink-0 text-primary" /><div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {session.deviceName ?? "Unknown device"}
                  </span>
                  {session.isCurrent ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-primary">
                      This device
                    </span>
                  ) : null}
                </div>
                <p className="truncate text-xs text-muted">
                  {session.ipAddress ?? "Unknown IP"} ·{" "}
                  {formatDate(session.createdAt)}
                </p>
                {session.userAgent ? (
                  <p className="truncate text-xs text-slate-400">
                    {session.userAgent}
                  </p>
                ) : null}
              </div>
              <button
                className="shrink-0 rounded-md border border-rose-200 px-3 py-1.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={revokingId === session.id}
                onClick={() => void handleRevoke(session)}
                type="button"
              >
                <LogOut aria-hidden="true" className="mr-2 inline size-3.5" />{revokingId === session.id
                  ? "Revoking…"
                  : session.isCurrent
                    ? "Sign out this device"
                    : "Revoke"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}
