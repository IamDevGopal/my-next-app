"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Reply,
  Pencil,
  X,
  ArrowLeft,
  Check,
  CheckCheck,
  FileText,
  Paperclip,
  RefreshCcw,
  SendHorizontal,
  Trash2,
} from "lucide-react";
import { useConfirm } from "@/components/ui/confirmation-provider";
import type { ConversationMessage } from "../helpers/merge-messages.helper";
import { IconButton } from "@/components/ui/icon-button";
import { WorkspaceExpandButton } from "@/components/ui/expandable-workspace";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { EmptyState } from "@/components/ui/empty-state";
import { UserAvatar } from "@/features/users/components/user-avatar";
import { getPublicUser } from "@/features/users/api/users.api";
import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { downloadWorkspaceBlob } from "@/features/workspaces/api/workspace-request";
import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { isUncertainWrite } from "@/lib/http/request-deadline";
import { formatFileSize } from "@/lib/format-file-size";
import {
  deleteDirectMessage,
  editDirectMessage,
  listDirectMessages,
  markChatRead,
  sendDirectMessage,
  uploadChatAttachment,
} from "../api/chat.api";
import {
  deleteTeamChatMessage,
  editTeamChatMessage,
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
import { ConversationCallButton } from "@/features/communication/components/conversation-call-button";

export interface ConversationPanelProps {
  kind: "direct" | "team";
  id: string;
  accessToken: string;
  currentUserId: string;
  name: string;
  avatar?: string | null;
  participantId?: string;
  online?: boolean;
  canSend?: boolean;
  canModerate?: boolean;
  onActivity?: () => void;
  onBack?: () => void;
  expanded?: boolean;
  onToggleExpanded?: () => void;
}

export function ConversationPanel({
  kind,
  id,
  accessToken,
  currentUserId,
  name,
  avatar,
  participantId,
  online,
  onBack,
  canSend: conversationActive = true,
  canModerate = false,
  onActivity,
  expanded = false,
  onToggleExpanded,
}: ConversationPanelProps) {
  const confirm = useConfirm();
  const [reply, setReply] = useState<ConversationMessage | null>(null);
  const [editing, setEditing] = useState<ConversationMessage | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const olderLock = useRef(false);
  const previousScrollTop = useRef(0);
  const composer = useRef<HTMLInputElement>(null);
  const canWrite = useWorkspace().role !== "WORKSPACE_VIEWER";
  const canSend = canWrite && conversationActive;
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
  const [typingNames, setTypingNames] = useState<Record<string, string>>({});
  const knownTypingNames = useRef(
    new Map<string, { name: string | null; expiresAt: number }>(),
  );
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
  const historyContent = useRef<HTMLOListElement>(null);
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
      onMessageUpdated: (event) => {
        if (!revoked && event.chatId === id) {
          upsert([event.message]);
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
        if (revoked || event.chatId !== id || event.userId === currentUserId)
          return;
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
  const unresolvedTypists = typingUsers
    .slice(0, 3)
    .filter(
      (userId) => !messages.some((message) => message.sender.id === userId),
    )
    .join(",");
  useEffect(() => {
    if (kind !== "team" || revoked || !visible || !unresolvedTypists) return;
    const controller = new AbortController();
    const version = getAuthSessionVersion();
    const current = () =>
      !controller.signal.aborted && version === getAuthSessionVersion();
    /* Resolve only the visible typists through the existing workspace-scoped public profile API. */
    const missing = unresolvedTypists
      .split(",")
      .filter(
        (userId) =>
          (knownTypingNames.current.get(userId)?.expiresAt ?? 0) <= Date.now(),
      );
    function remember(userId: string, name: string | null) {
      knownTypingNames.current.set(userId, {
        name,
        expiresAt: Date.now() + (name ? 300_000 : 30_000),
      });
      if (knownTypingNames.current.size > 100) {
        const oldest = knownTypingNames.current.keys().next().value;
        if (oldest) knownTypingNames.current.delete(oldest);
      }
      setTypingNames(
        Object.fromEntries(
          [...knownTypingNames.current].flatMap(([id, entry]) =>
            entry.name ? [[id, entry.name]] : [],
          ),
        ),
      );
    }
    void Promise.all(
      missing.map(async (userId) => {
        try {
          const response = await getPublicUser(
            accessToken,
            userId,
            controller.signal,
          );
          if (current()) remember(userId, response.data.user.name);
        } catch {
          /* Cache failures briefly so typing pulses cannot repeatedly hit a denied profile. */
          if (current()) remember(userId, null);
        }
      }),
    );
    return () => controller.abort();
  }, [accessToken, kind, revoked, unresolvedTypists, visible]);
  useEffect(() => {
    const node = viewport.current;
    const content = historyContent.current;
    if (!node || !content) return;
    const observer = new ResizeObserver(() => {
      if (nearBottom.current) node.scrollTop = node.scrollHeight;
    });
    observer.observe(node);
    observer.observe(content);
    return () => observer.disconnect();
  }, [status, revoked]);
  useEffect(() => {
    if (nearBottom.current && viewport.current)
      viewport.current.scrollTop = viewport.current.scrollHeight;
  }, [lastId]);

  async function act(operation: () => Promise<void>, allowed = canSend) {
    if (lock.current || uncertain || revoked || !allowed || status !== "ready")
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
    if (
      reply &&
      messages.find((message) => message.id === reply.id)?.deletedAt
    ) {
      setActionError(
        "The original message was deleted. Cancel this reply and try again.",
      );
      return;
    }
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
            ? sendDirectMessage(accessToken, id, body, reply?.id)
            : sendTeamChatMessage(accessToken, id, body, reply?.id));
      if (!current(version)) return;
      nearBottom.current = true;
      upsert([response.data.message]);
      if (!file) {
        setDraft("");
        setReply(null);
      }
    });
  }
  async function remove(messageId: string) {
    const message = messages.find((row) => row.id === messageId);
    const allowed = Boolean(
      canWrite &&
      message &&
      !message.deletedAt &&
      (message.sender.id === currentUserId || (kind === "team" && canModerate)),
    );
    if (!allowed) return;
    if (
      !(await confirm({
        title: "Delete message?",
        description:
          "The message will be removed for everyone in this conversation. This cannot be undone.",
        confirmLabel: "Delete message",
      }))
    )
      return;
    const version = getAuthSessionVersion();
    await act(async () => {
      await (kind === "direct"
        ? deleteDirectMessage(accessToken, id, messageId)
        : deleteTeamChatMessage(accessToken, id, messageId));
      if (current(version)) erase(messageId);
    }, allowed);
  }
  function editable(message: ConversationMessage) {
    return (
      canSend &&
      message.sender.id === currentUserId &&
      message.messageType === "TEXT" &&
      !message.deletedAt &&
      now > 0 &&
      now < Date.parse(message.editDeadline)
    );
  }
  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    const latest = messages.find((row) => row.id === editing.id);
    if (
      !latest ||
      !editable(latest) ||
      Date.now() >= Date.parse(latest.editDeadline)
    ) {
      setActionError(
        "The message is no longer editable. The five-minute window may have expired.",
      );
      return;
    }
    const body = editDraft.trim();
    if (!body || body.length > 2000) return;
    if (latest.editedAt !== editing.editedAt) {
      setActionError(
        "This message changed elsewhere. Copy your draft, cancel editing and reopen the current message.",
      );
      return;
    }
    const version = getAuthSessionVersion();
    await act(async () => {
      const response = await (
        kind === "direct" ? editDirectMessage : editTeamChatMessage
      )(accessToken, id, editing.id, body, editing.editedAt);
      if (!current(version)) return;
      upsert([response.data.message]);
      setEditing(null);
      setEditDraft("");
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
      await downloadWorkspaceBlob(
        `/files/${file.id}/download`,
        accessToken,
        file.originalName,
      );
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
    if (olderLock.current || loadingMore || !pageInfo?.nextCursor) return;
    olderLock.current = true;
    const container = viewport.current;
    const height = container?.scrollHeight ?? 0;
    const top = container?.scrollTop ?? 0;
    nearBottom.current = false;
    const loaded = await refresh(pageInfo.nextCursor);
    if (loaded)
      requestAnimationFrame(() => {
        if (container?.isConnected)
          container.scrollTop = top + container.scrollHeight - height;
        olderLock.current = false;
      });
    else olderLock.current = false;
  }
  const peer =
    kind === "direct"
      ? messages.find((row) => row.sender.id !== currentUserId)?.sender
      : undefined;
  const title = name === "Conversation" && peer ? peer.name : name;
  const editChanged = Boolean(
    editing &&
    (messages.find((message) => message.id === editing.id) ?? editing)
      .editedAt !== editing.editedAt,
  );
  return (
    <section className="conversation-panel flex min-h-0 min-w-0 flex-col overflow-hidden rounded-ui border border-border bg-surface text-foreground">
      <header className="flex shrink-0 items-center gap-3 border-b border-border p-3">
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
        <ConversationCallButton
          kind={kind}
          id={id}
          name={title}
          participantId={participantId}
          disabled={revoked || !conversationActive}
        />
        <IconButton
          label="Refresh conversation"
          disabled={busy || revoked}
          onClick={() => void reload()}
        >
          <RefreshCcw className="size-4" />
        </IconButton>
        {onToggleExpanded && (
          <WorkspaceExpandButton
            expanded={expanded}
            onToggle={onToggleExpanded}
          />
        )}
      </header>
      <div className="max-h-28 shrink-0 space-y-2 overflow-y-auto px-3">
        {!canSend ? (
          <Feedback tone="neutral">
            {canWrite
              ? "This conversation is inactive. Messaging is unavailable."
              : "Your workspace role allows you to read this conversation."}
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
        className="min-h-0 flex-1 overflow-y-auto overscroll-auto bg-surface-muted/80 p-3 sm:p-4 [background-image:radial-gradient(var(--border)_1px,transparent_1px)] [background-size:18px_18px]"
        tabIndex={0}
        role="region"
        onScroll={(event) => {
          const node = event.currentTarget;
          const scrollingUp = node.scrollTop < previousScrollTop.current;
          previousScrollTop.current = node.scrollTop;
          if (
            event.isTrusted &&
            scrollingUp &&
            node.scrollTop < 60 &&
            status === "ready" &&
            !error
          )
            void older();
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
              <EmptyState
                title="No messages yet"
                description={
                  canSend
                    ? "Send a message to start the conversation."
                    : "Messages in this conversation will appear here."
                }
              />
            ) : null}
            <ol ref={historyContent} className="space-y-1.5">
              {messages.map((message, index) => {
                const mine = message.sender.id === currentUserId;
                return (
                  <li
                    key={message.id}
                    id={"chat-message-" + message.id}
                    className="scroll-mt-4"
                  >
                    {(!index ||
                      new Date(messages[index - 1].createdAt).toDateString() !==
                        new Date(message.createdAt).toDateString()) && (
                      <div className="my-3 text-center">
                        <span className="rounded-full bg-surface px-3 py-1 text-[11px] text-muted shadow-sm">
                          {new Date(message.createdAt).toLocaleDateString([], {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    )}
                    <div
                      className={
                        "flex " + (mine ? "justify-end" : "justify-start")
                      }
                    >
                      <div
                        className={
                          "group max-w-[90%] rounded-ui px-3 py-2 shadow-sm sm:max-w-[75%] " +
                          (message.deletedAt
                            ? "bg-surface-muted text-muted"
                            : mine
                              ? "bg-primary-soft text-foreground"
                              : "border border-border bg-surface")
                        }
                      >
                        {kind === "team" && !mine ? (
                          <p className="mb-1 text-xs font-semibold">
                            {message.sender.name}
                          </p>
                        ) : null}
                        {!message.deletedAt && message.replyTo && (
                          <div className="mb-1.5 rounded-ui border-l-2 border-primary bg-primary/5 px-2 py-1.5 text-xs">
                            <p className="font-semibold text-primary">
                              {message.replyTo.sender.name}
                            </p>
                            <p className="line-clamp-2 break-words text-muted">
                              {message.replyTo.deletedAt
                                ? "This message was deleted"
                                : message.replyTo.body || "Attachment"}
                            </p>
                          </div>
                        )}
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
                                className="my-1 flex max-w-full items-center gap-2 rounded-ui border border-current/30 p-2 text-left text-sm disabled:opacity-60"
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
                        <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] leading-4 text-muted">
                          <time dateTime={message.createdAt}>
                            {new Date(message.createdAt).toLocaleString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </time>
                          {message.editedAt && !message.deletedAt && (
                            <span>Edited</span>
                          )}
                          {canWrite && mine && !message.deletedAt ? (
                            <span
                              role="img"
                              aria-label={message.isRead ? "Read" : "Sent"}
                              data-tooltip={message.isRead ? "Read" : "Sent"}
                            >
                              {message.isRead ? (
                                <CheckCheck
                                  aria-hidden="true"
                                  className="size-3.5"
                                />
                              ) : (
                                <Check
                                  aria-hidden="true"
                                  className="size-3.5"
                                />
                              )}
                            </span>
                          ) : null}
                          {canSend && !message.deletedAt && (
                            <IconButton
                              label={"Reply to " + message.sender.name}
                              className="size-6! min-h-6! bg-transparent!"
                              disabled={busy || uncertain || revoked}
                              onClick={() => {
                                setReply(message);
                                composer.current?.focus();
                              }}
                            >
                              <Reply className="size-3.5" />
                            </IconButton>
                          )}
                          {editable(message) && (
                            <IconButton
                              label="Edit message"
                              className="size-6! min-h-6! bg-transparent!"
                              disabled={busy || uncertain || revoked}
                              onClick={() => {
                                setEditing(message);
                                setEditDraft(message.body ?? "");
                                stopTyping();
                              }}
                            >
                              <Pencil aria-hidden="true" className="size-3.5" />
                            </IconButton>
                          )}
                          {canWrite &&
                          (mine || (kind === "team" && canModerate)) &&
                          !message.deletedAt ? (
                            <IconButton
                              label={
                                "Delete message from " +
                                new Date(message.createdAt).toLocaleString()
                              }
                              danger
                              className="size-6! min-h-6! border-transparent! bg-transparent!"
                              disabled={busy || uncertain || revoked}
                              onClick={() => void remove(message.id)}
                            >
                              <Trash2 aria-hidden="true" className="size-3.5" />
                            </IconButton>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </div>
      <div
        className="flex min-h-8 shrink-0 items-center border-t border-border bg-surface px-3 py-1 text-xs leading-5 text-primary"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {!revoked && typingUsers.length > 0 && (
          <span className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="size-1.5 shrink-0 animate-pulse rounded-full bg-primary"
            />
            <span className="line-clamp-2 break-words">
              {typingUsers
                .slice(0, 3)
                .map(
                  (userId) =>
                    (kind === "direct" && userId === participantId
                      ? name
                      : undefined) ??
                    messages.find((row) => row.sender.id === userId)?.sender
                      .name ??
                    typingNames[userId] ??
                    (kind === "direct" ? "Your contact" : "A team member"),
                )
                .join(", ")}
              {typingUsers.length > 3
                ? ` and ${typingUsers.length - 3} others`
                : ""}{" "}
              {typingUsers.length === 1 ? "is" : "are"} typing…
            </span>
          </span>
        )}
      </div>
      {editing && (
        <form
          onSubmit={(event) => void saveEdit(event)}
          className="space-y-2 border-t border-border p-3"
        >
          <label className="block text-sm font-semibold">
            Edit message · available for five minutes after sending
            <textarea
              autoFocus
              className="workspace-field mt-2"
              maxLength={2000}
              required
              value={editDraft}
              onChange={(event) => setEditDraft(event.target.value)}
              disabled={busy || uncertain}
            />
          </label>
          {editChanged && (
            <p role="status" className="text-sm text-muted">
              This message changed elsewhere. Copy your draft, cancel editing
              and reopen the current message.
            </p>
          )}
          {!editable(
            messages.find((row) => row.id === editing.id) ?? editing,
          ) && (
            <p role="status" className="text-sm text-muted">
              This message is no longer editable. Your draft is preserved for
              copying.
            </p>
          )}
          <div className="flex gap-2">
            <Button
              type="submit"
              disabled={
                busy ||
                uncertain ||
                revoked ||
                editChanged ||
                !editable(
                  messages.find((row) => row.id === editing.id) ?? editing,
                ) ||
                !editDraft.trim()
              }
            >
              Save edit
            </Button>
            <Button disabled={busy} onClick={() => setEditing(null)}>
              Cancel edit
            </Button>
          </div>
        </form>
      )}
      {reply && (
        <div className="flex shrink-0 items-center gap-2 border-t border-border bg-primary-soft px-3 py-2">
          <div className="min-w-0 flex-1 border-l-2 border-primary pl-2">
            <p className="text-xs font-semibold text-primary">
              Replying to {reply.sender.name}
            </p>
            <p className="line-clamp-2 text-xs text-muted">
              {messages.find((message) => message.id === reply.id)?.deletedAt
                ? "This message was deleted. Choose another message."
                : (messages.find((message) => message.id === reply.id) ?? reply)
                    .body || "Attachment"}
            </p>
          </div>
          <IconButton label="Cancel reply" onClick={() => setReply(null)}>
            <X className="size-4" />
          </IconButton>
        </div>
      )}
      <form
        className="flex shrink-0 flex-wrap gap-2 border-t border-border p-3"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <label className="sr-only" htmlFor={"message-" + kind + "-" + id}>
          Message
        </label>
        <input
          ref={composer}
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
          onClick={() => {
            if (reply) {
              setActionError(
                "Send or cancel your text reply before attaching a file.",
              );
              return;
            }
            fileInput.current?.click();
          }}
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
