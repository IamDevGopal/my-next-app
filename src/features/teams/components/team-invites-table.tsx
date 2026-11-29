import type { ReactNode } from "react";
import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";
import type { TeamInviteData } from "../types/team.type";
import { formatInviteDate } from "../helpers/team-display.helper";
import { RoleBadge } from "./role-badge";

export function TeamInvitesTable({
  label,
  invites,
  received = false,
  expired = false,
  renderActions,
}: {
  label: string;
  invites: TeamInviteData[];
  received?: boolean;
  expired?: boolean;
  renderActions?: (invite: TeamInviteData) => ReactNode;
}) {
  if (!invites.length) return null;
  const identityLabel = received ? "Team" : "Invitee";
  return (
    <DataTable
      label={label}
      columns={[identityLabel, "Role", "Timeline", "Actions"]}
    >
      {invites.map((invite) => (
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
              <span className="rounded-md bg-surface-muted px-2 py-1 text-xs font-medium text-muted">
                Expired
              </span>
            ) : (
              (renderActions?.(invite) ?? (
                <span className="text-xs text-muted">No actions available</span>
              ))
            )}
          </DataTableCell>
        </DataTableRow>
      ))}
    </DataTable>
  );
}
