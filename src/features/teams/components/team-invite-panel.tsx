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
  listTeamInvites,
  createTeamInvite,
  revokeTeamInvite,
} from "../api/teams.api";

import { SearchButton } from "@/components/ui/search-button";

import { Loader2, UserPlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { searchUsers } from "@/features/users/api/users.api";
import { UserAvatar } from "@/features/users/components/user-avatar";
import type { PublicUserData } from "@/features/users/types/user.type";
import { getErrorMessage } from "@/lib/http/get-error-message";

import { TeamInvitesTable } from "./team-invites-table";
import { RoleBadge } from "./role-badge";
import { isInviteExpired } from "../helpers/team-display.helper";

export interface TeamInvitePanelProps {
  accessToken: string;
  canInvite: boolean;
  canRevoke: boolean;
  currentTime: number;
  teamId: string;
}

export function TeamInvitePanel({
  accessToken,
  canInvite,
  canRevoke,
  currentTime,
  teamId,
}: TeamInvitePanelProps) {
  const confirm = useConfirm();
  const workspace = useWorkspace();
  const [tableQuery, setTableQuery] = useState({
    ...defaultTableQuery,
    filters: { status: "PENDING" },
  } as import("@/components/ui/table-controls").TableQuery);
  const list = useCursorList(
    JSON.stringify([accessToken, workspace.id, teamId, tableQuery]),
    async (cursor, signal) => {
      const response = await listTeamInvites(
        accessToken,
        teamId,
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

  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<PublicUserData[]>([]);
  const [selectedUser, setSelectedUser] = useState<PublicUserData | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [revokingInviteId, setRevokingInviteId] = useState<string | null>(null);
  const searchControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      searchControllerRef.current?.abort();
    };
  }, []);

  async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    searchControllerRef.current?.abort();
    searchControllerRef.current = null;
    setIsBusy(false);

    if (query.trim().length < 3) {
      setMessage("Type at least 3 characters.");
      return;
    }

    if (query.trim().length > 80) {
      setMessage("Search by name or username using 80 characters or fewer.");
      return;
    }

    setIsBusy(true);
    setMessage(null);
    const controller = new AbortController();
    searchControllerRef.current = controller;

    try {
      const response = await searchUsers({
        accessToken,
        query,
        limit: 5,
        signal: controller.signal,
      });
      if (controller.signal.aborted) {
        return;
      }
      setUsers(response.data.users);
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }
      setMessage(getErrorMessage(error));
    } finally {
      if (searchControllerRef.current === controller) {
        searchControllerRef.current = null;
        setIsBusy(false);
      }
    }
  }

  async function handleInvite() {
    if (!selectedUser) {
      setMessage("Select a user first.");
      return;
    }

    setIsBusy(true);
    setMessage(null);

    try {
      await createTeamInvite(accessToken, teamId, {
        inviteeUserId: selectedUser.id,
        role: "VIEWER",
      });
      await list.reload();
      setSelectedUser(null);
      setUsers([]);
      setQuery("");
      setMessage("Invite sent.");
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  async function handleRevoke(inviteId: string) {
    if (!canRevoke || revokingInviteId !== null) return;

    const invite = invites.find((item) => item.id === inviteId);
    if (!invite || invite.status !== "PENDING" || isInviteExpired(invite)) {
      return;
    }

    const confirmed = await confirm(
      "Revoke this invite? The invited user will no longer be able to accept it.",
    );

    if (!confirmed) {
      return;
    }

    setRevokingInviteId(inviteId);

    try {
      await revokeTeamInvite(accessToken, teamId, inviteId);
      await list.reload();
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setRevokingInviteId(null);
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

      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-foreground">Invites</h3>
        <UserPlus className="size-5 text-slate-400" />
      </div>

      {canInvite ? (
        <div className="mt-4 rounded-ui bg-surface-muted p-3">
          <form className="flex gap-2" onSubmit={handleSearch}>
            <input
              className="workspace-field search-field min-w-0 flex-1"
              maxLength={80}
              onChange={(event) => {
                searchControllerRef.current?.abort();
                setQuery(event.target.value);
              }}
              aria-label="Search people to invite"
              placeholder="Search by name or username"
              value={query}
            />
            <SearchButton label="Search people to invite" loading={isBusy} />
          </form>
          <div className="mt-3 space-y-2">
            {users.map((user) => (
              <button
                className={`flex w-full min-w-0 items-center gap-2 rounded-ui border p-2 text-left ${
                  selectedUser?.id === user.id
                    ? "border-emerald-300 bg-primary-soft"
                    : "border-border bg-surface"
                }`}
                key={user.id}
                onClick={() => setSelectedUser(user)}
                type="button"
              >
                <UserAvatar
                  avatarUrl={user.avatarUrl}
                  name={user.name}
                  size="sm"
                />
                <span className="min-w-0 truncate text-sm font-semibold text-slate-900">
                  {user.name}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-col gap-2 min-[360px]:flex-row">
            <div className="relative min-w-0 flex-1">
              <RoleBadge role="VIEWER" size="md" />
            </div>
            <button
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-ui bg-primary px-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-70"
              disabled={isBusy}
              onClick={() => void handleInvite()}
              type="button"
            >
              <UserPlus className="size-4" />
              Invite
            </button>
          </div>
          {message ? (
            <p className="mt-2 text-xs font-medium text-muted">{message}</p>
          ) : null}
        </div>
      ) : null}

      {canInvite && !canRevoke ? (
        <p className="mt-3 text-xs text-muted">
          Only the team owner can revoke pending invites.
        </p>
      ) : null}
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
      <div className="mt-4">
        <TeamInvitesTable
          label="Team invitations"
          currentTime={currentTime}
          sort={{
            key: tableQuery.sortBy,
            direction: tableQuery.sortOrder,
            columns: { Timeline: "createdAt" },
            onChange: (sortBy, sortOrder) =>
              setTableQuery((value) => ({ ...value, sortBy, sortOrder })),
          }}
          invites={invites}
          renderActions={
            canRevoke
              ? (invite) =>
                  invite.status !== "PENDING" ? (
                    <span className="text-xs text-muted">
                      No actions available
                    </span>
                  ) : (
                    <IconButton
                      type="button"
                      disabled={
                        revokingInviteId !== null ||
                        isInviteExpired(invite, currentTime)
                      }
                      onClick={() => void handleRevoke(invite.id)}
                      label={`Revoke invite for ${invite.inviteeUser?.name ?? "invited user"}`}
                    >
                      {revokingInviteId === invite.id ? (
                        <Loader2
                          aria-hidden="true"
                          className="size-4 animate-spin"
                        />
                      ) : (
                        <X aria-hidden="true" className="size-4" />
                      )}
                    </IconButton>
                  )
              : undefined
          }
        />
        {!list.loading && !list.error && invites.length === 0 ? (
          <EmptyState
            filtered={hasTableFilters(tableQuery)}
            title="No invitations yet"
            description="Invitations sent to join this team will appear here."
          />
        ) : null}
      </div>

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
