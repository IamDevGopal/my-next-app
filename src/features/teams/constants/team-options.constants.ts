import type { TeamJoinPolicy, TeamVisibility } from "../types/team.type";

export const teamVisibilityOptions: TeamVisibility[] = [
  "PRIVATE",
  "INTERNAL",
  "PUBLIC",
];

export const teamJoinPolicyOptions: TeamJoinPolicy[] = [
  "INVITE_ONLY",
  "REQUEST_ONLY",
  "INVITE_OR_REQUEST",
];
