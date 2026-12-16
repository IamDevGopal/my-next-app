"use client";
import Link from "next/link";
import { ApiError } from "@/lib/http/api-error";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useSession } from "@/features/auth/providers/session-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { Button } from "@/components/ui/button";
import { DashboardShell } from "@/components/shell/dashboard-shell";
import { PresenceProvider } from "@/features/presence/providers/presence-provider";
import { getWorkspace } from "../api/workspaces.api";
import type { WorkspaceData } from "../schemas/workspace.schema";
import { rememberWorkspace } from "../services/workspace-selection";
const WorkspaceContext = createContext<WorkspaceData | null>(null);
const WorkspaceRefreshContext = createContext<(() => void) | null>(null);
export function useRefreshWorkspace(): () => void {
  const refresh = useContext(WorkspaceRefreshContext);
  if (!refresh) throw new Error("Workspace provider is required.");
  return refresh;
}
export function useWorkspace(): WorkspaceData {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("Workspace provider is required.");
  return value;
}
export function WorkspaceProvider({
  workspaceId,
  children,
}: {
  workspaceId: string;
  children: ReactNode;
}) {
  const { getRequestToken, sessionVersion, currentUser } = useSession();
  const [state, setState] = useState<{
    scope: string;
    workspace?: WorkspaceData;
    error?: string;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const refresh = useCallback(() => {
    /* Self-membership changes must discard already-admitted children before
     * reading access again, including dialogs with in-flight requests. */
    setState(null);
    setAttempt((value) => value + 1);
  }, []);
  const scope = `${sessionVersion}:${workspaceId}:${attempt}`;
  useEffect(() => {
    let active: AbortController | null = null;
    let disposed = false;
    let denied = false;
    let lastReadAt = 0;
    async function readAccess(background = false) {
      if (disposed || denied || (background && Date.now() - lastReadAt < 5000))
        return;
      lastReadAt = Date.now();
      active?.abort();
      const controller = new AbortController();
      active = controller;
      try {
        const workspace = await getWorkspace(
          getRequestToken(),
          workspaceId,
          controller.signal,
        );
        if (!controller.signal.aborted && !disposed) {
          rememberWorkspace(currentUser.id, sessionVersion, workspace.id);
          setState({ scope, workspace });
        }
      } catch (failure) {
        if (controller.signal.aborted || disposed) return;
        const unavailable =
          failure instanceof ApiError &&
          [401, 403, 404].includes(failure.statusCode);
        if (unavailable) denied = true;
        setState((previous) =>
          background &&
          !unavailable &&
          previous?.scope === scope &&
          previous.workspace
            ? {
                ...previous,
                error: "Workspace access could not be refreshed. Please retry.",
              }
            : { scope, error: getErrorMessage(failure) },
        );
      }
    }
    const lost = (event: Event) => {
      const detail = (event as CustomEvent<{ workspaceId: string }>).detail;
      if (detail?.workspaceId !== workspaceId) return;
      denied = true;
      active?.abort();
      setState({
        scope,
        error:
          "Workspace access is no longer available. Choose another workspace or reload access.",
      });
    };
    const focus = () => {
      if (document.visibilityState === "visible") void readAccess(true);
    };
    window.addEventListener("taskflow:workspace-access-lost", lost);
    window.addEventListener("focus", focus);
    document.addEventListener("visibilitychange", focus);
    void readAccess();
    return () => {
      disposed = true;
      active?.abort();
      window.removeEventListener("taskflow:workspace-access-lost", lost);
      window.removeEventListener("focus", focus);
      document.removeEventListener("visibilitychange", focus);
    };
  }, [
    getRequestToken,
    scope,
    workspaceId,
    attempt,
    currentUser.id,
    sessionVersion,
  ]);
  const current = state?.scope === scope ? state : null;
  if (!current)
    return (
      <DashboardShell heading="Opening your workspace" workspaceLoading>
        <section className="workspace-panel p-6 sm:p-8" aria-busy="true">
          <p role="status" className="text-sm text-muted">
            Loading workspace access…
          </p>
          <div
            aria-hidden="true"
            className="mt-6 grid animate-pulse gap-4 motion-reduce:animate-none sm:grid-cols-3"
          >
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-24 rounded-ui bg-surface-muted" />
            ))}
          </div>
        </section>
      </DashboardShell>
    );
  if (!current.workspace)
    return (
      <DashboardShell heading="Workspace unavailable">
        <section className="workspace-panel p-6 sm:p-8">
          <p role="alert" className="text-sm leading-6 text-muted">
            {current.error}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button onClick={() => setAttempt((n) => n + 1)}>
              Reload workspace
            </Button>
            <Link
              href="/dashboard/workspaces"
              className="inline-flex min-h-10 items-center rounded-ui px-3 text-sm font-semibold text-primary hover:bg-primary-soft"
            >
              Choose another workspace
            </Link>
          </div>
        </section>
      </DashboardShell>
    );
  return (
    <WorkspaceRefreshContext.Provider value={refresh}>
      <WorkspaceContext.Provider value={current.workspace}>
        <PresenceProvider
          key={`${sessionVersion}:${workspaceId}`}
          workspaceId={workspaceId}
        >
          <DashboardShell workspace={current.workspace}>
            {current.error && (
              <p
                role="status"
                className="mb-4 rounded-ui border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
              >
                {current.error}
                <Button
                  className="ml-2"
                  onClick={() => setAttempt((value) => value + 1)}
                >
                  Retry
                </Button>
              </p>
            )}
            {children}
          </DashboardShell>
        </PresenceProvider>
      </WorkspaceContext.Provider>
    </WorkspaceRefreshContext.Provider>
  );
}
