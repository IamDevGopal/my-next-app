import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { ApiError } from "@/lib/http/api-error";
import { getWorkspace, listWorkspaces } from "../api/workspaces.api";
import type { WorkspaceData } from "../schemas/workspace.schema";

const STORAGE_KEY = "taskflow.selectedWorkspace";
let remembered: {
  userId: string;
  session: string;
  workspaceId: string;
} | null = null;

/* Remember navigation intent only; every restored selection requires API admission. */
export function rememberWorkspace(
  userId: string,
  session: string,
  workspaceId: string,
) {
  if (getAuthSessionVersion() !== session) return;
  remembered = { userId, session, workspaceId };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(remembered));
  } catch {
    /* In-memory selection still works when browser storage is unavailable. */
  }
}

function previousWorkspace(userId: string, session: string): string | null {
  if (remembered?.userId === userId && remembered.session === session)
    return remembered.workspaceId;
  let value: unknown = remembered;
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) value = JSON.parse(stored);
  } catch {
    /* Ignore unavailable or malformed browser preferences. */
  }
  if (!value || typeof value !== "object") return null;
  const selection = value as Record<string, unknown>;
  return selection.userId === userId &&
    selection.session === session &&
    typeof selection.workspaceId === "string" &&
    /^[a-f0-9-]{36}$/i.test(selection.workspaceId)
    ? selection.workspaceId
    : null;
}

export async function resolveWorkspaceSelection(
  getToken: () => string,
  userId: string,
  session: string,
  signal: AbortSignal,
): Promise<WorkspaceData | null> {
  const previous = previousWorkspace(userId, session);
  if (previous) {
    try {
      return await getWorkspace(getToken(), previous, signal);
    } catch (failure) {
      if (
        signal.aborted ||
        !(failure instanceof ApiError) ||
        ![403, 404].includes(failure.statusCode)
      )
        throw failure;
      remembered = null;
      try {
        sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        /* Storage is optional. */
      }
    }
  }

  let after: string | undefined;
  let fallback: WorkspaceData | undefined;
  const cursors = new Set<string>();
  do {
    const page = await listWorkspaces(getToken(), signal, after);
    fallback ??= page.workspaces[0];
    /* Personal accounts default to their own workspace, even beyond page one.
     * Managed accounts can select only a company workspace returned by membership. */
    const preferred =
      page.workspaces.find(
        (workspace) =>
          workspace.kind === "PERSONAL" && workspace.role === "WORKSPACE_OWNER",
      ) ?? page.workspaces.find((workspace) => workspace.kind === "COMPANY");
    if (preferred) return getWorkspace(getToken(), preferred.id, signal);
    if (!page.nextCursor) break;
    if (cursors.has(page.nextCursor))
      throw new Error("Workspace selection could not be loaded. Please retry.");
    cursors.add(page.nextCursor);
    after = page.nextCursor;
  } while (!signal.aborted);
  if (signal.aborted)
    throw new DOMException("Workspace selection cancelled", "AbortError");
  return fallback ? getWorkspace(getToken(), fallback.id, signal) : null;
}
