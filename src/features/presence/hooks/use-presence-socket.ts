"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { env } from "@/config/env";
import { bindAuthenticatedSocket } from "@/features/auth/realtime/bind-authenticated-socket";
import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";

export type PresenceStatus = "ONLINE" | "AWAY" | "BUSY" | "OFFLINE";

interface UsePresenceSocketOptions {
  workspaceId: string;
  accessToken: string;
  enabled?: boolean;
}

interface PresenceChangedEvent {
  userId: string;
  status: PresenceStatus;
}

interface OnlineUsersEvent {
  userIds: string[];
}

export function usePresenceSocket({
  accessToken,
  enabled = true,
  workspaceId,
}: UsePresenceSocketOptions) {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const presenceListenersRef = useRef<
    Set<(event: PresenceChangedEvent) => void>
  >(new Set());

  useEffect(() => {
    if (!accessToken || !enabled) return;
    const version = getAuthSessionVersion();
    let live = true;
    const current = () => live && getAuthSessionVersion() === version;

    const socket: Socket = io(`${env.NEXT_PUBLIC_WS_URL}/realtime`, {
      auth: { token: `Bearer ${accessToken}`, workspaceId },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    const unbindAuth = bindAuthenticatedSocket(
      socket,
      accessToken,
      workspaceId,
    );
    socket.on("connect", () => {
      setConnected(true);
    });

    socket.on("disconnect", () => {
      if (current()) {
        setConnected(false);
        setOnlineUsers(new Set());
      }
    });

    socket.on("presence:online_users", (event: OnlineUsersEvent) => {
      if (current()) setOnlineUsers(new Set(event.userIds));
    });

    socket.on("presence:changed", (event: PresenceChangedEvent) => {
      if (!current()) return;
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        if (event.status === "OFFLINE") {
          next.delete(event.userId);
        } else {
          next.add(event.userId);
        }
        return next;
      });

      presenceListenersRef.current.forEach((listener) => {
        listener(event);
      });
    });

    socketRef.current = socket;

    return () => {
      live = false;
      unbindAuth();
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [accessToken, enabled, workspaceId]);

  const updateStatus = useCallback((status: PresenceStatus) => {
    socketRef.current?.emit("presence:update", { status });
  }, []);

  const setAway = useCallback(() => updateStatus("AWAY"), [updateStatus]);
  const setBusy = useCallback(() => updateStatus("BUSY"), [updateStatus]);
  const setOnline = useCallback(() => updateStatus("ONLINE"), [updateStatus]);

  const onPresenceChanged = useCallback(
    (listener: (event: PresenceChangedEvent) => void) => {
      presenceListenersRef.current.add(listener);
      return () => {
        presenceListenersRef.current.delete(listener);
      };
    },
    [],
  );

  const isUserOnline = useCallback(
    (userId: string): boolean => {
      return onlineUsers.has(userId);
    },
    [onlineUsers],
  );

  return {
    connected,
    onlineUsers,
    isUserOnline,
    updateStatus,
    setAway,
    setBusy,
    setOnline,
    onPresenceChanged,
  };
}
