import type { Socket } from "socket.io-client";
import { refreshAccessToken } from "../api/refresh-session";
import {
  clearAuthTokens,
  getAccessToken,
  getAuthSessionVersion,
  subscribeToAuthTokenChanges,
} from "../utils/auth-storage";
import { AUTH_SOCKET, authSocketEndedSchema } from "./auth-socket.contract";

/**
 * Every authenticated socket follows logout/rotation, including sockets on
 * pages without dashboard state. Events from an earlier login must never
 * clear or reconnect a different account's session.
 */
export function bindAuthenticatedSocket(
  socket: Socket,
  initialToken: string,
  workspaceId?: string,
): () => void {
  if (getAccessToken() !== initialToken) {
    socket.disconnect();
    return () => {};
  }
  const version = getAuthSessionVersion();
  let token = initialToken;
  let disposed = false;
  let workspaceRevoked = false;
  let refreshing = false;
  let retryTimer: number | undefined;
  const retryConnection = () => {
    if (
      disposed ||
      workspaceRevoked ||
      getAuthSessionVersion() !== version ||
      getAccessToken() !== token
    )
      return;
    window.clearTimeout(retryTimer);
    retryTimer = window.setTimeout(() => {
      if (
        !disposed &&
        !workspaceRevoked &&
        getAuthSessionVersion() === version &&
        getAccessToken() === token
      ) {
        socket.auth = { token: `Bearer ${token}`, workspaceId };
        socket.connect();
      }
    }, AUTH_SOCKET.RETRY_DELAY_MS);
  };
  const unsubscribe = subscribeToAuthTokenChanges((nextToken) => {
    if (!nextToken || getAuthSessionVersion() !== version || workspaceRevoked) {
      window.clearTimeout(retryTimer);
      socket.disconnect();
      return;
    }
    if (nextToken !== token) {
      window.clearTimeout(retryTimer);
      token = nextToken;
      socket.auth = { token: `Bearer ${nextToken}`, workspaceId };
      socket.disconnect();
      socket.connect();
    }
  });
  const ended = (event: unknown) => {
    if (disposed || workspaceRevoked || getAuthSessionVersion() !== version)
      return;
    const parsed = authSocketEndedSchema.safeParse(event);
    if (!parsed.success) return;
    const { reason } = parsed.data;
    if (reason === AUTH_SOCKET.END_REASON.REVOKED) {
      clearAuthTokens();
      return;
    }
    if (reason === AUTH_SOCKET.END_REASON.UNAVAILABLE) {
      retryConnection();
      return;
    }
    if (reason !== AUTH_SOCKET.END_REASON.EXPIRED || refreshing) return;
    refreshing = true;
    void refreshAccessToken(token, version)
      .then((fresh) => {
        if (
          !disposed &&
          !workspaceRevoked &&
          fresh &&
          getAuthSessionVersion() === version &&
          getAccessToken() === fresh
        ) {
          token = fresh;
          socket.auth = { token: `Bearer ${fresh}`, workspaceId };
          socket.connect();
        }
      })
      .catch(() => {
        /**
         * Network/server failures retain recoverable credentials. A later
         * page/API request can retry through the normal authentication path.
         */
        retryConnection();
      })
      .finally(() => {
        refreshing = false;
      });
  };
  socket.on(AUTH_SOCKET.ENDED_EVENT, ended);
  const workspaceLost = () => {
    if (disposed || getAuthSessionVersion() !== version) return;
    workspaceRevoked = true;
    window.clearTimeout(retryTimer);
    window.dispatchEvent(
      new CustomEvent("taskflow:workspace-access-lost", {
        detail: { workspaceId },
      }),
    );
    socket.disconnect();
  };
  socket.on("workspace:access_lost", workspaceLost);
  return () => {
    disposed = true;
    window.clearTimeout(retryTimer);
    unsubscribe();
    socket.off(AUTH_SOCKET.ENDED_EVENT, ended);
    socket.off("workspace:access_lost", workspaceLost);
  };
}
