import { apiRequest } from "@/lib/http/api-client";
import {
  workspaceSchema,
  workspaceListSchema,
} from "../schemas/workspace.schema";

export async function listWorkspaces(
  accessToken: string,
  signal: AbortSignal,
  after?: string,
) {
  const response = await apiRequest<unknown>(
    `/workspaces${after ? `?after=${encodeURIComponent(after)}` : ""}`,
    { accessToken, signal },
  );
  return workspaceListSchema.parse(response.data);
}

export async function getWorkspace(
  accessToken: string,
  id: string,
  signal: AbortSignal,
) {
  const response = await apiRequest<{ workspace: unknown }>(
    `/workspaces/${encodeURIComponent(id)}`,
    { accessToken, signal },
  );
  return workspaceSchema.parse(response.data.workspace);
}
