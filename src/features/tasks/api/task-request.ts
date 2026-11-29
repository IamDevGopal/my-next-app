import { apiRequest } from "@/lib/http/api-client";

interface TaskRequestOptions extends Omit<RequestInit, "body"> {
  accessToken: string;
  body?: unknown;
}

export function requestTaskApi<T>(path: string, options: TaskRequestOptions) {
  return apiRequest<T>(path, { ...options, requestLabel: "Task request" });
}
