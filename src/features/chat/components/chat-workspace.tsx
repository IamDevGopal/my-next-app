"use client";

import { MessageCircle, MessageSquare } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Feedback } from "@/components/ui/feedback";
import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { listDirectChats } from "../api/chat.api";
import type { DirectChatSummaryData, PageInfoData } from "../types/chat.type";
import { ChatRequestPanel } from "./chat-request-panel";
import { DirectChatList } from "./direct-chat-list";
import { MessageWindow } from "./message-window";
import { UserBlocksPanel } from "./user-blocks-panel";

interface ChatWorkspaceProps {
  accessToken: string;
  currentUserId: string;
  isUserOnline: (userId: string) => boolean;
}

type ActiveView = "list" | "chat";

export function ChatWorkspace({
  accessToken,
  currentUserId,
  isUserOnline,
}: ChatWorkspaceProps) {
  const [chats, setChats] = useState<DirectChatSummaryData[]>([]);
  const [pageInfo, setPageInfo] = useState<PageInfoData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>("list");
  const [message, setMessage] = useState<string | null>(null);
  const requests = useRef(0);
  const abort = useRef<AbortController | null>(null);
  const live = useRef(false);
  const activityTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const [selectedSummary, setSelectedSummary] =
    useState<DirectChatSummaryData | null>(null);

  const loadChats = useCallback(
    async (params: { append?: boolean; cursor?: string | null } = {}) => {
      const request = ++requests.current;
      const version = getAuthSessionVersion();
      abort.current?.abort();
      const controller = new AbortController();
      abort.current = controller;
      const current = () =>
        live.current &&
        !controller.signal.aborted &&
        request === requests.current &&
        version === getAuthSessionVersion();
      setIsLoading(true);
      setMessage(null);
      try {
        const response = await listDirectChats(
          accessToken,
          { cursor: params.cursor, limit: 20 },
          controller.signal,
        );
        if (!current()) return;
        setChats((previous) =>
          params.append
            ? [
                ...new Map(
                  [...previous, ...response.data.chats].map((chat) => [
                    chat.id,
                    chat,
                  ]),
                ).values(),
              ]
            : response.data.chats,
        );
        setSelectedSummary(
          (previous) =>
            response.data.chats.find((chat) => chat.id === previous?.id) ??
            previous,
        );
        setPageInfo(response.data.pageInfo ?? null);
      } catch (cause) {
        if (current()) setMessage(getErrorMessage(cause));
      } finally {
        if (current()) setIsLoading(false);
      }
    },
    [accessToken],
  );
  useEffect(() => {
    live.current = true;
    void loadChats();
    return () => {
      live.current = false;
      clearTimeout(activityTimer.current);
      abort.current?.abort();
    };
  }, [loadChats]);

  const handleChatCreated = useCallback(() => {
    clearTimeout(activityTimer.current);
    activityTimer.current = setTimeout(() => {
      if (live.current) void loadChats();
    }, 150);
  }, [loadChats]);

  function handleSelectChat(chatId: string) {
    setSelectedChatId(chatId);
    setSelectedSummary(chats.find((chat) => chat.id === chatId) ?? null);
    setActiveView("chat");
  }

  function handleBack() {
    setActiveView("list");
    setSelectedChatId(null);
  }

  const selectedChat = selectedSummary;

  return (
    <section className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      {/* Header */}
      <div className="border-b border-slate-200 px-3 py-3 sm:px-5 sm:py-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <MessageSquare className="size-4" />
              {selectedChatId && activeView === "chat"
                ? "Direct Chat"
                : "Messages"}
            </div>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">
              {selectedChatId && activeView === "chat"
                ? (selectedChat?.participant.name ?? "Chat")
                : "Connect & Collaborate"}
            </h2>
          </div>
          {message ? <Feedback>{message}</Feedback> : null}
        </div>
      </div>

      {/* Responsive layout shares one message screen and its effects. */}
      <div className="grid min-w-0 gap-0 lg:grid-cols-[minmax(0,1fr)_2fr]">
        <aside
          className={`${activeView === "chat" && selectedChat ? "hidden lg:block" : "block"} min-w-0 space-y-4 border-r border-slate-200 p-3 sm:p-4`}
        >
          <DirectChatList
            chats={chats}
            hasMore={pageInfo?.hasNextPage ?? false}
            isLoading={isLoading}
            isRequestsLoading={false}
            selectedChatId={selectedChatId}
            isUserOnline={isUserOnline}
            onLoadMore={() =>
              loadChats({ append: true, cursor: pageInfo?.nextCursor })
            }
            onRefresh={() => loadChats()}
            onSelect={handleSelectChat}
          />
          <UserBlocksPanel accessToken={accessToken} onError={setMessage} />
        </aside>

        <div
          className={`${activeView === "chat" && selectedChat ? "block" : "hidden lg:block"} min-w-0`}
        >
          {activeView === "chat" && selectedChat ? (
            <MessageWindow
              key={selectedChat.id}
              accessToken={accessToken}
              chatId={selectedChat.id}
              currentUserId={currentUserId}
              participantName={selectedChat.participant.name}
              participantAvatar={selectedChat.participant.avatarUrl}
              participantId={selectedChat.participant.id}
              canSend={selectedChat.status === "ACTIVE"}
              onActivity={handleChatCreated}
              isUserOnline={isUserOnline}
              onBack={handleBack}
              onError={setMessage}
            />
          ) : (
            <div className="flex min-h-136 items-center justify-center p-6">
              <div className="text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-50">
                  <MessageCircle className="size-7 text-emerald-500" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-950">
                  Select a conversation
                </h3>
                <p className="mt-2 max-w-sm text-sm text-slate-500">
                  Choose a chat from the left to view messages, or send a new
                  chat request to start a conversation.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Chat Request Panel */}
      <div className="border-t border-slate-200 p-3 sm:p-4">
        <ChatRequestPanel
          accessToken={accessToken}
          onChatCreated={handleChatCreated}
          onError={setMessage}
        />
      </div>
    </section>
  );
}
