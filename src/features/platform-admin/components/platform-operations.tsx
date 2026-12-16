"use client";

import { RefreshCcw } from "lucide-react";

import { IconButton } from "@/components/ui/icon-button";
import { useEffect, useState } from "react";
import { RecentAudit, StatusCounts } from "@/components/operations-summary";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { platformAudit, platformOperations } from "../api/platform.api";

export function PlatformOperations({
  token,
  monitoring,
  audit,
}: {
  token: string;
  monitoring: boolean;
  audit: boolean;
}) {
  const [snapshot, setSnapshot] = useState<Awaited<
    ReturnType<typeof platformOperations>
  > | null>(null);
  const [entries, setEntries] = useState<Awaited<
    ReturnType<typeof platformAudit>
  > | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setError(null);
    setSnapshot(null);
    setEntries(null);
    void Promise.all([
      monitoring
        ? platformOperations(token, controller.signal)
        : Promise.resolve(null),
      audit ? platformAudit(token, controller.signal) : Promise.resolve(null),
    ])
      .then(([operations, log]) => {
        if (!controller.signal.aborted) {
          setSnapshot(operations);
          setEntries(log);
        }
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) setError(getErrorMessage(failure));
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [token, monitoring, audit, attempt]);
  if (!monitoring && !audit) return null;
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Operations</h2>
      <IconButton
        label="Refresh operations"
        disabled={busy}
        onClick={() => setAttempt((value) => value + 1)}
      >
        <RefreshCcw aria-hidden="true" className="size-4" />
      </IconButton>
      {busy && <p role="status">Loading operations…</p>}
      {error && <p role="alert">{error}</p>}
      {snapshot && (
        <>
          <p>Snapshot: {new Date(snapshot.sampledAt).toLocaleString()}</p>
          <p>
            Database: {snapshot.health.checks.database.status} · Redis:{" "}
            {snapshot.health.checks.redis.status}
          </p>
          <p>
            HTTP requests on this API process: {snapshot.http.requests} · Errors
            (4xx/5xx): {snapshot.http.errors} · Mean duration:{" "}
            {snapshot.http.requests
              ? Math.round(
                  (snapshot.http.durationSeconds / snapshot.http.requests) *
                    1000,
                )
              : 0}{" "}
            ms
          </p>
          <p>
            Tracing configured: {snapshot.tracingConfigured ? "yes" : "no"}.
            Exporter delivery is checked in the operator observability tools.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <StatusCounts title="Companies" rows={snapshot.companies} />
            <StatusCounts
              title="Accounts (excluding deleted)"
              rows={snapshot.accounts}
            />
            <StatusCounts title="Workspaces" rows={snapshot.workspaces} />
            <StatusCounts
              title="Notification deliveries"
              rows={snapshot.notifications.deliveries}
            />
          </div>
          <p>
            Notification work: {snapshot.notifications.pendingIntents} pending ·{" "}
            {snapshot.notifications.failedIntents} failed.
          </p>
        </>
      )}
      {entries && <RecentAudit entries={entries.entries} />}
    </section>
  );
}
