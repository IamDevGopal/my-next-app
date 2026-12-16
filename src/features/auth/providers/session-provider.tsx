"use client";

import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Loader2 } from "lucide-react";
import { Brand } from "@/components/shell/brand";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/features/users/api/users.api";
import type { CurrentUserData } from "@/features/users/types/user.type";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  clearAuthTokensIfCurrent,
  getAccessToken,
  getAuthSessionVersion,
  subscribeToAuthTokenChanges,
} from "../utils/auth-storage";

type SessionState =
  | { status: "loading" | "anonymous" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      accessToken: string;
      sessionVersion: string;
      currentUser: CurrentUserData;
    };

interface AuthenticatedSession {
  accessToken: string;
  sessionVersion: string;
  currentUser: CurrentUserData;
  getRequestToken: () => string;
  updateCurrentUser: (user: CurrentUserData) => void;
}

const SessionContext = createContext<AuthenticatedSession | null>(null);

export function useSession(): AuthenticatedSession {
  const session = useContext(SessionContext);
  if (!session)
    throw new Error("useSession requires an authenticated SessionProvider.");
  return session;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<SessionState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const sessionVersion = state.status === "ready" ? state.sessionVersion : null;

  useEffect(() => {
    let live = true;
    let request = 0;
    let ownerVersion: string | null = null;
    let controller: AbortController | undefined;

    function redirectToLogin() {
      const destination =
        window.location.pathname +
        window.location.search +
        window.location.hash;
      router.replace(`/login?${new URLSearchParams({ next: destination })}`);
    }

    async function loadSession() {
      controller?.abort();
      controller = new AbortController();
      const signal = controller.signal;
      const currentRequest = ++request;
      const version = getAuthSessionVersion();
      ownerVersion = version;
      const token = getAccessToken();
      setState({ status: "loading" });
      if (!token) {
        clearAuthTokensIfCurrent(version);
        setState({ status: "anonymous" });
        redirectToLogin();
        return;
      }

      const current = () =>
        live &&
        request === currentRequest &&
        version === getAuthSessionVersion();
      try {
        const response = await getCurrentUser(token, signal);
        if (!current()) return;
        const latestToken = getAccessToken();
        if (!latestToken) return;
        setState({
          status: "ready",
          accessToken: latestToken,
          sessionVersion: version,
          currentUser: response.data.user,
        });
      } catch (error) {
        if (current())
          setState({ status: "error", message: getErrorMessage(error) });
      }
    }

    const unsubscribe = subscribeToAuthTokenChanges((token) => {
      if (!live) return;
      if (!token) {
        request += 1;
        controller?.abort();
        ownerVersion = null;
        setState({ status: "anonymous" });
        redirectToLogin();
      } else if (ownerVersion !== getAuthSessionVersion()) {
        void loadSession();
      } else {
        /* Rotation updates credentials without replacing the authenticated subtree. */
        setState((previous) =>
          previous.status === "ready"
            ? { ...previous, accessToken: token }
            : previous,
        );
      }
    });
    void loadSession();
    return () => {
      live = false;
      request += 1;
      controller?.abort();
      unsubscribe();
    };
  }, [router, attempt]);

  const getRequestToken = useCallback(() => {
    if (sessionVersion !== getAuthSessionVersion()) {
      throw new Error(
        "The signed-in account changed. Please retry your action.",
      );
    }
    const token = getAccessToken();
    if (!token) throw new Error("Please sign in again.");
    return token;
  }, [sessionVersion]);

  const updateCurrentUser = useCallback(
    (user: CurrentUserData) => {
      if (sessionVersion !== getAuthSessionVersion()) return;
      setState((previous) =>
        previous.status === "ready" &&
        previous.sessionVersion === sessionVersion &&
        previous.currentUser.id === user.id
          ? { ...previous, currentUser: user }
          : previous,
      );
    },
    [sessionVersion],
  );

  const value = useMemo(
    () =>
      state.status === "ready"
        ? {
            accessToken: state.accessToken,
            sessionVersion: state.sessionVersion,
            currentUser: state.currentUser,
            getRequestToken,
            updateCurrentUser,
          }
        : null,
    [state, getRequestToken, updateCurrentUser],
  );

  if (!value) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8">
        {state.status === "error" ? (
          <section className="w-full max-w-md rounded-ui border border-border bg-surface p-6 shadow-sm">
            <h1 className="text-xl font-semibold text-foreground">
              Unable to load your workspace
            </h1>
            <p role="alert" className="mt-2 text-sm leading-6 text-muted">
              {state.message}
            </p>
            <button
              type="button"
              className="mt-5 h-11 w-full rounded-ui bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover"
              onClick={() => setAttempt((previous) => previous + 1)}
            >
              Try again
            </button>
          </section>
        ) : (
          <div className="flex flex-col items-center gap-6">
            <Brand />
            <Loader2
              aria-hidden="true"
              className="size-6 animate-spin text-primary"
            />
            <p role="status" className="text-sm text-muted">
              {state.status === "anonymous"
                ? "Returning to sign in…"
                : "Loading your workspace…"}
            </p>
          </div>
        )}
      </main>
    );
  }

  return (
    <SessionContext.Provider value={value}>
      <Fragment key={value.sessionVersion}>{children}</Fragment>
    </SessionContext.Provider>
  );
}
