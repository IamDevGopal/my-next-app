"use client";
import { useConfirm } from "@/components/ui/confirmation-provider";
import {
  hasTableFilters,
  defaultTableQuery,
  TableToolbar,
  TablePagination,
} from "@/components/ui/table-controls";
import { EmptyState } from "@/components/ui/empty-state";

import { useCursorList } from "@/lib/hooks/use-cursor-list";

import { Laptop, LogOut } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { listSessions } from "../api/auth.api";
import { revokeDeviceSession } from "../services/session-actions";
import { getAuthSessionVersion } from "../utils/auth-storage";
import { useSession } from "../providers/session-provider";
import type { SessionData } from "../types/auth.type";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";

export function ActiveSessionsPanel() {
  const confirm = useConfirm();
  const router = useRouter();
  const { getRequestToken, sessionVersion } = useSession();
  const [query, setQuery] = useState(defaultTableQuery);
  const [revokeError, setErrorMessage] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const list = useCursorList(
    JSON.stringify([sessionVersion, query]),
    async (cursor, signal) => {
      const response = await listSessions(
        getRequestToken(),
        {
          cursor,
          search: query.q,
          limit: query.limit,
          sortBy: query.sortBy,
          sortOrder: query.sortOrder,
        },
        signal,
      );
      return {
        items: response.data.sessions,
        nextCursor: response.data.pageInfo.nextCursor,
      };
    },
    (session) => session.id,
  );
  const sessions = list.items;
  const errorMessage = list.error ?? revokeError;
  const load = list.reload;

  async function handleRevoke(session: SessionData) {
    const confirmMessage = session.isCurrent
      ? "Revoking this device signs you out immediately. Continue?"
      : `Revoke "${session.deviceName ?? "Unknown device"}"?`;
    if (!(await confirm(confirmMessage))) return;

    const version = getAuthSessionVersion();

    if (revokingId) return;
    setErrorMessage(null);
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

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Active sessions
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Devices currently signed in to your account. Revoking a session ends
            access from that device immediately.
          </p>
        </div>
      </header>

      <TableToolbar
        onRefresh={() => void load()}
        refreshing={list.loading}
        label="Active sessions"
        value={query}
        onChange={setQuery}
        sorts={[
          { value: "createdAt", label: "Signed in" },
          { value: "deviceName", label: "Device" },
          { value: "expiresAt", label: "Expires" },
        ]}
      />
      {list.loading && (
        <p role="status" className="text-sm text-muted">
          Loading sessions…
        </p>
      )}
      {errorMessage ? (
        <p className="rounded-ui border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {errorMessage}
        </p>
      ) : null}

      {!list.loading && !errorMessage && sessions.length === 0 ? (
        <EmptyState
          filtered={hasTableFilters(query)}
          title="No active sessions"
          description="Your signed-in devices appear here."
        />
      ) : sessions.length > 0 ? (
        <DataTable
          label="Active device sessions"
          sort={{
            key: query.sortBy,
            direction: query.sortOrder,
            columns: { Device: "deviceName", "Signed in": "createdAt" },
            onChange: (sortBy, sortOrder) =>
              setQuery((value) => ({ ...value, sortBy, sortOrder })),
          }}
          columns={["Device", "IP address", "Signed in", "Action"]}
        >
          {sessions.map((session) => (
            <DataTableRow key={session.id}>
              <DataTableCell label="Device" primary>
                <div className="flex min-w-0 items-start gap-3">
                  <Laptop
                    aria-hidden="true"
                    className="size-5 shrink-0 text-primary"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {session.deviceName ?? "Unknown device"}
                      </span>
                      {session.isCurrent ? (
                        <span className="rounded-ui bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-primary">
                          This device
                        </span>
                      ) : null}
                    </div>
                    {session.userAgent ? (
                      <p className="truncate text-xs text-slate-400">
                        {session.userAgent}
                      </p>
                    ) : null}
                  </div>
                </div>
              </DataTableCell>
              <DataTableCell label="IP address">
                <span className="text-xs tabular-nums text-muted">
                  {session.ipAddress ?? "Unknown IP"}
                </span>
              </DataTableCell>
              <DataTableCell label="Signed in">
                <time
                  dateTime={session.createdAt}
                  className="text-xs text-muted"
                >
                  {formatDate(session.createdAt)}
                </time>
              </DataTableCell>
              <DataTableCell label="Action" wide>
                <button
                  className="min-h-10 rounded-ui border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={revokingId !== null}
                  onClick={() => void handleRevoke(session)}
                  type="button"
                >
                  <LogOut aria-hidden="true" className="mr-2 inline size-3.5" />
                  {revokingId === session.id
                    ? "Revoking…"
                    : session.isCurrent
                      ? "Sign out this device"
                      : "Revoke"}
                </button>
              </DataTableCell>
            </DataTableRow>
          ))}
        </DataTable>
      ) : null}
      <TablePagination
        count={sessions.length}
        hasMore={Boolean(list.nextCursor)}
        loading={list.loading}
        onRetry={() => void list.reload()}
        onLoadMore={() => void list.more()}
        error={list.error}
      />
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
