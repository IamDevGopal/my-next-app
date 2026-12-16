"use client";

import { Inbox, MessageCircle, MessageSquare, ShieldOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { WorkspaceTabs } from "@/components/ui/workspace-tabs";
import {
  ExpandableWorkspace,
  WorkspaceExpandButton,
} from "@/components/ui/expandable-workspace";
import { useWorkspaceLocation } from "@/lib/navigation/use-workspace-location";
import { readWorkspaceId } from "@/lib/navigation/workspace-id";
import { Feedback } from "@/components/ui/feedback";
import { EmptyState } from "@/components/ui/empty-state";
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

export function ChatWorkspace({
  accessToken,
  currentUserId,
  isUserOnline,
}: ChatWorkspaceProps) {
  const [expanded, setExpanded] = useState(false);
  const [chats, setChats] = useState<DirectChatSummaryData[]>([]);
  const [pageInfo, setPageInfo] = useState<PageInfoData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const location = useWorkspaceLocation();
  const selectedChatId = readWorkspaceId(location.params?.get("chat") ?? null);
  const requestedView = location.params?.get("view");
  const activeView =
    requestedView === "requests" || requestedView === "blocked"
      ? requestedView
      : "messages";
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
    location.update({ chat: chatId, view: null });
    setSelectedSummary(chats.find((chat) => chat.id === chatId) ?? null);
  }

  function handleBack() {
    location.update({ chat: null, view: null });
  }

  const selectedChat =
    chats.find((chat) => chat.id === selectedChatId) ??
    (selectedSummary?.id === selectedChatId ? selectedSummary : null);

  return (
    <ExpandableWorkspace
      label="Direct conversations"
      expanded={expanded}
      onCollapse={() => setExpanded(false)}
    >
      <div className="workspace-toolbar">
        <div>
          <h2 className="workspace-title">Direct conversations</h2>
          <p className="workspace-description">
            One-to-one conversations with people in this workspace.
          </p>
        </div>
        <WorkspaceExpandButton
          expanded={expanded}
          onToggle={() => setExpanded((value) => !value)}
        />
      </div>
      <WorkspaceTabs
        label="Messaging sections"
        active={activeView}
        items={[
          {
            value: "messages",
            label: "Messages",
            icon: MessageSquare,
            href: location.href({ view: null }),
          },
          {
            value: "requests",
            label: "Chat requests",
            icon: Inbox,
            href: location.href({ view: "requests" }),
          },
          {
            value: "blocked",
            label: "Blocked users",
            icon: ShieldOff,
            href: location.href({ view: "blocked" }),
          },
        ]}
      />
      {message ? (
        <div className="p-4">
          <Feedback>{message}</Feedback>
        </div>
      ) : null}
      {activeView === "requests" ? (
        <div className="expanded-workspace-content p-4 sm:p-6">
          <ChatRequestPanel
            accessToken={accessToken}
            onChatCreated={handleChatCreated}
            onError={setMessage}
          />
        </div>
      ) : activeView === "blocked" ? (
        <div className="expanded-workspace-content p-4 sm:p-6">
          <UserBlocksPanel accessToken={accessToken} onError={setMessage} />
        </div>
      ) : (
        <div className="direct-chat-layout grid min-w-0 lg:grid-cols-[19rem_minmax(0,1fr)]">
          <aside
            aria-label="Conversation list"
            className={
              (selectedChatId ? "hidden lg:block " : "block ") +
              "min-w-0 overflow-y-auto border-r border-border bg-surface-muted/30 p-4"
            }
          >
            <DirectChatList
              chats={chats}
              hasError={Boolean(message)}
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
          </aside>
          <div
            className={
              (selectedChatId ? "block " : "hidden lg:block ") +
              "direct-chat-conversation min-w-0"
            }
          >
            {selectedChatId ? (
              <MessageWindow
                key={selectedChatId}
                accessToken={accessToken}
                chatId={selectedChatId}
                currentUserId={currentUserId}
                participantName={
                  selectedChat?.participant.name ?? "Conversation"
                }
                participantAvatar={selectedChat?.participant.avatarUrl ?? null}
                participantId={selectedChat?.participant.id ?? ""}
                canSend={!selectedChat || selectedChat.status === "ACTIVE"}
                onActivity={handleChatCreated}
                isUserOnline={isUserOnline}
                onBack={handleBack}
                onError={setMessage}
                expanded={expanded}
                onToggleExpanded={() => setExpanded((value) => !value)}
              />
            ) : (
              <div className="p-4">
                <EmptyState
                  icon={<MessageCircle />}
                  title="Choose a conversation"
                  description="Pick a conversation to continue, or use Chat requests to connect with someone new."
                >
                  <a
                    href={location.href({ view: "requests" })}
                    className="rounded-ui bg-primary px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    Start a conversation
                  </a>
                </EmptyState>
              </div>
            )}
          </div>
        </div>
      )}
    </ExpandableWorkspace>
  );
}
