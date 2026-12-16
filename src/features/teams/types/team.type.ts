import type { PublicUserData } from "@/features/users/types/user.type";
import type {
  CreateTeamFormValues,
  CreateTeamInviteFormValues,
  UpdateTeamFormValues,
  UpdateTeamMemberFormValues,
} from "../schemas/team.schema";

export type TeamMemberRole = "OWNER" | "EDITOR" | "VIEWER";
export type TeamStatus = "ACTIVE" | "ARCHIVED" | "DISABLED";
export type TeamVisibility = "PRIVATE" | "INTERNAL" | "PUBLIC";
export type TeamJoinPolicy =
  | "INVITE_ONLY"
  | "REQUEST_ONLY"
  | "INVITE_OR_REQUEST";
export type InviteStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "REVOKED"
  | "EXPIRED";
export type JoinRequestStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

export interface TeamMemberData {
  id: string;
  role: TeamMemberRole;
  joinedAt: string;
  user: PublicUserData;
}

export interface TeamSummaryData {
  id: string;
  ownerId: string;
  owner?: PublicUserData;
  name: string;
  slug: string;
  description: string | null;
  avatarUrl: string | null;
  visibility: TeamVisibility;
  status: TeamStatus;
  joinPolicy: TeamJoinPolicy;
  currentUserRole: TeamMemberRole;
  membersCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PageInfoData {
  nextCursor: string | null;
  hasNextPage: boolean;
}

export interface TeamDiscoveryData {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string | null;
  avatarUrl: string | null;
  visibility: TeamVisibility;
  status: TeamStatus;
  joinPolicy: TeamJoinPolicy;
  membersCount: number;
  createdAt: string;
  updatedAt: string;
  owner: PublicUserData;
  pendingJoinRequestId: string | null;
}

export interface TeamDetailData extends TeamSummaryData {
  owner: PublicUserData;
}

export interface TeamInviteTeamData {
  id: string;
  name: string;
  slug: string;
}

export interface TeamInviteData {
  id: string;
  role: TeamMemberRole;
  message: string | null;
  status: InviteStatus;
  createdAt: string;
  expiresAt: string | null;
  team: TeamInviteTeamData;
  inviteeUser: PublicUserData | null;
  inviter: PublicUserData;
}

export interface TeamJoinRequestData {
  id: string;
  assignedRole: TeamMemberRole;
  message: string | null;
  status: JoinRequestStatus;
  reviewedAt: string | null;
  createdAt: string;
  team: TeamInviteTeamData;
  user: PublicUserData;
  reviewedBy: PublicUserData | null;
}

export interface TeamResponseData {
  team: TeamDetailData;
}

export interface TeamsResponseData {
  teams: TeamSummaryData[];
  pageInfo: PageInfoData;
}

export interface TeamDiscoveryResponseData {
  teams: TeamDiscoveryData[];
  pageInfo: PageInfoData;
}

export interface TeamMembersResponseData {
  members: TeamMemberData[];
  pageInfo: PageInfoData;
}

export interface TeamInviteResponseData {
  invite: TeamInviteData;
}

export interface TeamInvitesResponseData {
  invites: TeamInviteData[];
  pageInfo: PageInfoData;
}

export interface TeamJoinRequestResponseData {
  joinRequest: TeamJoinRequestData;
}

export interface TeamJoinRequestsResponseData {
  joinRequests: TeamJoinRequestData[];
  pageInfo: PageInfoData;
}

export type CreateTeamPayload = CreateTeamFormValues;
export type UpdateTeamPayload = UpdateTeamFormValues;
export type CreateTeamInvitePayload = CreateTeamInviteFormValues;
export type UpdateTeamMemberPayload = UpdateTeamMemberFormValues;
