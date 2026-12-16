import { apiRequest, type ApiRequestOptions } from "@/lib/http/api-client";
import { requestApiBlob } from "@/lib/http/api-blob-client";
import { ApiError } from "@/lib/http/api-error";

/* Route selection only identifies a requested scope. The API resolves live membership and permissions. */
export function selectedWorkspaceId(): string {
  const id =
    typeof window === "undefined"
      ? undefined
      : /^\/dashboard\/workspaces\/([a-f0-9-]{36})(?:\/|$)/i.exec(
          window.location.pathname,
        )?.[1];
  if (!id) throw new Error("Choose a workspace before continuing.");
  return id;
}
export function workspaceApiPath(
  path: string,
  id = selectedWorkspaceId(),
): string {
  if (
    !/^\/(?:tasks|teams|labels|files|team-invites|team-join-requests|users|user-blocks|members|collaborators|direct-chats|chat-requests|presence|notifications)(?:\/|\?|$)/.test(
      path,
    )
  )
    throw new Error("Unsupported workspace request.");
  if (path.startsWith("/users/search")) {
    const query = new URLSearchParams(path.split("?")[1]);
    const scoped = new URLSearchParams({
      search: query.get("q") ?? "",
      limit: query.get("limit") ?? "8",
    });
    return `/workspaces/${encodeURIComponent(id)}/users?${scoped}`;
  }
  return `/workspaces/${encodeURIComponent(id)}${path}`;
}
function assertWorkspace(id: string): void {
  if (selectedWorkspaceId() !== id)
    throw new Error("The selected workspace changed. Reload this view.");
}
function reportWorkspaceAccessLoss(
  failure: unknown,
  workspaceId: string,
): void {
  if (failure instanceof ApiError && failure.code === "WORKSPACE_NOT_FOUND")
    window.dispatchEvent(
      new CustomEvent("taskflow:workspace-access-lost", {
        detail: { workspaceId },
      }),
    );
}
export async function workspaceApiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
) {
  const id = selectedWorkspaceId();
  try {
    const response = await apiRequest<T>(workspaceApiPath(path, id), options);
    assertWorkspace(id);
    return response;
  } catch (failure) {
    reportWorkspaceAccessLoss(failure, id);
    throw failure;
  }
}
export async function workspaceApiBlob(
  path: string,
  accessToken: string,
  timeoutMs = 60000,
  signal?: AbortSignal,
): Promise<Blob> {
  const id = selectedWorkspaceId();
  try {
    const result = await requestApiBlob(
      workspaceApiPath(path, id),
      accessToken,
      timeoutMs,
      signal,
    );
    assertWorkspace(id);
    return result;
  } catch (failure) {
    reportWorkspaceAccessLoss(failure, id);
    throw failure;
  }
}
export async function downloadWorkspaceBlob(
  path: string,
  accessToken: string,
  name: string,
): Promise<void> {
  const blob = await workspaceApiBlob(path, accessToken);
  const url = URL.createObjectURL(blob),
    anchor = document.createElement("a");
  try {
    anchor.href = url;
    anchor.download = name;
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
