"use client";
import { useConfirm } from "@/components/ui/confirmation-provider";
import { Check, X, RefreshCcw } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

import { SearchButton } from "@/components/ui/search-button";

import { IconButton } from "@/components/ui/icon-button";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { searchUsers } from "@/features/users/api/users.api";
import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";
import { UserAvatar } from "@/features/users/components/user-avatar";
import type { PublicUserData } from "@/features/users/types/user.type";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  acceptChatRequest,
  cancelChatRequest,
  listChatRequests,
  rejectChatRequest,
  sendChatRequest,
} from "../api/chat.api";
import { useChatSocket } from "../hooks/use-chat-socket";
import type { ChatRequestData, PageInfoData } from "../types/chat.type";

type Direction = "sent" | "received";
type RequestPage = { requests: ChatRequestData[]; pageInfo?: PageInfoData };
export function ChatRequestPanel({
  accessToken,
  onChatCreated,
}: {
  accessToken: string;
  onError: (error: string | null) => void;
  onChatCreated: (userId: string) => void;
}) {
  const confirm = useConfirm();
  const [pages, setPages] = useState<Record<Direction, RequestPage>>({
    sent: { requests: [] },
    received: { requests: [] },
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reliable, setReliable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<PublicUserData[]>([]);
  const [selectedUser, setSelectedUser] = useState<PublicUserData | null>(null);
  const canStartRequest = useWorkspace().role !== "WORKSPACE_VIEWER";
  const [message, setMessage] = useState("");
  const [searching, setSearching] = useState(false);
  const live = useRef(false);
  const lock = useRef(false);
  const sequence = useRef(0);
  const abort = useRef<AbortController | null>(null);
  const searchAbort = useRef<AbortController | null>(null);
  const parent = useRef(onChatCreated);
  useEffect(() => {
    parent.current = onChatCreated;
  }, [onChatCreated]);
  const load = useCallback(
    async (direction?: Direction, cursor?: string) => {
      const request = ++sequence.current;
      const version = getAuthSessionVersion();
      abort.current?.abort();
      const controller = new AbortController();
      abort.current = controller;
      const current = () =>
        live.current &&
        !controller.signal.aborted &&
        request === sequence.current &&
        version === getAuthSessionVersion();
      setLoading(true);
      try {
        const directions: Direction[] = direction
          ? [direction]
          : ["sent", "received"];
        const responses = await Promise.all(
          directions.map((value) =>
            listChatRequests(
              accessToken,
              { direction: value, status: "PENDING", limit: 20, cursor },
              controller.signal,
            ),
          ),
        );
        if (!current()) return false;
        setPages((previous) => {
          const next = { ...previous };
          directions.forEach((value, index) => {
            const data = responses[index].data;
            next[value] = {
              ...data,
              requests: cursor
                ? [
                    ...new Map(
                      [...previous[value].requests, ...data.requests].map(
                        (row) => [row.id, row],
                      ),
                    ).values(),
                  ]
                : data.requests,
            };
          });
          return next;
        });
        setReliable(true);
        return true;
      } catch (cause) {
        if (current()) {
          setError(getErrorMessage(cause));
          setReliable(false);
        }
        return false;
      } finally {
        if (current()) setLoading(false);
      }
    },
    [accessToken],
  );
  useEffect(() => {
    live.current = true;
    void load();
    return () => {
      live.current = false;
      abort.current?.abort();
      searchAbort.current?.abort();
    };
  }, [load]);
  const reload = useCallback(() => {
    if (!lock.current) void load();
  }, [load]);
  useChatSocket({
    accessToken,
    handlers: {
      onNewRequest: reload,
      onRequestStatus: () => {
        reload();
        parent.current("");
      },
      onReconnect: () => {
        reload();
        parent.current("");
      },
    },
  });

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    searchAbort.current?.abort();
    if (query.trim().length < 3 || query.trim().length > 80) {
      setError("Search using 3–80 characters.");
      return;
    }
    const controller = new AbortController();
    searchAbort.current = controller;
    const version = getAuthSessionVersion();
    setSearching(true);
    setError(null);
    setUsers([]);
    setSelectedUser(null);
    const current = () =>
      live.current &&
      !controller.signal.aborted &&
      version === getAuthSessionVersion();
    try {
      const response = await searchUsers({
        accessToken,
        query: query.trim(),
        limit: 5,
        signal: controller.signal,
      });
      if (current()) setUsers(response.data.users);
    } catch (cause) {
      if (current()) setError(getErrorMessage(cause));
    } finally {
      if (current()) setSearching(false);
    }
  }
  async function change(
    operation: () => Promise<unknown>,
    sent = false,
    destructive = false,
  ) {
    if (
      destructive &&
      !(await confirm(
        "Close this pending chat request? A new request will be needed to start a conversation.",
      ))
    )
      return;
    if (lock.current || !reliable || loading) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    const version = getAuthSessionVersion();
    const current = () => live.current && version === getAuthSessionVersion();
    try {
      await operation();
      if (!current()) return;
      if (sent) {
        setSelectedUser(null);
        setMessage("");
        setUsers([]);
        setQuery("");
      }
      parent.current("");
    } catch (cause) {
      if (current()) setError(getErrorMessage(cause));
    } finally {
      if (current()) {
        setReliable(false);
        await load();
        if (current()) setBusy(false);
      }
      lock.current = false;
    }
  }
  return (
    <section className="min-w-0 rounded-ui border border-border p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">Chat requests</h3>
        <IconButton
          label="Refresh chat requests"
          disabled={busy || loading}
          onClick={async () => {
            setError(null);
            await load();
          }}
        >
          <RefreshCcw aria-hidden="true" className="size-4" />
        </IconButton>
      </div>
      <Feedback>{error}</Feedback>
      <form className="mt-4 flex gap-2" onSubmit={search}>
        <input
          aria-label="Search people for a chat request"
          className="workspace-field search-field min-w-0 flex-1"
          maxLength={80}
          value={query}
          placeholder="Search by name or username"
          disabled={busy || !canStartRequest}
          onChange={(event) => {
            searchAbort.current?.abort();
            setSearching(false);
            setQuery(event.target.value);
            setSelectedUser(null);
            setUsers([]);
          }}
        />
        <SearchButton
          label="Search people for a chat request"
          disabled={busy || !canStartRequest}
          loading={searching}
        />
      </form>
      <ul className="mt-3 space-y-2">
        {users.map((user) => (
          <li key={user.id}>
            <Button
              className="w-full justify-start"
              aria-pressed={selectedUser?.id === user.id}
              disabled={busy}
              onClick={() => setSelectedUser(user)}
            >
              <UserAvatar
                name={user.name}
                avatarUrl={user.avatarUrl}
                size="sm"
              />
              <span className="min-w-0 truncate">
                {user.name}
                {user.username ? " (@" + user.username + ")" : ""}
              </span>
            </Button>
          </li>
        ))}
      </ul>
      {selectedUser && canStartRequest ? (
        <div className="mt-3 space-y-2">
          <label className="block text-sm" htmlFor="chat-request-message">
            Optional message for {selectedUser.name}
          </label>
          <textarea
            id="chat-request-message"
            maxLength={200}
            className="min-h-20 w-full rounded-ui border border-border p-3 text-sm"
            value={message}
            disabled={busy}
            onChange={(event) => setMessage(event.target.value)}
          />
          <Button
            variant="primary"
            disabled={busy || loading || !reliable}
            onClick={() =>
              void change(
                () =>
                  sendChatRequest(
                    accessToken,
                    selectedUser.id,
                    message.trim() || null,
                  ),
                true,
              )
            }
          >
            Send request
          </Button>
        </div>
      ) : null}
      {loading ? (
        <p role="status" className="mt-3 text-sm text-muted">
          Loading requests…
        </p>
      ) : null}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {(["received", "sent"] as Direction[]).map((direction) => (
          <section key={direction} aria-label={direction + " chat requests"}>
            <h4 className="text-sm font-semibold capitalize">{direction}</h4>
            <ul className="mt-2 max-h-72 space-y-2 overflow-y-auto">
              {pages[direction].requests.map((request) => {
                const person =
                  direction === "sent" ? request.recipient : request.requester;
                return (
                  <li
                    key={request.id}
                    className="rounded-ui border border-border p-3"
                  >
                    <p className="break-words text-sm font-semibold">
                      {person.name}
                    </p>
                    {request.message ? (
                      <p className="mt-1 break-words text-sm text-muted">
                        {request.message}
                      </p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap gap-2">
                      {direction === "received" ? (
                        <>
                          <IconButton
                            label={"Accept request from " + person.name}
                            disabled={busy || loading || !reliable}
                            onClick={() =>
                              void change(() =>
                                acceptChatRequest(accessToken, request.id),
                              )
                            }
                          >
                            <Check aria-hidden="true" className="size-4" />
                          </IconButton>
                          <IconButton
                            label={"Reject request from " + person.name}
                            disabled={busy || loading || !reliable}
                            onClick={() =>
                              void change(
                                () =>
                                  rejectChatRequest(accessToken, request.id),
                                false,
                                true,
                              )
                            }
                          >
                            <X aria-hidden="true" className="size-4" />
                          </IconButton>
                        </>
                      ) : (
                        <IconButton
                          label={"Cancel request to " + person.name}
                          disabled={busy || loading || !reliable}
                          onClick={() =>
                            void change(
                              () => cancelChatRequest(accessToken, request.id),
                              false,
                              true,
                            )
                          }
                        >
                          <X aria-hidden="true" className="size-4" />
                        </IconButton>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            {!loading && !error && !pages[direction].requests.length ? (
              <EmptyState
                title={
                  direction === "received"
                    ? "No received requests"
                    : "No sent requests"
                }
                description="Pending chat requests appear here."
              />
            ) : null}
            {pages[direction].pageInfo?.hasNextPage ? (
              <Button
                disabled={loading || busy}
                onClick={() =>
                  void load(
                    direction,
                    pages[direction].pageInfo?.nextCursor ?? undefined,
                  )
                }
              >
                Load more {direction} requests
              </Button>
            ) : null}
          </section>
        ))}
      </div>
    </section>
  );
}
