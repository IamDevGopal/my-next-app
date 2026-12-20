export type SessionKind = "DIRECT" | "GROUP" | "MEETING";
export interface MeetingCreationOptions {
  context?: CommunicationContext;
  title?: string;
  mode?: "instant" | "scheduled";
}
export type Admission = "INVITE_ONLY" | "REQUEST_TO_JOIN" | "OPEN_WITHIN_SCOPE";
export type SessionRole =
  | "ORGANIZER"
  | "CO_ORGANIZER"
  | "PRESENTER"
  | "ATTENDEE";
export interface CommunicationContext {
  workspaceId?: string;
  companyId?: string;
  teamId?: string;
}
export interface DirectoryMember {
  id: string;
  name: string;
  avatarUrl: string | null;
}
export interface SessionSummary {
  id: string;
  title: string | null;
  kind: SessionKind;
  isScheduled: boolean;
  createdAt: string;
  organizerId: string;
  organizerName?: string;
  context: CommunicationContext;
  status: string;
  admission: Admission;
  revision: number;
  enforcementPending: boolean;
  openedAt: string | null;
  endedAt: string | null;
  endReason: string | null;
  ringExpiresAt: string | null;
  incoming?: boolean;
  reminder?: boolean;
  schedule: {
    startsAt: string;
    endsAt: string | null;
    timezone: string;
  } | null;
}
export interface SessionMember {
  userId: string;
  name: string;
  avatarUrl: string | null;
  role: SessionRole;
  status: string;
  lobby: boolean;
  microphoneAllowed: boolean;
  cameraAllowed: boolean;
  joinedAt?: string | null;
  leftAt?: string | null;
}
export interface SessionSnapshot extends SessionSummary {
  nextParticipantCursor: string | null;
  invited: boolean;
  organizer: DirectoryMember;
  self: {
    role: SessionRole;
    status: string;
    admitted: boolean;
    microphoneAllowed: boolean;
    cameraAllowed: boolean;
  } | null;
  participants: SessionMember[];
  invitations?: { userId: string; status: string; expiresAt: string | null }[];
  screenUserId: string | null;
}
export interface CreateSession {
  requestKey: string;
  context: CommunicationContext;
  kind: SessionKind;
  title: string;
  recipients: string[];
  directChatId?: string;
  admission?: Admission;
  startsAt?: string;
  endsAt?: string;
  timezone?: string;
  audience?: "SELECTED" | "COMPANY";
}
export type SessionAction =
  | { action: "start" | "end" | "accept" | "decline" | "request" }
  | { action: "leave"; deviceId: string }
  | { action: "invite"; recipients: string[] }
  | { action: "admit" | "remove" | "mute"; userId: string }
  | { action: "role"; userId: string; role: Exclude<SessionRole, "ORGANIZER"> }
  | {
      action: "media";
      userId: string;
      microphoneAllowed: boolean;
      cameraAllowed: boolean;
    }
  | { action: "screen"; enabled: boolean; userId?: string }
  | { action: "settings"; admission: Admission }
  | {
      action: "reschedule";
      startsAt: string;
      endsAt?: string;
      timezone: string;
    };
export interface CommunicationConfig {
  enabled: boolean;
  capacity: number;
  inviteBatch: number;
  company?: {
    id: string;
    name: string;
    canDelegate: boolean;
    canBulkInvite: boolean;
  } | null;
}
export interface MeetingListFilters {
  limit?: number;
  kind?: "MEETING";
  view?: "MINE" | "DISCOVER" | "HISTORY" | "INVITATIONS";
  q?: string;
  mode?: "INSTANT" | "SCHEDULED" | "DIRECT" | "GROUP";
  state?: "UPCOMING" | "LIVE" | "ENDED" | "CANCELLED" | "MISSED";
  from?: string;
  to?: string;
  sortBy?: "createdAt" | "title";
  sortOrder?: "asc" | "desc";
}
