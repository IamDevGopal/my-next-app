"use client";

import { Check, Loader2, X } from "lucide-react";
import { useState } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { acceptTeamInvite, rejectTeamInvite } from "../api/teams.api";
import type { TeamInviteData } from "../types/team.type";
import { TeamInvitesTable } from "./team-invites-table";
import { isInviteExpired } from "../helpers/team-display.helper";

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
    <section className="border-b border-border bg-primary-soft/60 px-3 py-3 sm:px-5 sm:py-4">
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
      <div className="mt-4">
        <TeamInvitesTable
          label="Received team invitations"
          invites={pendingInvites}
          received
          renderActions={(invite) => (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                disabled={
                  busyInviteId === invite.id ||
                  isInviteExpired(invite, currentTime)
                }
                onClick={() => void respond(invite.id, "accept")}
              >
                {busyInviteId === invite.id ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : (
                  <Check aria-hidden="true" className="size-4" />
                )}
                Accept
              </button>
              <button
                type="button"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-semibold hover:bg-surface-muted disabled:opacity-60"
                disabled={
                  busyInviteId === invite.id ||
                  isInviteExpired(invite, currentTime)
                }
                onClick={() => void respond(invite.id, "reject")}
              >
                <X aria-hidden="true" className="size-4" />
                Reject
              </button>
            </div>
          )}
        />
      </div>
      {expiredInvites.length > 0 ? (
        <div className="mt-6">
          <h4 className="mb-3 text-sm font-semibold text-muted">
            Expired invites
          </h4>
          <TeamInvitesTable
            label="Expired received invitations"
            invites={expiredInvites}
            received
            expired
          />
        </div>
      ) : null}
    </section>
  );
}
