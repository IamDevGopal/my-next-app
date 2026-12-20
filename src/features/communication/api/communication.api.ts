import { apiRequest } from "@/lib/http/api-client";
import type {
  CommunicationConfig,
  CommunicationContext,
  CreateSession,
  DirectoryMember,
  SessionAction,
  SessionSnapshot,
  SessionSummary,
  MeetingListFilters,
} from "../types/communication.type";

export async function communicationRequest<T>(
  token: string,
  path: string,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await apiRequest<T>(`/communication${path}`, {
    accessToken: token,
    method: body === undefined ? "GET" : "POST",
    body,
    signal,
    timeoutMs: 30_000,
  });
  return response.data;
}
export const getCommunicationConfig = (token: string, signal?: AbortSignal) =>
  communicationRequest<CommunicationConfig>(
    token,
    "/config",
    undefined,
    signal,
  );
export const getIncomingSessions = (
  token: string,
  signal?: AbortSignal,
  after?: string,
) =>
  communicationRequest<{
    sessions: SessionSummary[];
    nextCursor: string | null;
  }>(
    token,
    `/sessions?incoming=true&limit=50${after ? `&after=${encodeURIComponent(after)}` : ""}`,
    undefined,
    signal,
  );
export const createSession = (token: string, body: CreateSession) =>
  communicationRequest<{ id: string }>(token, "/sessions", body);
export async function uploadMeetingAttachment(
  token: string,
  id: string,
  input: { file: File; requestKey: string; body?: string; replyToId?: string },
) {
  const body = new FormData();
  body.append("file", input.file);
  body.append("requestKey", input.requestKey);
  if (input.body?.trim()) body.append("body", input.body.trim());
  if (input.replyToId) body.append("replyToId", input.replyToId);
  const response = await apiRequest<{ id: string }>(
    `/communication/sessions/${encodeURIComponent(id)}/attachments`,
    { method: "POST", accessToken: token, body },
  );
  return response.data;
}
export const getSession = (
  token: string,
  id: string,
  signal?: AbortSignal,
  after?: string,
) =>
  communicationRequest<SessionSnapshot>(
    token,
    `/sessions/${encodeURIComponent(id)}${after ? `?after=${encodeURIComponent(after)}` : ""}`,
    undefined,
    signal,
  );
export const sessionAction = (
  token: string,
  id: string,
  body: SessionAction,
  requestKey = crypto.randomUUID(),
) =>
  communicationRequest<{
    id: string;
    ended: boolean;
    enforcementPending: boolean;
  }>(token, `/sessions/${encodeURIComponent(id)}/actions`, {
    requestKey,
    command: body,
  });
export const joinSession = (
  token: string,
  id: string,
  deviceId: string,
  switchDevice: boolean,
) =>
  communicationRequest<{ url: string; token: string; identity: string }>(
    token,
    `/sessions/${encodeURIComponent(id)}/join`,
    { deviceId, switchDevice },
  );
export const listSessions = (
  token: string,
  history = false,
  after?: string,
  signal?: AbortSignal,
  context?: CommunicationContext,
  filters: MeetingListFilters = {},
) =>
  communicationRequest<{
    sessions: SessionSummary[];
    nextCursor: string | null;
  }>(
    token,
    `/sessions?${new URLSearchParams({ history: String(history), ...(after ? { after } : {}), ...contextQuery(context), ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined && value !== "")) })}`,
    undefined,
    signal,
  );
export const communicationDirectory = (
  token: string,
  context: CommunicationContext,
  search: string,
  after?: string,
  signal?: AbortSignal,
) =>
  communicationRequest<{ users: DirectoryMember[] }>(
    token,
    `/directory?${new URLSearchParams({ ...contextQuery(context), search, ...(after ? { after } : {}) })}`,
    undefined,
    signal,
  );

function contextQuery(context?: CommunicationContext): Record<string, string> {
  return {
    ...(context?.workspaceId ? { workspaceId: context.workspaceId } : {}),
    ...(context?.companyId ? { companyId: context.companyId } : {}),
    ...(context?.teamId ? { teamId: context.teamId } : {}),
  };
}
