import type { ComponentProps, ReactNode } from "react";
import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";
import type { TeamInviteData } from "../types/team.type";
import { StatusPill } from "./team-workspace-controls";
import {
  formatInviteDate,
  isInviteExpired,
} from "../helpers/team-display.helper";
import { RoleBadge } from "./role-badge";

export function TeamInvitesTable({
  label,
  invites,
  received = false,
  currentTime,
  sort,
  renderActions,
}: {
  label: string;
  invites: TeamInviteData[];
  received?: boolean;
  currentTime: number;
  sort?: ComponentProps<typeof DataTable>["sort"];
  renderActions?: (invite: TeamInviteData) => ReactNode;
}) {
  if (!invites.length) return null;
  const identityLabel = received ? "Team" : "Invitee";
  return (
    <DataTable
      label={label}
      sort={sort}
      columns={[identityLabel, "Role", "Status", "Timeline", "Actions"]}
    >
      {invites.map((invite) => {
        const expired = isInviteExpired(invite, currentTime);
        return (
          <DataTableRow key={invite.id}>
            <DataTableCell label={identityLabel} primary>
              <p className="font-semibold">
                {received
                  ? invite.team.name
                  : (invite.inviteeUser?.name ?? "Invited user")}
              </p>
              <p className="mt-1 text-xs text-muted">
                Invited by {invite.inviter.name}
              </p>
              {invite.message ? (
                <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-muted">
                  {invite.message}
                </p>
              ) : null}
            </DataTableCell>
            <DataTableCell label="Role">
              <RoleBadge role={invite.role} />
            </DataTableCell>
            <DataTableCell label="Status">
              <StatusPill value={expired ? "EXPIRED" : invite.status} />
            </DataTableCell>
            <DataTableCell label="Timeline">
              <p className="text-xs leading-5 text-muted">
                Sent{" "}
                <time dateTime={invite.createdAt}>
                  {formatInviteDate(invite.createdAt)}
                </time>
              </p>
              <p className="mt-1 text-xs leading-5 text-muted">
                {invite.expiresAt ? (
                  <>
                    {expired ? "Expired" : "Expires"}{" "}
                    <time dateTime={invite.expiresAt}>
                      {formatInviteDate(invite.expiresAt)}
                    </time>
                  </>
                ) : (
                  "Expiry date unavailable"
                )}
              </p>
            </DataTableCell>
            <DataTableCell label="Actions" wide>
              {expired ? (
                <span className="rounded-ui bg-surface-muted px-2 py-1 text-xs font-medium text-muted">
                  Expired
                </span>
              ) : (
                (renderActions?.(invite) ?? (
                  <span className="text-xs text-muted">
                    No actions available
                  </span>
                ))
              )}
            </DataTableCell>
          </DataTableRow>
        );
      })}
    </DataTable>
  );
}
