"use client";
import { useConfirm } from "@/components/ui/confirmation-provider";
import { IconButton } from "@/components/ui/icon-button";
import {
  hasTableFilters,
  defaultTableQuery,
  TableToolbar,
  TablePagination,
} from "@/components/ui/table-controls";
import { EmptyState } from "@/components/ui/empty-state";

import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";
import { useCursorList } from "@/lib/hooks/use-cursor-list";
import {
  listReceivedTeamInvites,
  acceptTeamInvite,
  rejectTeamInvite,
} from "../api/teams.api";

import { Check, Loader2, X } from "lucide-react";
import { useState } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";

import { TeamInvitesTable } from "./team-invites-table";
import { isInviteExpired } from "../helpers/team-display.helper";

export interface ReceivedInvitesPanelProps {
  accessToken: string;
  currentTime: number;
  onChanged: () => void | Promise<void>;
}

export function ReceivedInvitesPanel({
  accessToken,
  currentTime,
  onChanged,
}: ReceivedInvitesPanelProps) {
  const confirm = useConfirm();
  const workspace = useWorkspace();
  const [tableQuery, setTableQuery] = useState({
    ...defaultTableQuery,
    filters: { status: "PENDING" },
  } as import("@/components/ui/table-controls").TableQuery);
  const list = useCursorList(
    JSON.stringify([accessToken, workspace.id, tableQuery]),
    async (cursor, signal) => {
      const response = await listReceivedTeamInvites(
        accessToken,
        {
          cursor,
          limit: tableQuery.limit,
          q: tableQuery.q || undefined,
          sortOrder: tableQuery.sortOrder,
          status: (tableQuery.filters.status || undefined) as
            | import("../types/team.type").InviteStatus
            | undefined,
        },
        signal,
      );
      return {
        items: response.data.invites,
        nextCursor: response.data.pageInfo.nextCursor,
      };
    },
    (item) => item.id,
  );
  const invites = list.items;

  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function respond(inviteId: string, action: "accept" | "reject") {
    if (
      action === "reject" &&
      !(await confirm("Reject this pending invitation or membership request?"))
    )
      return;
    if (busyInviteId) return;
    const invite = invites.find((item) => item.id === inviteId);
    if (!invite || invite.status !== "PENDING" || isInviteExpired(invite)) {
      return;
    }

    setBusyInviteId(inviteId);
    setMessage(null);

    try {
      if (action === "accept") {
        await acceptTeamInvite(accessToken, inviteId);
      } else {
        await rejectTeamInvite(accessToken, inviteId);
      }

      await onChanged();
      await list.reload();
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setBusyInviteId(null);
    }
  }

  return (
    <section className="min-w-0 space-y-3 rounded-ui border border-border p-3 sm:p-4">
      {list.error && (
        <p role="alert" className="text-sm text-danger">
          {list.error}
        </p>
      )}
      {list.loading && !list.items.length && (
        <p role="status" className="text-sm text-muted">
          Loading records…
        </p>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Team invites
          </h3>
          <p className="mt-1 text-sm text-muted">
            Pending invites can be accepted or rejected. Expired invites are
            shown for reference only.
          </p>
        </div>
        {message ? (
          <p className="text-sm font-medium text-rose-600">{message}</p>
        ) : null}
      </div>
      <TableToolbar
        onRefresh={() => void list.reload()}
        refreshing={list.loading}
        label="Invitations"
        value={tableQuery}
        onChange={setTableQuery}
        sorts={[{ value: "createdAt", label: "Created" }]}
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { value: "PENDING", label: "Pending" },
              { value: "EXPIRED", label: "Expired" },
              { value: "ACCEPTED", label: "Accepted" },
              { value: "REJECTED", label: "Rejected" },
              { value: "REVOKED", label: "Revoked" },
            ],
          },
        ]}
      />
      {!list.loading && !list.error && list.items.length === 0 && (
        <EmptyState
          filtered={hasTableFilters(tableQuery)}
          title="No team invitations yet"
          description="Invitations to join teams will appear here."
        />
      )}
      {invites.length > 0 && (
        <div className="mt-4">
          <TeamInvitesTable
            label="Received team invitations"
            currentTime={currentTime}
            sort={{
              key: tableQuery.sortBy,
              direction: tableQuery.sortOrder,
              columns: { Timeline: "createdAt" },
              onChange: (sortBy, sortOrder) =>
                setTableQuery((value) => ({ ...value, sortBy, sortOrder })),
            }}
            invites={invites}
            received
            renderActions={(invite) =>
              invite.status !== "PENDING" ? (
                <span className="text-xs capitalize text-muted">
                  {invite.status.toLowerCase()}
                </span>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <IconButton
                    label={`Accept invitation to ${invite.team.name}`}
                    type="button"
                    disabled={
                      busyInviteId !== null ||
                      isInviteExpired(invite, currentTime)
                    }
                    onClick={() => void respond(invite.id, "accept")}
                  >
                    {busyInviteId === invite.id ? (
                      <Loader2
                        aria-hidden="true"
                        className="size-4 animate-spin"
                      />
                    ) : (
                      <Check aria-hidden="true" className="size-4" />
                    )}
                  </IconButton>
                  <IconButton
                    label={`Reject invitation to ${invite.team.name}`}
                    type="button"
                    disabled={
                      busyInviteId !== null ||
                      isInviteExpired(invite, currentTime)
                    }
                    onClick={() => void respond(invite.id, "reject")}
                  >
                    <X aria-hidden="true" className="size-4" />
                  </IconButton>
                </div>
              )
            }
          />
        </div>
      )}

      <TablePagination
        count={list.items.length}
        hasMore={Boolean(list.nextCursor)}
        loading={list.loading}
        onRetry={() => void list.reload()}
        onLoadMore={() => void list.more()}
        error={list.error}
      />
    </section>
  );
}
