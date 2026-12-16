"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/features/auth/providers/session-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import type { WorkspaceData } from "../schemas/workspace.schema";
import {
  rememberWorkspace,
  resolveWorkspaceSelection,
} from "../services/workspace-selection";

/* Account pages retain navigation context without mounting workspace clients. */
export function useAccountWorkspace() {
  const { getRequestToken, currentUser, sessionVersion } = useSession();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    session: string;
    workspace: WorkspaceData | null;
    error?: string;
  } | null>(null);

  useEffect(() => {
    let controller: AbortController | undefined;
    let lastRead = 0;
    async function load() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      lastRead = Date.now();
      try {
        const workspace = await resolveWorkspaceSelection(
          getRequestToken,
          currentUser.id,
          sessionVersion,
          signal,
        );
        if (signal.aborted) return;
        if (workspace)
          rememberWorkspace(currentUser.id, sessionVersion, workspace.id);
        setState({ session: sessionVersion, workspace });
      } catch (failure) {
        if (!signal.aborted)
          setState({
            session: sessionVersion,
            workspace: null,
            error: getErrorMessage(failure),
          });
      }
    }
    const focus = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastRead >= 5000
      )
        void load();
    };
    setState(null);
    void load();
    window.addEventListener("focus", focus);
    document.addEventListener("visibilitychange", focus);
    return () => {
      controller?.abort();
      window.removeEventListener("focus", focus);
      document.removeEventListener("visibilitychange", focus);
    };
  }, [getRequestToken, currentUser.id, sessionVersion, attempt]);

  const current = state?.session === sessionVersion ? state : null;
  return {
    workspace: current?.workspace ?? undefined,
    loading: current === null,
    error: current?.error,
    retry: () => setAttempt((value) => value + 1),
  };
}
