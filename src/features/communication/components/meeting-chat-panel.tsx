"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Send,
  MessageSquare,
  X,
  Pencil,
  Trash2,
  Reply,
  Paperclip,
  CheckCheck,
} from "lucide-react";
import {
  CHAT_ATTACHMENT_ACCEPT,
  validateChatAttachment,
} from "@/features/chat/helpers/chat-attachment.helper";
import { MeetingMessageAttachment } from "./meeting-message-attachment";
import { mergeMeetingMessages } from "../helpers/meeting-message.helper";
import type {
  MeetingMessage,
  MeetingChatPage as ChatPage,
} from "../types/meeting-chat.type";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { useSession } from "@/features/auth/providers/session-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  communicationRequest,
  uploadMeetingAttachment,
} from "../api/communication.api";
import { useCommunication } from "../providers/communication-provider";
import type { SessionSnapshot } from "../types/communication.type";
export function MeetingChatPanel({ snapshot }: { snapshot: SessionSnapshot }) {
  const { getRequestToken, currentUser } = useSession();
  const { version, chatVersion } = useCommunication();
  const [open, setOpen] = useState(true);
  const [messages, setMessages] = useState<MeetingMessage[]>([]);
  const loadedMessages = useRef<MeetingMessage[]>([]);
  useEffect(() => {
    loadedMessages.current = messages;
  }, [messages]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [readOnly, setReadOnly] = useState(true);
  const [body, setBody] = useState("");
  const [editing, setEditing] = useState<MeetingMessage | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const pending = useRef<{
    signature: string;
    file: File | null;
    key: string;
  } | null>(null);
  const [reply, setReply] = useState<MeetingMessage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [typing, setTyping] = useState<ChatPage["typing"]>([]);
  const [foreground, setForeground] = useState(true);
  const lastRead = useRef<string | null>(null);
  const history = useRef<HTMLOListElement>(null);
  const [atBottom, setAtBottom] = useState(true);
  const sticking = useRef(true);
  const anchor = useRef<{ height: number; top: number } | null>(null);
  const lastTyping = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const visible = () => setForeground(document.visibilityState === "visible");
    visible();
    document.addEventListener("visibilitychange", visible);
    return () => document.removeEventListener("visibilitychange", visible);
  }, []);
  useEffect(
    () => () => {
      if (!lastTyping.current) return;
      try {
        void communicationRequest(
          getRequestToken(),
          `/sessions/${snapshot.id}/messages/activity`,
          { action: "typing", active: false },
        ).catch(() => undefined);
      } catch {
        /* The owning login may already be cleared. */
      }
    },
    [getRequestToken, snapshot.id],
  );
  const expanded = useRef(false);
  const [tick, setTick] = useState(Date.now);
  const allowed =
    snapshot.self?.status !== "KICKED" &&
    snapshot.participants.some(
      (p) => p.userId === currentUser.id && p.joinedAt,
    );
  useEffect(() => {
    if (!allowed || !open) return;
    const controller = new AbortController();
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const page = await communicationRequest<ChatPage>(
          getRequestToken(),
          `/sessions/${snapshot.id}/messages`,
          undefined,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          /* Refresh every loaded page, including old tombstones/quotes/receipts, in bounded requests. */
          const fresh = [...page.messages];
          const latest = new Set(fresh.map((m) => m.id));
          const olderIds = loadedMessages.current
            .filter((m) => !latest.has(m.id))
            .map((m) => m.id);
          for (let offset = 0; offset < olderIds.length; offset += 100) {
            const older = await communicationRequest<ChatPage>(
              getRequestToken(),
              `/sessions/${snapshot.id}/messages/sync`,
              { ids: olderIds.slice(offset, offset + 100) },
              controller.signal,
            );
            fresh.push(...older.messages);
          }
          if (controller.signal.aborted) return;
          setMessages((old) => mergeMeetingMessages(old, fresh));
          if (!expanded.current) setCursor(page.nextCursor);
          setReadOnly(page.readOnly);
          setTyping(page.typing);
          setError(null);
          setTick(Date.now());
        }
      } catch (e) {
        if (!controller.signal.aborted) {
          setMessages([]);
          expanded.current = false;
          setCursor(null);
          setReadOnly(true);
          setError(getErrorMessage(e));
        }
      } finally {
        loading = false;
      }
    }
    void load();
    const timer = window.setInterval(() => void load(), 5000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [
    getRequestToken,
    snapshot.id,
    allowed,
    open,
    version,
    chatVersion,
    foreground,
  ]);
  useLayoutEffect(() => {
    const list = history.current;
    if (!list) return;
    if (anchor.current) {
      list.scrollTop =
        list.scrollHeight - anchor.current.height + anchor.current.top;
      anchor.current = null;
    } else if (sticking.current) list.scrollTop = list.scrollHeight;
  }, [messages, open]);
  useEffect(() => {
    const newest = messages.at(-1);
    if (
      !allowed ||
      !open ||
      !foreground ||
      !atBottom ||
      !newest ||
      lastRead.current === newest.id
    )
      return;
    const controller = new AbortController();
    void communicationRequest(
      getRequestToken(),
      `/sessions/${snapshot.id}/messages/activity`,
      { action: "read", messageId: newest.id },
      controller.signal,
    )
      .then(() => {
        if (!controller.signal.aborted) lastRead.current = newest.id;
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [
    messages,
    allowed,
    open,
    foreground,
    atBottom,
    getRequestToken,
    snapshot.id,
  ]);
  if (!allowed) return null;
  function pulse(active: boolean) {
    if (readOnly) return;
    const now = Date.now();
    if (active && now - lastTyping.current < 3000) return;
    if (!active && !lastTyping.current) return;
    lastTyping.current = active ? now : 0;
    void communicationRequest(
      getRequestToken(),
      `/sessions/${snapshot.id}/messages/activity`,
      { action: "typing", active },
    ).catch(() => undefined);
  }
  function canModerate(authorId: string) {
    if (snapshot.kind === "DIRECT") return false;
    const target = snapshot.participants.find((p) => p.userId === authorId);
    return (
      !!target &&
      target.role !== "ORGANIZER" &&
      (snapshot.self?.role === "ORGANIZER" ||
        (snapshot.self?.role === "CO_ORGANIZER" &&
          target.role !== "CO_ORGANIZER"))
    );
  }
  async function more() {
    if (!cursor || lock.current) return;
    if (history.current)
      anchor.current = {
        height: history.current.scrollHeight,
        top: history.current.scrollTop,
      };
    lock.current = true;
    setBusy(true);
    try {
      const page = await communicationRequest<ChatPage>(
        getRequestToken(),
        `/sessions/${snapshot.id}/messages?after=${cursor}`,
      );
      expanded.current = true;
      setMessages((old) => mergeMeetingMessages(old, page.messages));
      setCursor(page.nextCursor);
    } catch (e) {
      anchor.current = null;
      setError(getErrorMessage(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function submit() {
    const text = body.trim();
    if (lock.current || readOnly || (!text && !file)) return;
    if (reply && messages.find((m) => m.id === reply.id)?.deletedAt) {
      setError("The quoted message was deleted. Cancel this reply.");
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      if (editing) {
        await communicationRequest(
          getRequestToken(),
          `/sessions/${snapshot.id}/messages/${editing.id}`,
          { action: "edit", body: text, version: editing.version },
        );
      } else {
        const signature = JSON.stringify({ body: text, replyToId: reply?.id });
        if (
          pending.current?.signature !== signature ||
          pending.current.file !== file
        )
          pending.current = { signature, file, key: crypto.randomUUID() };
        if (file)
          await uploadMeetingAttachment(getRequestToken(), snapshot.id, {
            file,
            body: text,
            requestKey: pending.current.key,
            ...(reply ? { replyToId: reply.id } : {}),
          });
        else
          await communicationRequest(
            getRequestToken(),
            `/sessions/${snapshot.id}/messages`,
            {
              body: text,
              requestKey: pending.current.key,
              ...(reply ? { replyToId: reply.id } : {}),
            },
          );
        pending.current = null;
      }
      setBody("");
      setEditing(null);
      setReply(null);
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      pulse(false);
      setError(null);
      const page = await communicationRequest<ChatPage>(
        getRequestToken(),
        `/sessions/${snapshot.id}/messages`,
      );
      setMessages((old) => mergeMeetingMessages(old, page.messages));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  async function remove(message: MeetingMessage) {
    if (
      lock.current ||
      readOnly ||
      !window.confirm("Delete this meeting message?")
    )
      return;
    lock.current = true;
    setBusy(true);
    try {
      await communicationRequest(
        getRequestToken(),
        `/sessions/${snapshot.id}/messages/${message.id}`,
        { action: "delete", version: message.version },
      );
      setMessages((old) =>
        old.map((m) =>
          m.id === message.id
            ? {
                ...m,
                body: "",
                deletedAt: new Date().toISOString(),
                version: m.version + 1,
              }
            : m,
        ),
      );
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  return (
    <section className="workspace-panel min-w-0 space-y-3 p-4">
      <header className="flex items-center justify-between">
        <h2 className="flex gap-2 font-semibold">
          <MessageSquare className="size-4" />
          Meeting chat
        </h2>
        <IconButton
          label={open ? "Hide meeting chat" : "Show meeting chat"}
          onClick={() => {
            if (!open) {
              sticking.current = true;
              setAtBottom(true);
            }
            setOpen((v) => !v);
          }}
        >
          {open ? (
            <X className="size-4" />
          ) : (
            <MessageSquare className="size-4" />
          )}
        </IconButton>
      </header>
      {open && (
        <>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          {cursor && (
            <Button disabled={busy} onClick={() => void more()}>
              Older messages
            </Button>
          )}
          <ol
            ref={history}
            onScroll={(event) => {
              const list = event.currentTarget;
              sticking.current =
                list.scrollHeight - list.scrollTop - list.clientHeight < 48;
              setAtBottom(sticking.current);
            }}
            aria-label="Meeting messages"
            className="max-h-96 space-y-3 overflow-y-auto"
          >
            {messages.map((m) => (
              <li
                key={m.id}
                className="rounded-ui bg-surface-muted p-3 text-sm"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-semibold">
                    {m.authorId === currentUser.id
                      ? "You"
                      : m.author?.name || "Participant"}
                  </span>
                  <time className="text-xs text-muted" dateTime={m.createdAt}>
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {m.editedAt ? " · edited" : ""}
                  </time>
                </div>
                {!m.deletedAt && m.replyTo && (
                  <blockquote className="my-2 rounded-ui border-l-2 border-primary bg-surface p-2 text-xs">
                    <p className="font-semibold">{m.replyTo.authorName}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-muted">
                      {m.replyTo.deleted
                        ? "Message deleted"
                        : m.replyTo.body || "Attachment"}
                    </p>
                  </blockquote>
                )}
                <p className="mt-1 whitespace-pre-wrap break-words">
                  {m.deletedAt ? "Message deleted" : m.body}
                </p>
                {!m.deletedAt && m.attachment && (
                  <MeetingMessageAttachment
                    sessionId={snapshot.id}
                    messageId={m.id}
                    file={m.attachment}
                  />
                )}
                {m.authorId === currentUser.id && !m.deletedAt && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                    <CheckCheck className="size-3.5" />
                    {m.readCount ? `Read by ${m.readCount}` : "Sent"}
                  </p>
                )}
                {!m.deletedAt && !readOnly && (
                  <div className="mt-2 flex gap-1">
                    <IconButton
                      label="Reply to meeting message"
                      disabled={busy || !!editing}
                      onClick={() => setReply(m)}
                    >
                      <Reply className="size-3.5" />
                    </IconButton>
                    {m.authorId === currentUser.id &&
                      Date.parse(m.createdAt) + 300000 > tick && (
                        <IconButton
                          label="Edit meeting message"
                          disabled={busy || !!file}
                          onClick={() => {
                            setEditing(m);
                            setBody(m.body);
                            setReply(null);
                          }}
                        >
                          <Pencil className="size-3.5" />
                        </IconButton>
                      )}
                    {(m.authorId === currentUser.id ||
                      canModerate(m.authorId)) && (
                      <IconButton
                        danger
                        label="Delete meeting message"
                        disabled={busy}
                        onClick={() => void remove(m)}
                      >
                        <Trash2 className="size-3.5" />
                      </IconButton>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ol>
          {!atBottom && (
            <Button
              onClick={() => {
                sticking.current = true;
                setAtBottom(true);
                if (history.current)
                  history.current.scrollTop = history.current.scrollHeight;
              }}
            >
              Latest messages
            </Button>
          )}
          {!messages.length && !error && (
            <p className="text-sm text-muted">
              Messages are visible to meeting participants.
            </p>
          )}
          <p
            role="status"
            aria-live="polite"
            className="min-h-5 text-xs text-primary"
          >
            {typing.length
              ? typing.map((u) => u.name).join(", ") +
                (typing.length === 1 ? " is typing…" : " are typing…")
              : ""}
          </p>
          {readOnly || snapshot.endedAt ? (
            <p className="text-sm text-muted">
              Chat history is read-only. Sending requires an active meeting
              connection.
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
              className="space-y-2"
            >
              {reply && (
                <div className="flex items-start gap-2 rounded-ui border-l-2 border-primary bg-primary-soft p-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      Replying to {reply.author?.name || "Participant"}
                    </p>
                    <p className="truncate text-muted">
                      {reply.body || "Attachment"}
                    </p>
                  </div>
                  <IconButton
                    label="Cancel meeting reply"
                    onClick={() => setReply(null)}
                  >
                    <X className="size-3.5" />
                  </IconButton>
                </div>
              )}
              {file && (
                <div className="flex items-center gap-2 rounded-ui border border-border p-2 text-xs">
                  <Paperclip className="size-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{file.name}</span>
                  <IconButton
                    label="Remove selected meeting file"
                    disabled={busy}
                    onClick={() => {
                      setFile(null);
                      if (fileInput.current) fileInput.current.value = "";
                    }}
                  >
                    <X className="size-3.5" />
                  </IconButton>
                </div>
              )}
              {editing && (
                <div className="flex justify-between text-xs">
                  <span>Editing your message</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(null);
                      setBody("");
                    }}
                  >
                    Cancel
                  </button>
                </div>
              )}
              <label
                className="sr-only"
                htmlFor={"meeting-message-" + snapshot.id}
              >
                Message
              </label>
              <textarea
                id={"meeting-message-" + snapshot.id}
                className="workspace-field w-full resize-y"
                rows={2}
                maxLength={4000}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  pulse(!!e.target.value.trim());
                }}
                onBlur={() => pulse(false)}
                disabled={busy}
              />
              <div className="flex items-center justify-between gap-2">
                <input
                  ref={fileInput}
                  type="file"
                  accept={CHAT_ATTACHMENT_ACCEPT}
                  className="sr-only"
                  tabIndex={-1}
                  aria-label="Meeting file"
                  disabled={busy || !!editing}
                  onChange={(e) => {
                    const chosen = e.target.files?.[0];
                    if (!chosen) return;
                    const issue = validateChatAttachment(chosen);
                    if (issue) {
                      setError(issue);
                      e.target.value = "";
                      return;
                    }
                    setError(null);
                    setFile(chosen);
                  }}
                />
                <IconButton
                  label="Attach meeting file"
                  disabled={busy || !!editing}
                  onClick={() => fileInput.current?.click()}
                >
                  <Paperclip className="size-4" />
                </IconButton>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={busy || (!body.trim() && !file)}
                >
                  <Send className="size-4" />
                  {editing ? "Save edit" : "Send"}
                </Button>
              </div>
            </form>
          )}
        </>
      )}
    </section>
  );
}
