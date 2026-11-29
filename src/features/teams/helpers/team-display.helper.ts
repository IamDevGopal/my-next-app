import type { TeamInviteData } from "../types/team.type";

export function formatEnum(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function isInviteExpired(invite: TeamInviteData, now = Date.now()) {
  return (
    invite.status === "EXPIRED" ||
    (invite.status === "PENDING" &&
      (invite.expiresAt === null ||
        new Date(invite.expiresAt).getTime() <= now))
  );
}

export function formatInviteDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(value),
  );
}
