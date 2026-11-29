import { apiRequest } from "@/lib/http/api-client";
import type { FileListResponse, FileRecord } from "../types/files.type";

export function listFiles(
  accessToken: string,
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
) {
  const searchParams = new URLSearchParams();

  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));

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
