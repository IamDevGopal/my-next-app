"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { env } from "@/config/env";
import { bindAuthenticatedSocket } from "@/features/auth/realtime/bind-authenticated-socket";
import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";
import type { MessageData, TeamChatMessageData } from "../types/chat.type";

type RoomKind = "direct" | "team";
export interface NewMessageEvent {
  chatId: string;
  message: MessageData | TeamChatMessageData;
}
export interface MessageDeletedEvent {
  chatId: string;
  messageId: string;
}
export interface TypingEvent {
  chatId: string;
  userId: string;
  isTyping: boolean;
}
export interface ReadReceiptEvent {
  chatId: string;
  userId: string;
  messageIds: string[];
}
export interface NewRequestEvent {
  request: unknown;
}
export interface RequestStatusEvent {
  requestId: string;
  status: string;
}
export interface ChatSocketHandlers {
  onMessageUpdated?: (event: NewMessageEvent) => void;
  onNewMessage?: (event: NewMessageEvent) => void;
  onMessageDeleted?: (event: MessageDeletedEvent) => void;
  onTyping?: (event: TypingEvent) => void;
  onReadReceipt?: (event: ReadReceiptEvent) => void;
  onNewRequest?: (event: NewRequestEvent) => void;
  onRequestStatus?: (event: RequestStatusEvent) => void;
  onReconnect?: () => void;
  onAccessRevoked?: (event: { teamId: string }) => void;
  onError?: (error: { message: string }) => void;
}

export function useChatSocket({
  accessToken,
  handlers,
}: {
  accessToken: string;
  handlers?: ChatSocketHandlers;
}) {
  const { id: workspaceId } = useWorkspace();
  const socketRef = useRef<Socket | null>(null);
  const handlersRef = useRef(handlers);
  const rooms = useRef(new Map<string, { chatId: string; type: RoomKind }>());
  const [isConnected, setConnected] = useState(false);
  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);
  useEffect(() => {
    if (!accessToken) return;
    const version = getAuthSessionVersion();
    let live = true;
    const current = () => live && version === getAuthSessionVersion();
    const socket = io(env.NEXT_PUBLIC_WS_URL + "/realtime", {
      auth: { token: "Bearer " + accessToken, workspaceId },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });
    socketRef.current = socket;
    const unbind = bindAuthenticatedSocket(socket, accessToken, workspaceId);
    socket.on("connect", () => {
      if (!current()) return;
      setConnected(true);
      rooms.current.forEach((room) => socket.emit("chat:join", room));
      handlersRef.current?.onReconnect?.();
    });
    socket.on("disconnect", () => {
      if (current()) setConnected(false);
    });
    socket.on("connect_error", () => {
      if (current()) setConnected(false);
    });
    socket.on("message:new", (event: NewMessageEvent) => {
      if (current()) handlersRef.current?.onNewMessage?.(event);
    });
    socket.on("message:deleted", (event: MessageDeletedEvent) => {
      if (current()) handlersRef.current?.onMessageDeleted?.(event);
    });
    socket.on("message:updated", (event: NewMessageEvent) => {
      if (current()) handlersRef.current?.onMessageUpdated?.(event);
    });
    socket.on("chat:typing", (event: TypingEvent) => {
      if (current()) handlersRef.current?.onTyping?.(event);
    });
    socket.on("chat:read", (event: ReadReceiptEvent) => {
      if (current()) handlersRef.current?.onReadReceipt?.(event);
    });
    socket.on("request:new", (event: NewRequestEvent) => {
      if (current()) handlersRef.current?.onNewRequest?.(event);
    });
    socket.on("request:status", (event: RequestStatusEvent) => {
      if (current()) handlersRef.current?.onRequestStatus?.(event);
    });
    const revokeTeamAccess = (event: { teamId: string }) => {
      if (!current()) return;
      rooms.current.delete("team:" + event.teamId);
      handlersRef.current?.onAccessRevoked?.(event);
    };
    socket.on("team:access_revoked", revokeTeamAccess);
    socket.on("team:membership_revoked", revokeTeamAccess);
    socket.on("error", (error: { message: string }) => {
      if (current()) handlersRef.current?.onError?.(error);
    });
    return () => {
      live = false;
      unbind();
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [accessToken, workspaceId]);

  const join = useCallback((chatId: string, type: RoomKind) => {
    rooms.current.set(type + ":" + chatId, { chatId, type });
    if (socketRef.current?.connected)
      socketRef.current.emit("chat:join", { chatId, type });
  }, []);
  const leave = useCallback((chatId: string, type: RoomKind) => {
    rooms.current.delete(type + ":" + chatId);
    if (socketRef.current?.connected)
      socketRef.current.emit("chat:leave", { chatId, type });
  }, []);
  const joinDirectChat = useCallback(
    (id: string) => join(id, "direct"),
    [join],
  );
  const leaveDirectChat = useCallback(
    (id: string) => leave(id, "direct"),
    [leave],
  );
  const joinTeamChat = useCallback((id: string) => join(id, "team"), [join]);
  const leaveTeamChat = useCallback((id: string) => leave(id, "team"), [leave]);
  const emitTyping = useCallback(
    (chatId: string, type: RoomKind, isTyping: boolean) => {
      if (socketRef.current?.connected)
        socketRef.current.emit("chat:typing", { chatId, type, isTyping });
    },
    [],
  );
  const emitRead = useCallback(
    (chatId: string, type: RoomKind, messageIds: string[]) => {
      if (socketRef.current?.connected)
        socketRef.current.emit("chat:read", { chatId, type, messageIds });
    },
    [],
  );
  return {
    joinDirectChat,
    leaveDirectChat,
    joinTeamChat,
    leaveTeamChat,
    emitTyping,
    emitRead,
    isConnected,
    socket: socketRef,
  };
}
