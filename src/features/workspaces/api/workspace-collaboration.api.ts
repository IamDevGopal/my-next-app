import type { TableQuery } from "@/components/ui/table-controls";
import { apiRequest } from "@/lib/http/api-client";
import { workspaceApiRequest } from "./workspace-request";
import {
  workspaceDirectorySchema,
  workspaceInvitationsSchema,
  workspaceMembersSchema,
} from "../schemas/workspace-collaboration.schema";
export async function workspaceMembers(
  accessToken: string,
  signal: AbortSignal,
  search: string,
  after?: string,
  table?: TableQuery,
) {
  const query = new URLSearchParams({ search });
  if (table) {
    query.set("sortBy", table.sortBy);
    query.set("sortOrder", table.sortOrder);
    query.set("limit", String(table.limit));
    if (table.filters.role) query.set("role", table.filters.role);
  }
  if (after) query.set("after", after);
  const response = await workspaceApiRequest<unknown>(`/members?${query}`, {
    accessToken,
    signal,
  });
  const parsed = workspaceMembersSchema.safeParse(response.data);
  if (!parsed.success)
    throw new Error(
      "Workspace member details could not be loaded. Please retry or contact your administrator.",
    );
  return parsed.data;
}
export async function revokeWorkspaceInvitation(
  accessToken: string,
  signal: AbortSignal,
  email: string,
) {
  const response = await workspaceApiRequest<unknown>(
    "/collaborators/invitations/revoke",
    { method: "POST", accessToken, signal, body: { email } },
  );
  return response.message;
}
export async function updatePersonalCollaboratorRole(
  accessToken: string,
  signal: AbortSignal,
  id: string,
  role: string,
) {
  const response = await workspaceApiRequest<unknown>(
    `/collaborators/${encodeURIComponent(id)}`,
    { method: "PATCH", accessToken, signal, body: { role } },
  );
  return response.message;
}
export async function workspaceDirectory(
  accessToken: string,
  signal: AbortSignal,
  search: string,
  after?: string,
  table?: TableQuery,
) {
  const query = new URLSearchParams({ search });
  if (table) {
    query.set("limit", String(table.limit));
    query.set("sortBy", table.sortBy);
    query.set("sortOrder", table.sortOrder);
    if (table.filters.role) query.set("role", table.filters.role);
  }
  if (after) query.set("after", after);
  const response = await workspaceApiRequest<unknown>(`/users?${query}`, {
    accessToken,
    signal,
  });
  return workspaceDirectorySchema.parse(response.data);
}
export async function workspaceInvitations(
  accessToken: string,
  signal: AbortSignal,
  after?: string,
  table?: TableQuery,
) {
  const query = new URLSearchParams();
  if (after) query.set("after", after);
  if (table) {
    query.set("search", table.q);
    query.set("limit", String(table.limit));
    query.set("sortBy", table.sortBy);
    query.set("sortOrder", table.sortOrder);
    if (table.filters.role) query.set("role", table.filters.role);
  }
  const response = await apiRequest<unknown>(
    `/workspace-invitations?${query}`,
    { accessToken, signal },
  );
  return workspaceInvitationsSchema.parse(response.data);
}
export async function acceptWorkspaceInvitation(
  accessToken: string,
  signal: AbortSignal,
  id: string,
) {
  return apiRequest<unknown>(
    `/workspace-invitations/${encodeURIComponent(id)}/accept`,
    { method: "POST", accessToken, signal },
  );
}
export async function invitePersonalCollaborator(
  accessToken: string,
  signal: AbortSignal,
  email: string,
  role: string,
) {
  const response = await workspaceApiRequest<unknown>("/collaborators", {
    method: "POST",
    accessToken,
    signal,
    body: { email, role },
  });
  return response.message;
}
export async function removePersonalCollaborator(
  accessToken: string,
  signal: AbortSignal,
  id: string,
) {
  const response = await workspaceApiRequest<unknown>(
    `/collaborators/${encodeURIComponent(id)}`,
    { method: "DELETE", accessToken, signal },
  );
  return response.message;
}
