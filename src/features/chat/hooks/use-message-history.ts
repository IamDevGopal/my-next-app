"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  mergeMessages,
  type ConversationMessage,
} from "../helpers/merge-messages.helper";
import type { PageInfoData } from "../types/chat.type";

type Loader = (
  cursor?: string,
  signal?: AbortSignal,
) => Promise<{
  data: { messages: ConversationMessage[]; pageInfo?: PageInfoData };
}>;

/* Conversation instances are keyed by room and identity by their feature wrappers. */
export function useMessageHistory(load: Loader) {
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [error, setError] = useState<string | null>(null);
  const [pageInfo, setPageInfo] = useState<PageInfoData>();
  const [loadingMore, setLoadingMore] = useState(false);
  const requests = useRef(0);
  const revision = useRef(0);
  const updates = useRef(
    new Map<string, { row: ConversationMessage; revision: number }>(),
  );
  const deleted = useRef(new Map<string, string>());
  const receipts = useRef(new Set<string>());
  const controller = useRef<AbortController | null>(null);
  const live = useRef(false);
  const normalize = useCallback(
    (row: ConversationMessage): ConversationMessage => ({
      ...row,
      ...(row.replyTo && deleted.current.has(row.replyTo.id)
        ? {
            replyTo: {
              ...row.replyTo,
              body: null,
              deletedAt: deleted.current.get(row.replyTo.id)!,
            },
          }
        : {}),
      ...(deleted.current.has(row.id)
        ? {
            deletedAt: deleted.current.get(row.id)!,
            body: null,
            attachments: [],
          }
        : {}),
      ...(receipts.current.has(row.id) ? { isRead: true } : {}),
    }),
    [],
  );
  const upsert = useCallback(
    (rows: ConversationMessage[]) => {
      if (!live.current) return;
      const incoming = rows.map(normalize);
      for (const row of incoming) {
        const prior = updates.current.get(row.id)?.row;
        const latest = mergeMessages(prior ? [prior] : [], [row])[0];
        updates.current.set(row.id, {
          row: latest,
          revision: ++revision.current,
        });
      }
      setMessages((previous) => mergeMessages(previous, incoming));
    },
    [normalize],
  );
  const erase = useCallback(
    (id: string) => {
      deleted.current.set(id, new Date().toISOString());
      setMessages((previous) => previous.map(normalize));
    },
    [normalize],
  );
  const acknowledge = useCallback(
    (ids: string[]) => {
      ids.forEach((id) => receipts.current.add(id));
      setMessages((previous) => previous.map(normalize));
    },
    [normalize],
  );
  const refresh = useCallback(
    async (cursor?: string): Promise<boolean> => {
      const request = ++requests.current;
      const version = getAuthSessionVersion();
      controller.current?.abort();
      const abort = new AbortController();
      controller.current = abort;
      const started = revision.current;
      const current = () =>
        live.current &&
        !abort.signal.aborted &&
        request === requests.current &&
        version === getAuthSessionVersion();
      setLoadingMore(Boolean(cursor));
      setError(null);
      try {
        const response = await load(cursor, abort.signal);
        if (!current()) return false;
        const concurrent = [...updates.current.values()]
          .filter((change) => change.revision > started)
          .map((change) => change.row);
        const rows = mergeMessages(
          response.data.messages.map(normalize),
          concurrent,
        );
        setMessages((previous) => mergeMessages(cursor ? previous : [], rows));
        setPageInfo(response.data.pageInfo);
        setStatus("ready");
        return true;
      } catch (cause) {
        if (current()) {
          setError(getErrorMessage(cause));
          setStatus("error");
        }
        return false;
      } finally {
        if (current()) setLoadingMore(false);
      }
    },
    [load, normalize],
  );
  useEffect(() => {
    live.current = true;
    void refresh();
    return () => {
      live.current = false;
      controller.current?.abort();
    };
  }, [refresh]);
  return {
    messages,
    status,
    error,
    pageInfo,
    loadingMore,
    refresh,
    upsert,
    erase,
    acknowledge,
  };
}
