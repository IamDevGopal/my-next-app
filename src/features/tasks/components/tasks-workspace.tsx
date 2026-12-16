"use client";

import { ShieldCheck, UserRound, UsersRound } from "lucide-react";

import { WorkspaceTabs } from "@/components/ui/workspace-tabs";
import { useWorkspaceLocation } from "@/lib/navigation/use-workspace-location";
import { readWorkspaceId } from "@/lib/navigation/workspace-id";
import { useEffect, useMemo, useRef, useState } from "react";

import { getTeam, listTeams } from "@/features/teams/api/teams.api";
import type { TeamSummaryData } from "@/features/teams/types/team.type";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { TaskCollection } from "./task-collection";
import { InlineSelect } from "./task-controls";
import { formatEnum } from "../helpers/task-display.helper";

interface TasksWorkspaceProps {
  accessToken: string;
  currentUserId: string;
}

export function TasksWorkspace({
  accessToken,
  currentUserId,
}: TasksWorkspaceProps) {
  const [teams, setTeams] = useState<TeamSummaryData[]>([]);
  const [teamsMessage, setTeamsMessage] = useState<string | null>(null);
  const [isTeamsLoading, setIsTeamsLoading] = useState(true);
  const location = useWorkspaceLocation();
  const requestedView = location.params?.get("view");
  const activeView =
    requestedView === "team" || requestedView === "shared"
      ? requestedView
      : "personal";
  const requestedTeam = readWorkspaceId(location.params?.get("team") ?? null);
  const [fallbackTeamId, setSelectedTeamId] = useState("");
  const selectedTeamId = requestedTeam ?? fallbackTeamId;
  const [nextTeamsCursor, setNextTeamsCursor] = useState<string | null>(null);
  const teamsRequestScope = useRef(0);

  useEffect(() => {
    const scopeId = ++teamsRequestScope.current;
    let isCurrent = true;

    async function loadWorkspaceTeams() {
      setIsTeamsLoading(true);
      setTeamsMessage(null);
      setNextTeamsCursor(null);

      try {
        const response = await listTeams(accessToken, { limit: 50 });
        if (!isCurrent) return;
        setTeams(response.data.teams);
        setSelectedTeamId((current) =>
          response.data.teams.some((team) => team.id === current)
            ? current
            : response.data.teams[0]?.id || "",
        );
        setNextTeamsCursor(
          response.data.pageInfo.hasNextPage
            ? response.data.pageInfo.nextCursor
            : null,
        );
      } catch (error) {
        if (!isCurrent) return;
        setTeamsMessage(getErrorMessage(error));
      } finally {
        if (isCurrent) setIsTeamsLoading(false);
      }
    }

    void loadWorkspaceTeams();

    return () => {
      isCurrent = false;
      if (teamsRequestScope.current === scopeId) teamsRequestScope.current += 1;
    };
  }, [accessToken]);

  async function loadMoreTeams() {
    if (!nextTeamsCursor || isTeamsLoading) return;
    const scopeId = teamsRequestScope.current;
    setIsTeamsLoading(true);
    setTeamsMessage(null);
    try {
      const response = await listTeams(accessToken, {
        limit: 50,
        cursor: nextTeamsCursor,
      });
      if (scopeId !== teamsRequestScope.current) return;
      setTeams((current) => [
        ...current,
        ...response.data.teams.filter(
          (team) => !current.some((existing) => existing.id === team.id),
        ),
      ]);
      setNextTeamsCursor(
        response.data.pageInfo.hasNextPage
          ? response.data.pageInfo.nextCursor
          : null,
      );
    } catch (error) {
      if (scopeId === teamsRequestScope.current)
        setTeamsMessage(getErrorMessage(error));
    } finally {
      if (scopeId === teamsRequestScope.current) setIsTeamsLoading(false);
    }
  }

  useEffect(() => {
    if (
      !requestedTeam ||
      isTeamsLoading ||
      teams.some((team) => team.id === requestedTeam)
    )
      return;
    const controller = new AbortController();
    void getTeam(accessToken, requestedTeam, controller.signal)
      .then((response) => {
        if (!controller.signal.aborted)
          setTeams((current) =>
            current.some((team) => team.id === response.data.team.id)
              ? current
              : [...current, response.data.team],
          );
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setTeamsMessage(getErrorMessage(cause));
      });
    return () => controller.abort();
  }, [accessToken, isTeamsLoading, requestedTeam, teams]);

  const selectedTeam = useMemo(
    () => teams.find((team) => team.id === selectedTeamId) ?? null,
    [selectedTeamId, teams],
  );

  return (
    <section className="workspace-panel min-w-0 overflow-hidden">
      <WorkspaceTabs
        label="Task workspaces"
        active={activeView}
        items={[
          {
            value: "personal",
            label: "My tasks",
            icon: UserRound,
            href: location.href({ view: null, team: null }),
          },
          {
            value: "team",
            label: "Team tasks",
            icon: ShieldCheck,
            href: location.href({ view: "team" }),
          },
          {
            value: "shared",
            label: "Shared with me",
            icon: UsersRound,
            href: location.href({ view: "shared", team: null }),
          },
        ]}
      />
      <div
        className={
          activeView === "team" || teamsMessage
            ? "border-b border-border px-4 py-4 sm:px-6"
            : ""
        }
      >
        {activeView === "team" ? (
          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-muted">
                Pick a team workspace to manage shared tasks under team
                permissions.
              </p>
            </div>

            <InlineSelect
              disabled={isTeamsLoading || teams.length === 0}
              label="Team workspace"
              onChange={(teamId) => {
                setSelectedTeamId(teamId);
                location.update({ team: teamId });
              }}
              options={
                teams.length === 0
                  ? [isTeamsLoading ? "Loading teams" : "No teams yet"]
                  : teams.map((team) => team.id)
              }
              optionLabels={
                teams.length === 0
                  ? {}
                  : Object.fromEntries(
                      teams.map((team) => [
                        team.id,
                        `${team.name} / ${formatEnum(team.currentUserRole ?? "VIEWER")}`,
                      ]),
                    )
              }
              value={selectedTeamId}
              wrapperClassName="w-full max-w-sm"
            />
            {nextTeamsCursor ? (
              <button
                type="button"
                disabled={isTeamsLoading}
                className="rounded-ui border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-50"
                onClick={() => void loadMoreTeams()}
              >
                Load more teams
              </button>
            ) : null}
          </div>
        ) : null}

        {teamsMessage ? (
          <div className="mt-4 rounded-ui border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            {teamsMessage}
          </div>
        ) : null}
      </div>

      <div className="p-4 sm:p-6">
        {activeView === "personal" ? (
          <TaskCollection
            accessToken={accessToken}
            currentUserId={currentUserId}
            heading="Personal tasks"
            key={currentUserId + ":personal"}
            scope="PERSONAL"
            subheading="Track your own work, deadlines and progress."
          />
        ) : activeView === "shared" ? (
          <TaskCollection
            accessToken={accessToken}
            currentUserId={currentUserId}
            key={currentUserId + ":shared"}
            heading="Shared with me"
            scope="SHARED"
            subheading="Tasks shared directly with you. Editing follows your task permissions."
          />
        ) : (
          <TaskCollection
            accessToken={accessToken}
            currentUserId={currentUserId}
            heading={selectedTeam ? `${selectedTeam.name} tasks` : "Team tasks"}
            key={currentUserId + ":team:" + (selectedTeam?.id ?? "")}
            scope="TEAM"
            subheading="Shared task progress lives under the selected team's membership rules."
            team={
              selectedTeam
                ? {
                    id: selectedTeam.id,
                    name: selectedTeam.name,
                    role: selectedTeam.currentUserRole,
                  }
                : null
            }
          />
        )}
      </div>
    </section>
  );
}
