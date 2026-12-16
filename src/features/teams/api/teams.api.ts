import { workspaceApiRequest as apiRequest } from "@/features/workspaces/api/workspace-request";
import type {
  CreateTeamInvitePayload,
  CreateTeamPayload,
  InviteStatus,
  TeamInviteResponseData,
  TeamInvitesResponseData,
  JoinRequestStatus,
  TeamDiscoveryResponseData,
  TeamJoinPolicy,
  TeamJoinRequestResponseData,
  TeamJoinRequestsResponseData,
  TeamMembersResponseData,
  TeamResponseData,
  TeamsResponseData,
  TeamVisibility,
  UpdateTeamMemberPayload,
  UpdateTeamPayload,
} from "../types/team.type";

interface CursorQuery {
  q?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  role?: import("../types/team.type").TeamMemberRole;
  limit?: number;
  cursor?: string | null;
}

interface TeamListQuery extends CursorQuery {
  status?: "ACTIVE" | "ARCHIVED";
  q?: string;
}

interface TeamDiscoveryQuery extends TeamListQuery {
  visibility?: Exclude<TeamVisibility, "PRIVATE">;
  joinPolicy?: TeamJoinPolicy;
}

interface TeamInviteListQuery extends CursorQuery {
  status?: InviteStatus;
}

interface TeamJoinRequestListQuery extends CursorQuery {
  status?: JoinRequestStatus;
}

function toSearchParams(
  query: Record<string, string | number | null | undefined>,
) {
  const params = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });

  return params.toString();
}

export function createTeam(accessToken: string, payload: CreateTeamPayload) {
  return apiRequest<TeamResponseData>("/teams", {
    method: "POST",
    accessToken,
    body: payload,
  });
}

export function listTeams(
  accessToken: string,
  query: TeamListQuery = {},
  signal?: AbortSignal,
) {
  const params = toSearchParams({ limit: 20, ...query });

  return apiRequest<TeamsResponseData>(`/teams?${params}`, {
    method: "GET",
    accessToken,
    signal,
  });
}

export function discoverTeams(
  accessToken: string,
  query: TeamDiscoveryQuery = {},
  signal?: AbortSignal,
) {
  const params = toSearchParams({ limit: 10, ...query });

  return apiRequest<TeamDiscoveryResponseData>(`/teams/discover?${params}`, {
    method: "GET",
    accessToken,
    signal,
  });
}

export function getTeam(
  accessToken: string,
  teamId: string,
  signal?: AbortSignal,
) {
  return apiRequest<TeamResponseData>(`/teams/${teamId}`, {
    method: "GET",
    accessToken,
    signal,
  });
}

export function updateTeam(
  accessToken: string,
  teamId: string,
  payload: UpdateTeamPayload,
) {
  return apiRequest<TeamResponseData>(`/teams/${teamId}`, {
    method: "PATCH",
    accessToken,
    body: payload,
  });
}

export function deleteTeam(accessToken: string, teamId: string) {
  return apiRequest<TeamResponseData>(`/teams/${teamId}`, {
    method: "DELETE",
    accessToken,
  });
}

export function updateTeamAvatar(
  accessToken: string,
  teamId: string,
  file: File,
) {
  const body = new FormData();
  body.append("file", file);

  return apiRequest<TeamResponseData>(`/teams/${teamId}/avatar`, {
    method: "POST",
    accessToken,
    body,
  });
}

export function removeTeamAvatar(accessToken: string, teamId: string) {
  return apiRequest<TeamResponseData>(`/teams/${teamId}/avatar`, {
    method: "DELETE",
    accessToken,
  });
}

export function listTeamMembers(
  accessToken: string,
  teamId: string,
  query: CursorQuery = {},
  signal?: AbortSignal,
) {
  const params = toSearchParams({ limit: 20, ...query });

  return apiRequest<TeamMembersResponseData>(
    `/teams/${teamId}/members?${params}`,
    {
      method: "GET",
      accessToken,
      signal,
    },
  );
}

export function updateTeamMember(
  accessToken: string,
  teamId: string,
  memberId: string,
  payload: UpdateTeamMemberPayload,
) {
  return apiRequest<TeamMembersResponseData>(
    `/teams/${teamId}/members/${memberId}`,
    {
      method: "PATCH",
      accessToken,
      body: payload,
    },
  );
}

export function removeTeamMember(
  accessToken: string,
  teamId: string,
  memberId: string,
) {
  return apiRequest<TeamMembersResponseData>(
    `/teams/${teamId}/members/${memberId}`,
    {
      method: "DELETE",
      accessToken,
    },
  );
}

export function transferTeamOwnership(
  accessToken: string,
  teamId: string,
  targetMemberId: string,
) {
  return apiRequest<TeamResponseData>(`/teams/${teamId}/ownership-transfer`, {
    method: "POST",
    accessToken,
    body: { targetMemberId },
  });
}

export function leaveTeam(accessToken: string, teamId: string) {
  return apiRequest<TeamMembersResponseData>(`/teams/${teamId}/membership`, {
    method: "DELETE",
    accessToken,
  });
}

export function createTeamInvite(
  accessToken: string,
  teamId: string,
  payload: CreateTeamInvitePayload,
) {
  return apiRequest<TeamInviteResponseData>(`/teams/${teamId}/invites`, {
    method: "POST",
    accessToken,
    body: payload,
  });
}

export function listTeamInvites(
  accessToken: string,
  teamId: string,
  query: TeamInviteListQuery = {},
  signal?: AbortSignal,
) {
  const params = toSearchParams({ limit: 20, ...query });

  return apiRequest<TeamInvitesResponseData>(
    `/teams/${teamId}/invites?${params}`,
    {
      method: "GET",
      accessToken,
      signal,
    },
  );
}

export function listReceivedTeamInvites(
  accessToken: string,
  query: TeamInviteListQuery = {},
  signal?: AbortSignal,
) {
  const params = toSearchParams({ limit: 20, ...query });

  return apiRequest<TeamInvitesResponseData>(`/team-invites?${params}`, {
    method: "GET",
    accessToken,
    signal,
  });
}

export function acceptTeamInvite(accessToken: string, inviteId: string) {
  return apiRequest<TeamInviteResponseData>(
    `/team-invites/${inviteId}/accept`,
    {
      method: "POST",
      accessToken,
    },
  );
}

export function revokeTeamInvite(
  accessToken: string,
  teamId: string,
  inviteId: string,
) {
  return apiRequest<TeamInviteResponseData>(
    `/teams/${teamId}/invites/${inviteId}/revoke`,
    {
      method: "POST",
      accessToken,
    },
  );
}

export function rejectTeamInvite(accessToken: string, inviteId: string) {
  return apiRequest<TeamInviteResponseData>(
    `/team-invites/${inviteId}/reject`,
    {
      method: "POST",
      accessToken,
    },
  );
}

export function createJoinRequest(
  accessToken: string,
  teamId: string,
  message?: string | null,
) {
  return apiRequest<TeamJoinRequestResponseData>(
    `/teams/${teamId}/join-requests`,
    {
      method: "POST",
      accessToken,
      body: { message: message ?? null },
    },
  );
}

export function listTeamJoinRequests(
  accessToken: string,
  teamId: string,
  query: TeamJoinRequestListQuery = {},
  signal?: AbortSignal,
) {
  const params = toSearchParams({ limit: 20, ...query });

  return apiRequest<TeamJoinRequestsResponseData>(
    `/teams/${teamId}/join-requests?${params}`,
    {
      method: "GET",
      accessToken,
      signal,
    },
  );
}

export function listMyJoinRequests(
  accessToken: string,
  query: TeamJoinRequestListQuery = {},
  signal?: AbortSignal,
) {
  const params = toSearchParams({ limit: 20, ...query });

  return apiRequest<TeamJoinRequestsResponseData>(
    `/team-join-requests?${params}`,
    {
      method: "GET",
      accessToken,
      signal,
    },
  );
}

export function cancelJoinRequest(accessToken: string, requestId: string) {
  return apiRequest<TeamJoinRequestResponseData>(
    `/team-join-requests/${requestId}/cancel`,
    {
      method: "POST",
      accessToken,
    },
  );
}

export function approveJoinRequest(
  accessToken: string,
  teamId: string,
  requestId: string,
) {
  return apiRequest<TeamJoinRequestResponseData>(
    `/teams/${teamId}/join-requests/${requestId}/approve`,
    {
      method: "POST",
      accessToken,
    },
  );
}

export function rejectJoinRequest(
  accessToken: string,
  teamId: string,
  requestId: string,
) {
  return apiRequest<TeamJoinRequestResponseData>(
    `/teams/${teamId}/join-requests/${requestId}/reject`,
    {
      method: "POST",
      accessToken,
    },
  );
}

export function restoreTeam(accessToken: string, teamId: string) {
  return apiRequest<TeamResponseData>(`/teams/${teamId}/restore`, {
    method: "POST",
    accessToken,
  });
}
