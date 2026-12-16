"use client";
import { EmptyState } from "@/components/ui/empty-state";

import { RefreshCcw, UserRoundCheck } from "lucide-react";

import { IconButton } from "@/components/ui/icon-button";

import { useCallback, useEffect, useRef, useState } from "react";
import { Feedback } from "@/components/ui/feedback";
import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { listBlockedUsers, unblockUser } from "../api/chat.api";
import type { BlockedUserData } from "../types/chat.type";

export function UserBlocksPanel({
  accessToken,
}: {
  accessToken: string;
  onError: (error: string | null) => void;
}) {
  const [users, setUsers] = useState<BlockedUserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reliable, setReliable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const live = useRef(false);
  const lock = useRef(false);
  const sequence = useRef(0);
  const abort = useRef<AbortController | null>(null);
  const load = useCallback(async () => {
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
      const response = await listBlockedUsers(accessToken, controller.signal);
      if (current()) {
        setUsers(response.data.blockedUsers);
        setReliable(true);
      }
    } catch (cause) {
      if (current()) {
        setError(getErrorMessage(cause));
        setReliable(false);
      }
    } finally {
      if (current()) setLoading(false);
    }
  }, [accessToken]);
  useEffect(() => {
    live.current = true;
    void load();
    return () => {
      live.current = false;
      abort.current?.abort();
    };
  }, [load]);
  async function unblock(id: string) {
    if (lock.current || !reliable || loading) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    const version = getAuthSessionVersion();
    try {
      await unblockUser(accessToken, id);
    } catch (cause) {
      if (live.current && version === getAuthSessionVersion())
        setError(getErrorMessage(cause));
    } finally {
      if (live.current && version === getAuthSessionVersion()) {
        setReliable(false);
        await load();
        if (live.current && version === getAuthSessionVersion()) setBusy(false);
      }
      lock.current = false;
    }
  }
  return (
    <section className="min-w-0 rounded-ui border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Blocked users</h3>
        <IconButton
          label="Refresh blocked users"
          disabled={busy || loading}
          onClick={() => {
            setError(null);
            void load();
          }}
        >
          <RefreshCcw aria-hidden="true" className="size-4" />
        </IconButton>
      </div>
      <p className="mt-2 text-xs leading-5 text-muted">
        These blocks apply to direct communication in this workspace. Workspace
        and team memberships are managed separately.
      </p>
      <Feedback>{error}</Feedback>
      {loading ? (
        <p role="status" className="mt-3 text-sm text-muted">
          Loading blocked users…
        </p>
      ) : null}
      {!loading && !error && !users.length ? (
        <EmptyState
          title="No blocked users"
          description="People you block in this workspace appear here."
        />
      ) : null}
      <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
        {users.map((block) => (
          <li
            key={block.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-ui bg-surface-muted p-2"
          >
            <span className="min-w-0 break-words text-sm">
              {block.blockedUser.name}
            </span>
            <IconButton
              label={"Unblock " + block.blockedUser.name}
              disabled={busy || loading || !reliable}
              onClick={() => void unblock(block.blockedUser.id)}
            >
              <UserRoundCheck aria-hidden="true" className="size-4" />
            </IconButton>
          </li>
        ))}
      </ul>
    </section>
  );
}
