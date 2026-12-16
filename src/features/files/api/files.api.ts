import { workspaceApiRequest as apiRequest } from "@/features/workspaces/api/workspace-request";
import type { FileListResponse, FileRecord } from "../types/files.type";

export function listFiles(
  accessToken: string,
  params: {
    cursor?: string;
    limit?: number;
    q?: string;
    category?: string;
    sortBy?: string;
    sortOrder?: string;
  } = {},
  signal?: AbortSignal,
) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params))
    if (value !== undefined && value !== "")
      searchParams.set(key, String(value));

  const query = searchParams.toString();

  return apiRequest<FileListResponse>(`/files${query ? `?${query}` : ""}`, {
    accessToken,
    ...(signal ? { signal } : {}),
  });
}

export function getFile(accessToken: string, fileId: string) {
  return apiRequest<FileRecord>(`/files/${fileId}`, {
    accessToken,
  });
}

export function deleteFile(accessToken: string, fileId: string) {
  return apiRequest<void>(`/files/${fileId}`, {
    method: "DELETE",
    accessToken,
  });
}
