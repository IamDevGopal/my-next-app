"use client";

import { Loader2, Search, UserPlus, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { searchUsers } from "@/features/users/api/users.api";
import { UserAvatar } from "@/features/users/components/user-avatar";
import type { PublicUserData } from "@/features/users/types/user.type";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { createTeamInvite, revokeTeamInvite } from "../api/teams.api";
import type { TeamInviteData } from "../types/team.type";
import { RoleBadge } from "./role-badge";
import {
  isInviteExpired,
  formatEnum,
  formatInviteDate,
} from "../helpers/team-display.helper";

export interface TeamInvitePanelProps {
  accessToken: string;
  canInvite: boolean;
  canRevoke: boolean;
  currentTime: number;
  invites: TeamInviteData[];
  onInviteCreated: (invite: TeamInviteData) => void;
  onInviteRevoked: (inviteId: string) => void;
  teamId: string;
}

export function TeamInvitePanel({
  accessToken,
  canInvite,
  canRevoke,
  currentTime,
  invites,
  onInviteCreated,
  onInviteRevoked,
  teamId,
}: TeamInvitePanelProps) {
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
      const response = await createTeamInvite(accessToken, teamId, {
        inviteeUserId: selectedUser.id,
        role: "VIEWER",
      });
      onInviteCreated(response.data.invite);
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

    const confirmed = window.confirm(
      "Revoke this invite? The invited user will no longer be able to accept it.",
    );

    if (!confirmed) {
      return;
    }

    setRevokingInviteId(inviteId);

    try {
      await revokeTeamInvite(accessToken, teamId, inviteId);
      onInviteRevoked(inviteId);
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setRevokingInviteId(null);
    }
  }

  const expiredInvites = useMemo(
    () => invites.filter((invite) => isInviteExpired(invite, currentTime)),
    [currentTime, invites],
  );
  const pendingInvites = useMemo(
    () =>
      invites.filter(
        (invite) =>
          invite.status === "PENDING" && !isInviteExpired(invite, currentTime),
      ),
    [currentTime, invites],
  );

  return (
    <section className="min-w-0 rounded-lg border border-slate-200 p-3 sm:p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-slate-950">Invites</h3>
        <UserPlus className="size-5 text-slate-400" />
      </div>

      {canInvite ? (
        <div className="mt-4 rounded-md bg-slate-50 p-3">
          <form className="flex gap-2" onSubmit={handleSearch}>
            <input
              className="h-10 min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-emerald-600 focus:ring-3 focus:ring-emerald-100"
              maxLength={80}
              onChange={(event) => {
                searchControllerRef.current?.abort();
                setQuery(event.target.value);
              }}
              placeholder="Search by name or username"
              value={query}
            />
            <button
              className="inline-flex size-10 items-center justify-center rounded-md bg-slate-950 text-white disabled:opacity-70"
              disabled={isBusy}
              type="submit"
              title="Search"
            >
              <Search className="size-4" />
            </button>
          </form>
          <div className="mt-3 space-y-2">
            {users.map((user) => (
              <button
                className={`flex w-full min-w-0 items-center gap-2 rounded-md border p-2 text-left ${
                  selectedUser?.id === user.id
                    ? "border-emerald-300 bg-emerald-50"
                    : "border-slate-200 bg-white"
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
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-emerald-700 px-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-70"
              disabled={isBusy}
              onClick={() => void handleInvite()}
              type="button"
            >
              <UserPlus className="size-4" />
              Invite
            </button>
          </div>
          {message ? (
            <p className="mt-2 text-xs font-medium text-slate-500">{message}</p>
          ) : null}
        </div>
      ) : null}

      {canInvite && !canRevoke ? (
        <p className="mt-3 text-xs text-slate-500">
          Only the team owner can revoke pending invites.
        </p>
      ) : null}
      <div className="mt-4 space-y-2">
        {pendingInvites.map((invite) => (
          <div
            className="flex min-w-0 items-center justify-between rounded-md border border-slate-200 bg-white p-3"
            key={invite.id}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-950">
                {invite.inviteeUser?.name ?? "Invited user"}
              </p>
              <div className="mt-0.5 flex items-center gap-2">
                <RoleBadge role={invite.role} size="sm" />
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs text-slate-500">
                  {formatEnum(invite.status)}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Sent {formatInviteDate(invite.createdAt)}
                {invite.expiresAt
                  ? ` · Expires ${formatInviteDate(invite.expiresAt)}`
                  : ""}
              </p>
              {invite.message ? (
                <p className="mt-1 break-words text-xs text-slate-600">
                  {invite.message}
                </p>
              ) : null}
            </div>
            {canRevoke ? (
              <button
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-rose-200 bg-white text-rose-500 transition hover:bg-rose-50 disabled:opacity-60"
                disabled={
                  revokingInviteId !== null ||
                  isInviteExpired(invite, currentTime)
                }
                onClick={() => void handleRevoke(invite.id)}
                title="Revoke invite"
                type="button"
              >
                {revokingInviteId === invite.id ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <X className="size-3.5" />
                )}
              </button>
            ) : null}
          </div>
        ))}
        {pendingInvites.length === 0 ? (
          <div className="rounded-md border border-dashed border-slate-200 p-4 text-center">
            <UserPlus className="mx-auto size-8 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-500">
              No pending invites
            </p>
            {canInvite ? (
              <p className="mt-0.5 text-xs text-slate-400">
                Search for a user above to send an invite.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
      {expiredInvites.length > 0 ? (
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-100/70 p-3">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-slate-700">
              Expired invites
            </h4>
            <span className="rounded-md bg-slate-200 px-2 py-1 text-xs font-semibold text-slate-600">
              No actions available
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {expiredInvites.map((invite) => (
              <article
                className="rounded-md border border-slate-200 bg-white p-3"
                key={invite.id}
              >
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {invite.inviteeUser?.name ?? "Invited user"}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <RoleBadge role={invite.role} size="sm" />
                      <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                        Expired
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-slate-500">
                    Sent {formatInviteDate(invite.createdAt)}
                  </span>
                </div>
                {invite.message ? (
                  <p className="mt-2 break-words text-sm text-slate-600">
                    {invite.message}
                  </p>
                ) : null}
                {invite.expiresAt ? (
                  <p className="mt-2 text-xs text-slate-500">
                    Expired {formatInviteDate(invite.expiresAt)}
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    Expiry date unavailable
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
