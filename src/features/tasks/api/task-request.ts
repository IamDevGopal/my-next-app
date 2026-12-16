import { workspaceApiRequest as apiRequest } from "@/features/workspaces/api/workspace-request";

interface TaskRequestOptions extends Omit<RequestInit, "body"> {
  accessToken: string;
  body?: unknown;
}

export function requestTaskApi<T>(path: string, options: TaskRequestOptions) {
  return apiRequest<T>(path, { ...options, requestLabel: "Task request" });
}
