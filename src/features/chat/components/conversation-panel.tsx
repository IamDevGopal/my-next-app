"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, CheckCheck, FileText, Paperclip, RefreshCcw, SendHorizontal, Trash2 } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { UserAvatar } from "@/features/users/components/user-avatar";
import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { downloadApiBlob } from "@/lib/http/api-blob-client";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { isUncertainWrite } from "@/lib/http/request-deadline";
import { formatFileSize } from "@/lib/format-file-size";
import {
  deleteDirectMessage,
  listDirectMessages,
  markChatRead,
  sendDirectMessage,
  uploadChatAttachment,
} from "../api/chat.api";
import {
  deleteTeamChatMessage,
  listTeamChatMessages,
  markTeamChatRead,
  sendTeamChatMessage,
  uploadTeamChatAttachment,
} from "../api/team-chat.api";
import {
  CHAT_ATTACHMENT_ACCEPT,
  validateChatAttachment,
} from "../helpers/chat-attachment.helper";
import { useChatSocket } from "../hooks/use-chat-socket";
import { useMessageHistory } from "../hooks/use-message-history";

export interface ConversationPanelProps {
  kind: "direct" | "team";
  id: string;
  accessToken: string;
  currentUserId: string;
  name: string;
  avatar?: string | null;
  online?: boolean;
  canSend?: boolean;
  onActivity?: () => void;
  onBack?: () => void;
}

export function ConversationPanel({
  kind,
  id,
  accessToken,
  currentUserId,
  name,
  avatar,
  online,
  onBack,
  canSend = true,
  onActivity,
}: ConversationPanelProps) {
  const load = useCallback(
    (cursor?: string, signal?: AbortSignal) =>
      kind === "direct"
        ? listDirectMessages(accessToken, id, { cursor }, signal)
        : listTeamChatMessages(accessToken, id, { cursor }, signal),
    [accessToken, id, kind],
  );
  const {
    messages,
    status,
    error,
    pageInfo,
    loadingMore,
    refresh,
    upsert,
    erase,
    acknowledge,
  } = useMessageHistory(load);
  const [draft, setDraft] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [revoked, setRevoked] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [visible, setVisible] = useState(true);
  const [downloadId, setDownloadId] = useState<string | null>(null);
  const lock = useRef(false);
  const live = useRef(false);
  const typing = useRef(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const remoteTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const readIds = useRef(new Set<string>());
  const viewport = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const fileInput = useRef<HTMLInputElement>(null);

  const reconcile = useCallback(() => {
    remoteTimers.current.forEach((timer) => clearTimeout(timer));
    remoteTimers.current.clear();
    setTypingUsers([]);
    readIds.current.clear();
    void refresh();
  }, [refresh]);
  const {
    joinDirectChat,
    leaveDirectChat,
    joinTeamChat,
    leaveTeamChat,
    emitTyping,
    isConnected,
  } = useChatSocket({
    accessToken,
    handlers: {
      onNewMessage: (event) => {
        if (!revoked && event.chatId === id) {
          upsert([event.message]);
          onActivity?.();
        }
      },
      onMessageDeleted: (event) => {
        if (event.chatId === id) {
          erase(event.messageId);
          onActivity?.();
        }
      },
      onReadReceipt: (event) => {
        if (
          kind === "direct" &&
          event.chatId === id &&
          event.userId !== currentUserId
        )
          acknowledge(event.messageIds);
      },
      onReconnect: reconcile,
      onAccessRevoked: (event) => {
        if (kind === "team" && event.teamId === id) {
          setRevoked(true);
          setActionError(
            "Your access to this team has changed. Return to Teams to review membership.",
          );
        }
      },
      onError: () =>
        setActionError(
          "Chat connection could not complete the action. Refresh the conversation to check access.",
        ),
      onTyping: (event) => {
        if (event.chatId !== id || event.userId === currentUserId) return;
        const timers = remoteTimers.current;
        clearTimeout(timers.get(event.userId));
        const remove = () => {
          timers.delete(event.userId);
          setTypingUsers((previous) =>
            previous.filter((user) => user !== event.userId),
          );
        };
        if (!event.isTyping) {
          remove();
          return;
        }
        setTypingUsers((previous) =>
          previous.includes(event.userId)
            ? previous
            : [...previous, event.userId],
        );
        timers.set(event.userId, setTimeout(remove, 3000));
      },
    },
  });

  const stopTyping = useCallback(() => {
    clearTimeout(typingTimer.current);
    if (typing.current) emitTyping(id, kind, false);
    typing.current = false;
  }, [emitTyping, id, kind]);
  useEffect(() => {
    live.current = true;
    const timers = remoteTimers.current;
    setTypingUsers([]);
    if (kind === "direct") joinDirectChat(id);
    else joinTeamChat(id);
    const onVisibility = () => {
      const shown = document.visibilityState === "visible";
      setVisible(shown);
      if (shown) reconcile();
      else stopTyping();
    };
    setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", reconcile);
    return () => {
      live.current = false;
      stopTyping();
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
      if (kind === "direct") leaveDirectChat(id);
      else leaveTeamChat(id);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", reconcile);
    };
  }, [
    id,
    kind,
    joinDirectChat,
    joinTeamChat,
    leaveDirectChat,
    leaveTeamChat,
    reconcile,
    stopTyping,
  ]);

  useEffect(() => {
    if (!visible || revoked || status !== "ready") return;
    const unread = messages
      .filter(
        (row) =>
          row.sender.id !== currentUserId &&
          !row.deletedAt &&
          !row.isRead &&
          !readIds.current.has(row.id),
      )
      .slice(0, 100)
      .map((row) => row.id);
    if (!unread.length) return;
    unread.forEach((messageId) => readIds.current.add(messageId));
    const version = getAuthSessionVersion();
    const request =
      kind === "direct"
        ? markChatRead(accessToken, id, unread)
        : markTeamChatRead(accessToken, id, unread);
    void request
      .then(() => {
        if (live.current && version === getAuthSessionVersion()) onActivity?.();
      })
      .catch(() => {
        if (live.current && version === getAuthSessionVersion())
          setActionError("Read status could not sync. Refresh to retry.");
      });
  }, [
    accessToken,
    currentUserId,
    id,
    kind,
    messages,
    onActivity,
    revoked,
    status,
    visible,
  ]);

  const lastId = messages.at(-1)?.id;
  useEffect(() => {
    if (nearBottom.current && viewport.current)
      viewport.current.scrollTop = viewport.current.scrollHeight;
  }, [lastId]);

  async function act(operation: () => Promise<void>) {
    if (lock.current || uncertain || revoked || !canSend || status !== "ready")
      return;
    lock.current = true;
    setBusy(true);
    setActionError(null);
    const version = getAuthSessionVersion();
    try {
      await operation();
      if (live.current && version === getAuthSessionVersion()) onActivity?.();
    } catch (cause) {
      if (live.current && version === getAuthSessionVersion()) {
        setActionError(getErrorMessage(cause));
        setUncertain(isUncertainWrite(cause));
      }
    } finally {
      lock.current = false;
      if (live.current && version === getAuthSessionVersion()) setBusy(false);
    }
  }
  function current(version: string | null) {
    return live.current && version === getAuthSessionVersion();
  }
  async function send(file?: File) {
    const body = draft.trim();
    if (!file && !body) return;
    if (file) {
      const invalid = validateChatAttachment(file);
      if (invalid) {
        setActionError(invalid);
        return;
      }
    }
    const version = getAuthSessionVersion();
    await act(async () => {
      stopTyping();
      const response = file
        ? await (kind === "direct"
            ? uploadChatAttachment(accessToken, id, file)
            : uploadTeamChatAttachment(accessToken, id, file))
        : await (kind === "direct"
            ? sendDirectMessage(accessToken, id, body)
            : sendTeamChatMessage(accessToken, id, body));
      if (!current(version)) return;
      nearBottom.current = true;
      upsert([response.data.message]);
      if (!file) setDraft("");
    });
  }
  async function remove(messageId: string) {
    const version = getAuthSessionVersion();
    await act(async () => {
      await (kind === "direct"
        ? deleteDirectMessage(accessToken, id, messageId)
        : deleteTeamChatMessage(accessToken, id, messageId));
      if (current(version)) erase(messageId);
    });
  }
  async function download(file: {
    id: string;
    downloadUrl: string;
    originalName: string;
  }) {
    if (downloadId) return;
    const version = getAuthSessionVersion();
    setDownloadId(file.id);
    try {
      await downloadApiBlob(file.downloadUrl, accessToken, file.originalName);
    } catch (cause) {
      if (current(version)) setActionError(getErrorMessage(cause));
    } finally {
      if (current(version)) setDownloadId(null);
    }
  }
  async function reload() {
    if (busy) return;
    readIds.current.clear();
    if (await refresh()) {
      setUncertain(false);
      setActionError(null);
    }
  }
  async function older() {
    if (loadingMore || !pageInfo?.nextCursor) return;
    const container = viewport.current;
    const height = container?.scrollHeight ?? 0;
    const top = container?.scrollTop ?? 0;
    nearBottom.current = false;
    if (await refresh(pageInfo.nextCursor))
      requestAnimationFrame(() => {
        if (container?.isConnected)
          container.scrollTop = top + container.scrollHeight - height;
      });
  }
  const peer =
    kind === "direct"
      ? messages.find((row) => row.sender.id !== currentUserId)?.sender
      : undefined;
  const title = name === "Conversation" && peer ? peer.name : name;
  return (
    <section className="flex min-h-136 min-w-0 flex-col bg-surface text-foreground">
      <header className="flex items-center gap-3 border-b border-border p-3 sm:p-4">
        {onBack ? (
          <Button
            variant="ghost"
            aria-label="Back to conversations"
            onClick={onBack}
          >
            <ArrowLeft className="size-5" />
          </Button>
        ) : null}
        {kind === "direct" ? (
          <UserAvatar
            name={title}
            avatarUrl={avatar ?? peer?.avatarUrl ?? null}
            size="sm"
          />
        ) : null}
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{title}</h3>
          <p className="text-xs text-muted">
            {!isConnected
              ? "Reconnecting to live updates…"
              : kind === "team"
                ? "Team conversation"
                : online
                  ? "Online"
                  : "Direct conversation"}
          </p>
        </div>
        <IconButton label="Refresh conversation" disabled={busy || revoked} onClick={() => void reload()}><RefreshCcw className="size-4" /></IconButton>
      </header>
      <div className="space-y-2 px-3 pt-3">
        {!canSend ? (
          <Feedback tone="neutral">
            This conversation is inactive. Messaging is unavailable.
          </Feedback>
        ) : null}
        <Feedback>{actionError || error}</Feedback>
        {uncertain ? (
          <Feedback tone="neutral">
            The change may already be saved. Refresh and review the messages
            before sending or deleting again.
          </Feedback>
        ) : null}
      </div>
      <div
        ref={viewport}
        className="max-h-[60dvh] min-h-80 flex-1 overflow-y-auto overscroll-contain bg-surface-muted/50 p-4 sm:p-6"
        onScroll={(event) => {
          const node = event.currentTarget;
          nearBottom.current =
            node.scrollHeight - node.scrollTop - node.clientHeight < 80;
        }}
        aria-label="Conversation messages"
        aria-busy={status === "loading" || loadingMore}
      >
        {revoked ? (
          <p className="text-sm text-muted">
            This conversation is no longer available.
          </p>
        ) : (
          <>
            {pageInfo?.hasNextPage ? (
              <div className="mb-4 text-center">
                <Button disabled={loadingMore} onClick={() => void older()}>
                  {loadingMore ? "Loading…" : "Load older messages"}
                </Button>
              </div>
            ) : null}
            {status === "loading" && !messages.length ? (
              <p role="status" className="py-12 text-center text-sm text-muted">
                Loading messages…
              </p>
            ) : !messages.length && status === "ready" ? (
              <p className="py-12 text-center text-sm text-muted">
                No messages yet. Start the conversation.
              </p>
            ) : null}
            <ol className="space-y-3">
              {messages.map((message) => {
                const mine = message.sender.id === currentUserId;
                return (
                  <li
                    key={message.id}
                    className={
                      "flex " + (mine ? "justify-end" : "justify-start")
                    }
                  >
                    <div
                      className={
                        "max-w-[90%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[75%] " +
                        (message.deletedAt
                          ? "bg-surface-muted text-muted"
                          : mine
                            ? "bg-primary text-on-primary"
                            : "border border-border bg-surface")
                      }
                    >
                      {kind === "team" && !mine ? (
                        <p className="mb-1 text-xs font-semibold">
                          {message.sender.name}
                        </p>
                      ) : null}
                      {message.deletedAt ? (
                        <p className="text-sm italic">
                          This message was deleted
                        </p>
                      ) : (
                        <>
                          {message.attachments.map((file) => (
                            <button
                              key={file.id}
                              type="button"
                              disabled={Boolean(downloadId)}
                              onClick={() => void download(file)}
                              className="my-1 flex max-w-full items-center gap-2 rounded-md border border-current/30 p-2 text-left text-sm disabled:opacity-60"
                            >
                              <FileText className="size-4 shrink-0" />
                              <span className="min-w-0">
                                <span className="block break-all">
                                  {file.originalName}
                                </span>
                                <span className="text-xs">
                                  {formatFileSize(file.sizeBytes)}
                                  {downloadId === file.id
                                    ? " · Downloading…"
                                    : ""}
                                </span>
                              </span>
                            </button>
                          ))}
                          {message.messageType === "FILE" &&
                          !message.attachments.length ? (
                            <p className="text-sm">Attachment removed</p>
                          ) : null}
                          {message.body ? (
                            <p className="whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]">
                              {message.body}
                            </p>
                          ) : null}
                        </>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
                        <time dateTime={message.createdAt}>
                          {new Date(message.createdAt).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </time>
                        {mine && !message.deletedAt ? <span role="img" aria-label={message.isRead ? "Read" : "Sent"} title={message.isRead ? "Read" : "Sent"}>{message.isRead ? <CheckCheck aria-hidden="true" className="size-3.5" /> : <Check aria-hidden="true" className="size-3.5" />}</span> : null}
                        {mine && !message.deletedAt ? (
<IconButton label={"Delete message from " + new Date(message.createdAt).toLocaleString()} inverse={mine} danger={!mine} className="size-8 min-h-8" disabled={busy || uncertain} onClick={() => void remove(message.id)}><Trash2 aria-hidden="true" className="size-3.5" /></IconButton>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
            {typingUsers.length ? (
              <p role="status" className="mt-3 text-sm text-muted">
                {typingUsers
                  .map(
                    (userId) =>
                      messages.find((row) => row.sender.id === userId)?.sender
                        .name ?? "Someone",
                  )
                  .join(", ")}{" "}
                {typingUsers.length === 1 ? "is" : "are"} typing…
              </p>
            ) : null}
          </>
        )}
      </div>
      <form
        className="flex flex-wrap gap-2 border-t border-border p-3 sm:p-4"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <label className="sr-only" htmlFor={"message-" + kind + "-" + id}>
          Message
        </label>
        <input
          id={"message-" + kind + "-" + id}
          className="workspace-field min-w-0 flex-1"
          disabled={
            busy || uncertain || revoked || !canSend || status !== "ready"
          }
          maxLength={2000}
          placeholder="Type a message…"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            if (!event.target.value.trim()) {
              stopTyping();
              return;
            }
            if (!typing.current) {
              typing.current = true;
              emitTyping(id, kind, true);
            }
            clearTimeout(typingTimer.current);
            typingTimer.current = setTimeout(stopTyping, 2000);
          }}
        />
        <input
          ref={fileInput}
          className="sr-only"
          tabIndex={-1}
          aria-label="Choose chat attachment"
          type="file"
          accept={CHAT_ATTACHMENT_ACCEPT}
          disabled={
            busy || uncertain || revoked || !canSend || status !== "ready"
          }
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void send(file);
          }}
        />
        <Button
          aria-label="Attach a file up to 10 MB"
          disabled={
            busy || uncertain || revoked || !canSend || status !== "ready"
          }
          onClick={() => fileInput.current?.click()}
        >
          <Paperclip className="size-4" />
        </Button>
        <Button
          variant="primary"
          type="submit"
          aria-label={busy ? "Sending message" : "Send message"}
          disabled={
            busy ||
            uncertain ||
            revoked ||
            !canSend ||
            status !== "ready" ||
            !draft.trim()
          }
        >
          <SendHorizontal className="size-4" />
        </Button>
      </form>
    </section>
  );
}
