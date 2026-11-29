"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { useSession } from "@/features/auth/providers/session-provider";
import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { TeamChatPanel } from "@/features/chat/components/team-chat-panel";
import { TeamTasksPanel } from "@/features/tasks/components/team-tasks-panel";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { getTeam } from "../api/teams.api";
import type { TeamDetailData } from "../types/team.type";

export function TeamDestinationScreen({
  teamId,
  chatOnly = false,
}: {
  teamId: string;
  chatOnly?: boolean;
}) {
  const { accessToken, currentUser } = useSession();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    id: string;
    team?: TeamDetailData;
    error?: string;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    const version = getAuthSessionVersion();
    const current = () =>
      !controller.signal.aborted && version === getAuthSessionVersion();
    void getTeam(accessToken, teamId, controller.signal)
      .then((response) => {
        if (current()) setResult({ id: teamId, team: response.data.team });
      })
      .catch((cause) => {
        if (current()) setResult({ id: teamId, error: getErrorMessage(cause) });
      });
    return () => controller.abort();
  }, [accessToken, attempt, teamId]);
  const team = result?.id === teamId ? result.team : undefined;
  const error = result?.id === teamId ? result.error : undefined;
  return (
    <section className="min-w-0 space-y-4">
      <Link
        className="inline-flex min-h-10 items-center font-semibold text-primary underline"
        href="/dashboard/teams"
      >
        Open Teams and invitations
      </Link>
      {error ? (
        <>
          <Feedback>{error}</Feedback>
          <Button
            onClick={() => {
              setResult(undefined);
              setAttempt((value) => value + 1);
            }}
          >
            Retry team
          </Button>
        </>
      ) : !team ? (
        <p role="status" className="text-sm text-muted">
          Loading team…
        </p>
      ) : (
        <>
          <header className="rounded-lg border border-border bg-surface p-4">
            <h2 className="break-words text-xl font-semibold">{team.name}</h2>
            {team.description ? (
              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted">
                {team.description}
              </p>
            ) : null}
            <p className="mt-2 text-sm text-muted">
              {team.status.toLowerCase()} · Your role:{" "}
              {team.currentUserRole.toLowerCase()}
            </p>
          </header>
          {!chatOnly ? (
            <TeamTasksPanel
              accessToken={accessToken}
              currentUserId={currentUser.id}
              teamId={team.id}
              teamName={team.name}
              currentUserRole={team.currentUserRole}
            />
          ) : null}
          {team.status === "ACTIVE" ? (
            <div className="overflow-hidden rounded-lg border border-border">
              <TeamChatPanel
                accessToken={accessToken}
                currentUserId={currentUser.id}
                teamId={team.id}
                teamName={team.name}
              />
            </div>
          ) : (
            <Feedback tone="neutral">
              Chat is unavailable while this team is inactive.
            </Feedback>
          )}
        </>
      )}
    </section>
  );
}
