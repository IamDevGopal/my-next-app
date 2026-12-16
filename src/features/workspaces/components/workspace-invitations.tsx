"use client";
import { IconButton } from "@/components/ui/icon-button";
import {
  hasTableFilters,
  TableToolbar,
  TablePagination,
  defaultTableQuery,
} from "@/components/ui/table-controls";
import { EmptyState } from "@/components/ui/empty-state";
import { useEffect, useRef, useState } from "react";

import { useCursorList } from "@/lib/hooks/use-cursor-list";
import { Check } from "lucide-react";
import { useSession } from "@/features/auth/providers/session-provider";
import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { ApiError } from "@/lib/http/api-error";
import {
  workspaceInvitations,
  acceptWorkspaceInvitation,
} from "../api/workspace-collaboration.api";

export function WorkspaceInvitations({
  onAccepted,
}: {
  onAccepted: () => void;
}) {
  const { sessionVersion } = useSession();
  return <InvitationInbox key={sessionVersion} onAccepted={onAccepted} />;
}

function InvitationInbox({ onAccepted }: { onAccepted: () => void }) {
  const { getRequestToken, sessionVersion } = useSession();
  const [query, setQuery] = useState(defaultTableQuery);
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  const lock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    active.current = controller;
    return () => controller.abort();
  }, []);
  const list = useCursorList(
    JSON.stringify([sessionVersion, query, attempt]),
    async (cursor, signal) => {
      const page = await workspaceInvitations(
        getRequestToken(),
        signal,
        cursor,
        query,
      );
      return { items: page.invitations, nextCursor: page.nextCursor };
    },
    (item) => item.id,
  );
  async function accept(id: string) {
    const controller = active.current;
    if (!controller || controller.signal.aborted || lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage(null);
    try {
      await acceptWorkspaceInvitation(getRequestToken(), controller.signal, id);
      if (!controller.signal.aborted) {
        setAttempt((value) => value + 1);
        onAccepted();
      }
    } catch (failure) {
      if (!controller.signal.aborted) {
        setMessage(getErrorMessage(failure));
        /* A repeated accept may follow an acceptance in another tab or a lost
         * response. Refresh both invitations and memberships without claiming success. */
        if (
          failure instanceof ApiError &&
          [404, 409].includes(failure.statusCode)
        ) {
          setAttempt((value) => value + 1);
          onAccepted();
        }
      }
    } finally {
      lock.current = false;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return (
    <section
      id="workspace-invitations"
      aria-label="Invitations sent to your account"
      tabIndex={-1}
      className="mb-5 scroll-mt-28 space-y-4 rounded-ui border border-border bg-surface p-4 sm:p-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Workspace invitations</h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Review invitations addressed to your account. Each workspace keeps
            its work separate.
          </p>
        </div>
      </header>
      <TableToolbar
        refreshing={list.loading || busy}
        onRefresh={() => setAttempt((value) => value + 1)}
        label="Workspace invitations"
        value={query}
        onChange={setQuery}
        sorts={[
          { value: "createdAt", label: "Invited" },
          { value: "expiresAt", label: "Expires" },
        ]}
        filters={[
          {
            key: "role",
            label: "Role",
            options: [
              { value: "WORKSPACE_MEMBER", label: "Member" },
              { value: "WORKSPACE_VIEWER", label: "Viewer" },
            ],
          },
        ]}
      />
      {list.loading && (
        <p role="status" className="text-sm text-muted">
          Loading invitations…
        </p>
      )}
      {(list.error || message) && (
        <p role="alert" className="text-sm text-danger">
          {list.error ?? message}
        </p>
      )}
      {!!list.items.length && (
        <DataTable
          label="Your workspace invitations"
          columns={[
            "Workspace",
            "Offered workspace role",
            "Expires",
            "Actions",
          ]}
          className="workspace-records"
        >
          {list.items.map((invitation) => (
            <DataTableRow key={invitation.id}>
              <DataTableCell label="Workspace" primary>
                <span className="font-semibold">
                  {invitation.workspace.name}
                </span>
              </DataTableCell>
              <DataTableCell label="Offered workspace role">
                {invitation.role === "WORKSPACE_MEMBER" ? "Member" : "Viewer"}
              </DataTableCell>
              <DataTableCell label="Expires">
                <time dateTime={invitation.expiresAt}>
                  {new Date(invitation.expiresAt).toLocaleString("en-IN")}
                </time>
              </DataTableCell>
              <DataTableCell label="Actions">
                <IconButton
                  label={"Accept invitation to " + invitation.workspace.name}
                  disabled={busy}
                  onClick={() => void accept(invitation.id)}
                >
                  <Check aria-hidden="true" className="size-4" />
                </IconButton>
              </DataTableCell>
            </DataTableRow>
          ))}
        </DataTable>
      )}
      {!list.loading && !list.error && !list.items.length && (
        <EmptyState
          filtered={hasTableFilters(query)}
          title="No pending workspace invitations"
          description="Invitations addressed to your account will appear here."
        />
      )}
      <TablePagination
        count={list.items.length}
        hasMore={!!list.nextCursor}
        loading={list.loading || busy}
        error={list.error}
        onRetry={() => void list.reload()}
        onLoadMore={() => void list.more()}
      />
    </section>
  );
}
