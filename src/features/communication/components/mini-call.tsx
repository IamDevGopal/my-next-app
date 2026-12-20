"use client";
import { useEffect, useState } from "react";
import { Maximize2 } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/providers/session-provider";
import { getSession } from "../api/communication.api";
import type { SessionSnapshot } from "../types/communication.type";
import { SessionMedia } from "./session-media";
export function MiniCall({
  id,
  version,
  restore,
  leave,
}: {
  id: string;
  version: number;
  restore: () => void;
  leave: () => Promise<void>;
}) {
  const { getRequestToken } = useSession();
  const [snapshot, setSnapshot] = useState<SessionSnapshot | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const result = await getSession(
          getRequestToken(),
          id,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setSnapshot(result);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setSnapshot(null);
          setFailed(true);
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
  }, [getRequestToken, id, version]);
  return (
    <section
      aria-label="Minimized call"
      className="w-[min(20rem,calc(100vw-4rem))] space-y-3"
    >
      <header className="flex items-center justify-between gap-2">
        <h2 className="truncate text-sm font-semibold">
          {snapshot?.title || "Active call"}
        </h2>
        <IconButton label="Maximize call" onClick={restore}>
          <Maximize2 className="size-4" />
        </IconButton>
      </header>
      {snapshot && !snapshot.endedAt && snapshot.self?.status !== "KICKED" ? (
        <SessionMedia snapshot={snapshot} compact />
      ) : (
        <>
          <p className="text-sm text-muted">
            {failed ? "Reconnecting to meeting details…" : "Updating call…"}
          </p>
          <Button variant="danger" onClick={() => void leave()}>
            Leave call
          </Button>
        </>
      )}
    </section>
  );
}
