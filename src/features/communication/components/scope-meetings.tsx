"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMeetingCreation } from "../providers/meeting-creation-provider";
import { useSession } from "@/features/auth/providers/session-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { listSessions } from "../api/communication.api";
import { useCommunication } from "../providers/communication-provider";
import type {
  CommunicationContext,
  SessionSummary,
} from "../types/communication.type";

export function ScopeMeetings({
  context,
  name,
  disabled = false,
  compact = false,
  presentation = "default",
}: {
  context: CommunicationContext;
  name: string;
  disabled?: boolean;
  compact?: boolean;
  presentation?: "default" | "inline" | "card";
}) {
  const { config, version } = useCommunication();
  const open = useMeetingCreation();
  const { getRequestToken } = useSession();
  const [meetings, setMeetings] = useState<SessionSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { workspaceId, companyId, teamId } = context;
  useEffect(() => {
    if (!config?.enabled || disabled) return;
    const controller = new AbortController();
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const result = await listSessions(
          getRequestToken(),
          false,
          undefined,
          controller.signal,
          { workspaceId, companyId, teamId },
          { kind: "MEETING" },
        );
        if (!controller.signal.aborted) {
          setMeetings(result.sessions);
          setError(null);
        }
      } catch (e) {
        if (!controller.signal.aborted) setError(getErrorMessage(e));
      } finally {
        loading = false;
      }
    }
    void load();
    const timer = window.setInterval(() => void load(), 15000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [
    config?.enabled,
    disabled,
    getRequestToken,
    version,
    workspaceId,
    companyId,
    teamId,
  ]);
  if (!config?.enabled || disabled) return null;
  const linkClass =
    "inline-flex min-h-10 items-center gap-2 rounded-ui border border-border bg-surface px-3.5 text-sm font-semibold hover:bg-surface-muted";
  return (
    <section
      aria-label={name + " meetings"}
      className={
        presentation === "card"
          ? "workspace-panel min-w-0 space-y-2 p-5 transition hover:border-primary/20 hover:shadow-md"
          : presentation === "inline"
            ? "flex min-w-0 flex-wrap items-center gap-2"
            : "min-w-0 space-y-2"
      }
    >
      {presentation === "card" ? (
        <button
          type="button"
          onClick={() => open({ context, title: name + " meeting" })}
          className="flex w-full items-start gap-4 rounded-ui text-left focus-visible:outline-2 focus-visible:outline-primary"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-ui bg-surface-muted text-primary">
            <Video className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Meetings</span>
            <span className="mt-1.5 block text-xs leading-5 text-muted">
              Start or schedule a workspace meeting.
            </span>
          </span>
        </button>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => open({ context, title: name + " meeting" })}
            className={linkClass}
            aria-label={"Meeting with " + name}
          >
            <Video className="size-4" aria-hidden="true" />
            <span className={compact ? "hidden sm:inline" : undefined}>
              Meeting
            </span>
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {meetings
        .filter((m) => m.openedAt && !m.endedAt)
        .slice(0, 3)
        .map((m) => (
          <Link
            key={m.id}
            href={"/dashboard/meetings/" + m.id}
            className="block max-w-64 truncate text-sm font-semibold text-primary"
          >
            Join {m.title || "meeting"}
          </Link>
        ))}
    </section>
  );
}
