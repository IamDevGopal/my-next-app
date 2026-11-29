"use client";

import { Check, Loader2, X } from "lucide-react";
import { useState } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { acceptTeamInvite, rejectTeamInvite } from "../api/teams.api";
import type { TeamInviteData } from "../types/team.type";
import { RoleBadge } from "./role-badge";
import {
  isInviteExpired,
  formatEnum,
  formatInviteDate,
} from "../helpers/team-display.helper";

export interface ReceivedInvitesPanelProps {
  accessToken: string;
  currentTime: number;
  invites: TeamInviteData[];
  onChanged: () => void | Promise<void>;
}

export function ReceivedInvitesPanel({
  accessToken,
  currentTime,
  invites,
  onChanged,
}: ReceivedInvitesPanelProps) {
  const expiredInvites = invites.filter((invite) =>
    isInviteExpired(invite, currentTime),
  );
  const pendingInvites = invites.filter(
    (invite) =>
      invite.status === "PENDING" && !isInviteExpired(invite, currentTime),
  );
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function respond(inviteId: string, action: "accept" | "reject") {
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
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setBusyInviteId(null);
    }
  }

  if (pendingInvites.length === 0 && expiredInvites.length === 0) {
    return null;
  }

  return (
    <section className="border-b border-slate-200 bg-emerald-50/60 px-3 py-3 sm:px-5 sm:py-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-950">Team invites</h3>
          <p className="mt-1 text-sm text-slate-600">
            Pending invites can be accepted or rejected. Expired invites are
            shown for reference only.
          </p>
        </div>
        {message ? (
          <p className="text-sm font-medium text-rose-600">{message}</p>
        ) : null}
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {pendingInvites.map((invite) => (
          <article
            className="rounded-md border border-emerald-100 bg-white p-3"
            key={invite.id}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-950">
                  {invite.team.name}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Invited by {invite.inviter.name} as {formatEnum(invite.role)}
                </p>
              </div>
              <RoleBadge role={invite.role} />
            </div>
            {invite.message ? (
              <p className="mt-2 text-sm text-slate-600">{invite.message}</p>
            ) : null}
            {invite.expiresAt ? (
              <p className="mt-2 text-xs text-slate-500">
                Sent {formatInviteDate(invite.createdAt)} · Expires{" "}
                {formatInviteDate(invite.expiresAt)}
              </p>
            ) : null}
            <div className="mt-3 flex flex-col gap-2 min-[360px]:flex-row">
              <button
                className="inline-flex h-9 min-w-0 flex-1 items-center justify-center gap-2 rounded-md bg-emerald-700 px-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-70"
                disabled={
                  busyInviteId === invite.id ||
                  isInviteExpired(invite, currentTime)
                }
                onClick={() => void respond(invite.id, "accept")}
                type="button"
              >
                {busyInviteId === invite.id ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Check className="size-4" />
                )}
                Accept
              </button>
              <button
                className="inline-flex h-9 min-w-0 flex-1 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-70"
                disabled={
                  busyInviteId === invite.id ||
                  isInviteExpired(invite, currentTime)
                }
                onClick={() => void respond(invite.id, "reject")}
                type="button"
              >
                <X className="size-4" />
                Reject
              </button>
            </div>
          </article>
        ))}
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
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {expiredInvites.map((invite) => (
              <article
                className="rounded-md border border-slate-200 bg-white p-3"
                key={invite.id}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {invite.team.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Invited by {invite.inviter.name} as{" "}
                      {formatEnum(invite.role)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                    Expired
                  </span>
                </div>
                {invite.message ? (
                  <p className="mt-2 text-sm text-slate-600">
                    {invite.message}
                  </p>
                ) : null}
                <p className="mt-2 text-xs text-slate-500">
                  Sent {formatInviteDate(invite.createdAt)}
                </p>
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
