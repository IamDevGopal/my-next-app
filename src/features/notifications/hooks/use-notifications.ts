"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { env } from "@/config/env";
import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { bindAuthenticatedSocket } from "@/features/auth/realtime/bind-authenticated-socket";
import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  deleteNotification,
} from "../api/notifications.api";
import type { NotificationPageData } from "../types/notifications.type";

const emptyInbox: NotificationPageData = {
  notifications: [],
  unreadCount: 0,
  nextCursor: null,
  hasMore: false,
};

export function useNotifications({
  accessToken,
  enabled = true,
}: {
  accessToken: string;
  enabled?: boolean;
}) {
  const { id: workspaceId } = useWorkspace();
  const [inbox, setInbox] = useState(emptyInbox);
  const [isLoading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reliable, setReliable] = useState(false);
  const requests = useRef(0);
  const abort = useRef<AbortController | null>(null);
  const live = useRef(false);
  const mutation = useRef(false);
  const owner = useRef<string | null>(null);

  const load = useCallback(
    async (cursor?: string): Promise<boolean> => {
      if (!live.current || !enabled || !accessToken) return false;
      const version = getAuthSessionVersion();
      const request = ++requests.current;
      abort.current?.abort();
      const controller = new AbortController();
      abort.current = controller;
      const current = () =>
        live.current &&
        !controller.signal.aborted &&
        request === requests.current &&
        version === getAuthSessionVersion();
      setLoading(true);
      setError(null);
      try {
        const { data } = await listNotifications(
          accessToken,
          { cursor, limit: 20 },
          controller.signal,
        );
        if (!current()) return false;
        setInbox((previous) => ({
          ...data,
          notifications: cursor
            ? [
                ...new Map(
                  [...previous.notifications, ...data.notifications].map(
                    (row) => [row.id, row],
                  ),
                ).values(),
              ]
            : data.notifications,
        }));
        setReliable(true);
        return true;
      } catch (cause) {
        if (current()) setError(getErrorMessage(cause));
        return false;
      } finally {
        if (current()) setLoading(false);
      }
    },
    [accessToken, enabled],
  );

  useEffect(() => {
    live.current = true;
    const version = getAuthSessionVersion();
    if (owner.current !== version || !enabled) setInbox(emptyInbox);
    owner.current = version;
    if (!enabled || !accessToken)
      return () => {
        live.current = false;
      };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const reconcile = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (
          live.current &&
          version === getAuthSessionVersion() &&
          !mutation.current
        )
          void load();
      }, 150);
    };
    void load();
    const socket = io(env.NEXT_PUBLIC_WS_URL + "/realtime", {
      auth: { token: "Bearer " + accessToken, workspaceId },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });
    const unbind = bindAuthenticatedSocket(socket, accessToken, workspaceId);
    socket.on("connect", reconcile);
    socket.on("notification:new", reconcile);
    socket.on("notification:updated", reconcile);
    const visibility = () => {
      if (document.visibilityState === "visible") reconcile();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("online", reconcile);
    return () => {
      live.current = false;
      abort.current?.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("online", reconcile);
      unbind();
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [accessToken, enabled, load, workspaceId]);

  const refresh = useCallback(async () => {
    if (mutation.current) return;
    if (await load()) setActionError(null);
  }, [load]);
  const change = useCallback(
    async (operation: () => Promise<unknown>) => {
      if (mutation.current || !reliable || !live.current || !enabled) return;
      mutation.current = true;
      requests.current++;
      abort.current?.abort();
      setBusy(true);
      setActionError(null);
      const version = getAuthSessionVersion();
      const current = () => live.current && version === getAuthSessionVersion();
      try {
        await operation();
      } catch (cause) {
        if (current()) setActionError(getErrorMessage(cause));
      } finally {
        if (current()) {
          setReliable(false);
          await load();
          if (current()) setBusy(false);
        }
        mutation.current = false;
      }
    },
    [enabled, load, reliable],
  );
  const markRead = useCallback(
    (id: string) => change(() => markNotificationRead(accessToken, id)),
    [accessToken, change],
  );
  const markAllRead = useCallback(
    () => change(() => markAllNotificationsRead(accessToken)),
    [accessToken, change],
  );
  const remove = useCallback(
    (id: string) => change(() => deleteNotification(accessToken, id)),
    [accessToken, change],
  );
  const loadMore = useCallback(() => {
    if (!mutation.current && !isLoading && inbox.nextCursor)
      void load(inbox.nextCursor);
  }, [inbox.nextCursor, isLoading, load]);
  return {
    ...inbox,
    isLoading,
    busy,
    canChange: reliable,
    error: actionError || error,
    refresh,
    loadMore,
    markRead,
    markAllRead,
    remove,
  };
}
