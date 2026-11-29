"use client";

import { Loader2, Plus, RefreshCcw, UsersRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { TeamChatPanel } from "@/features/chat/components/team-chat-panel";
import { TeamTasksPanel } from "@/features/tasks/components/team-tasks-panel";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  discoverTeams,
  getTeam,
  listMyJoinRequests,
  listReceivedTeamInvites,
  listTeamInvites,
  listTeamJoinRequests,
  listTeams,
} from "../api/teams.api";
import type {
  PageInfoData,
  TeamDetailData,
  TeamDiscoveryData,
  TeamInviteData,
  TeamJoinRequestData,
  TeamSummaryData,
} from "../types/team.type";
import { ReceivedInvitesPanel } from "./received-invites-panel";
import { DiscoverTeamsPanel } from "./discover-teams-panel";
import { MyJoinRequestsPanel } from "./my-join-requests-panel";
import { TeamList } from "./team-list";
import { EmptyState } from "./team-workspace-controls";
import { TeamOverview } from "./team-overview";
import { TeamMembersPanel } from "./team-members-panel";
import { TeamInvitePanel } from "./team-invite-panel";
import { JoinRequestsPanel } from "./join-requests-panel";
import { CreateTeamDialog } from "./create-team-dialog";

export interface TeamsWorkspaceProps {
  sessionVersion?: string;
  accessToken: string;
  currentUserId: string;
  isUserOnline?: (userId: string) => boolean;
}

export type TeamLoadStatus = "idle" | "loading" | "ready" | "error";

export function TeamsWorkspace({
  accessToken,
  currentUserId,
  isUserOnline,
  sessionVersion,
}: TeamsWorkspaceProps) {
  const accountKey = sessionVersion ?? accessToken;
  const [status, setStatus] = useState<TeamLoadStatus>("idle");
  const [teams, setTeams] = useState<TeamSummaryData[]>([]);
  const [teamsPageInfo, setTeamsPageInfo] = useState<PageInfoData | null>(null);
  const [isLoadingMoreTeams, setIsLoadingMoreTeams] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<TeamDetailData | null>(null);
  const [loadingTeamId, setLoadingTeamId] = useState<string | null>(null);
  const [receivedInvites, setReceivedInvites] = useState<TeamInviteData[]>([]);
  const [invites, setInvites] = useState<TeamInviteData[]>([]);
  const [currentTime, setCurrentTime] = useState<number | null>(null);
  const [joinRequests, setJoinRequests] = useState<TeamJoinRequestData[]>([]);
  const [discoverableTeams, setDiscoverableTeams] = useState<
    TeamDiscoveryData[]
  >([]);
  const [discoverPageInfo, setDiscoverPageInfo] = useState<PageInfoData | null>(
    null,
  );
  const [discoverQuery, setDiscoverQuery] = useState<string | undefined>();
  const [isDiscoverLoading, setIsDiscoverLoading] = useState(false);
  const [myJoinRequests, setMyJoinRequests] = useState<TeamJoinRequestData[]>(
    [],
  );
  const [myJoinRequestsPageInfo, setMyJoinRequestsPageInfo] =
    useState<PageInfoData | null>(null);
  const [isMyJoinRequestsLoading, setIsMyJoinRequestsLoading] = useState(false);
  const [isCreateTeamOpen, setIsCreateTeamOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const selectedTeamIdRef = useRef<string | null>(null);
  const accountScopeRef = useRef(0);
  const teamListRequestRef = useRef(0);
  const teamDetailRequestRef = useRef(0);
  const receivedInvitesRequestRef = useRef(0);
  const discoveryRequestRef = useRef(0);
  const myJoinRequestsRequestRef = useRef(0);

  const canEditTeamSettings = selectedTeam?.currentUserRole === "OWNER";
  const canInviteMembers =
    selectedTeam?.currentUserRole === "OWNER" ||
    selectedTeam?.currentUserRole === "EDITOR";
  const canRevokeInvites = selectedTeam?.currentUserRole === "OWNER";
  const canManageMembers = selectedTeam?.currentUserRole === "OWNER";
  const inviteDisplayTime = currentTime ?? 0;
  const renderScope = accountScopeRef.current;

  useEffect(() => {
    const initialRefreshId = window.setTimeout(() => {
      setCurrentTime(Date.now());
    }, 0);
    const intervalId = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 30_000);

    return () => {
      window.clearTimeout(initialRefreshId);
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    const scope = ++accountScopeRef.current;
    teamListRequestRef.current += 1;
    teamDetailRequestRef.current += 1;
    receivedInvitesRequestRef.current += 1;
    discoveryRequestRef.current += 1;
    myJoinRequestsRequestRef.current += 1;
    selectedTeamIdRef.current = null;
    setStatus("loading");
    setTeams([]);
    setTeamsPageInfo(null);
    setIsLoadingMoreTeams(false);
    setSelectedTeamId(null);
    setSelectedTeam(null);
    setLoadingTeamId(null);
    setReceivedInvites([]);
    setInvites([]);
    setJoinRequests([]);
    setDiscoverableTeams([]);
    setDiscoverPageInfo(null);
    setDiscoverQuery(undefined);
    setMyJoinRequests([]);
    setMyJoinRequestsPageInfo(null);
    setIsDiscoverLoading(false);
    setIsMyJoinRequestsLoading(false);
    setIsCreateTeamOpen(false);
    setMessage(null);
    void loadTeams(scope);
    void loadReceivedInvites(scope);
    void loadDiscoverableTeams({}, scope);
    void loadMyJoinRequests({}, scope);
    return () => {
      accountScopeRef.current += 1;
    };
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [accountKey, currentUserId]);

  useEffect(() => {
    if (!selectedTeamId) {
      return;
    }

    void loadTeamDetail(selectedTeamId);
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [selectedTeamId]);

  function selectTeam(teamId: string | null) {
    if (selectedTeamIdRef.current === teamId) return;

    selectedTeamIdRef.current = teamId;
    setSelectedTeamId(teamId);
    setSelectedTeam(null);
    setInvites([]);
    setJoinRequests([]);
    setLoadingTeamId(teamId);
    setMessage(null);
    teamDetailRequestRef.current += 1;
  }

  async function loadTeams(
    scope = accountScopeRef.current,
    cursor?: string | null,
  ) {
    const requestId = ++teamListRequestRef.current;
    const isCurrentRequest = () =>
      scope === accountScopeRef.current &&
      requestId === teamListRequestRef.current;

    if (isCurrentRequest()) {
      if (cursor) setIsLoadingMoreTeams(true);
      else setStatus("loading");
      setMessage(null);
    }

    try {
      const response = await listTeams(accessToken, { cursor, limit: 20 });
      if (!isCurrentRequest()) return;

      setTeams((previous) =>
        cursor
          ? [
              ...previous,
              ...response.data.teams.filter(
                (team) => !previous.some((row) => row.id === team.id),
              ),
            ]
          : response.data.teams,
      );
      setTeamsPageInfo(response.data.pageInfo);
      if (
        !cursor &&
        !response.data.teams.some(
          (team) => team.id === selectedTeamIdRef.current,
        )
      ) {
        selectTeam(response.data.teams[0]?.id ?? null);
      }
      setStatus("ready");
    } catch (error) {
      if (!isCurrentRequest()) return;
      setMessage(getErrorMessage(error));
      setStatus(cursor ? "ready" : "error");
    } finally {
      if (isCurrentRequest()) setIsLoadingMoreTeams(false);
    }
  }

  async function loadReceivedInvites(scope = accountScopeRef.current) {
    const requestId = ++receivedInvitesRequestRef.current;
    const isCurrentRequest = () =>
      scope === accountScopeRef.current &&
      requestId === receivedInvitesRequestRef.current;

    try {
      const [pendingResponse, expiredResponse] = await Promise.all([
        listReceivedTeamInvites(accessToken, { status: "PENDING" }),
        listReceivedTeamInvites(accessToken, { status: "EXPIRED" }),
      ]);
      if (!isCurrentRequest()) return;

      setReceivedInvites([
        ...pendingResponse.data.invites,
        ...expiredResponse.data.invites,
      ]);
    } catch (error) {
      if (!isCurrentRequest()) return;
      setMessage(getErrorMessage(error));
    }
  }

  async function loadDiscoverableTeams(
    params: {
      append?: boolean;
      cursor?: string | null;
      query?: string;
    } = {},
    scope = accountScopeRef.current,
  ) {
    const requestId = ++discoveryRequestRef.current;
    const isCurrentRequest = () =>
      scope === accountScopeRef.current &&
      requestId === discoveryRequestRef.current;

    if (isCurrentRequest()) setIsDiscoverLoading(true);

    try {
      const response = await discoverTeams(accessToken, {
        cursor: params.cursor,
        q: params.query,
        limit: 8,
      });
      if (!isCurrentRequest()) return;

      setDiscoverableTeams((current) =>
        params.append
          ? [...current, ...response.data.teams]
          : response.data.teams,
      );
      setDiscoverPageInfo(response.data.pageInfo);
    } catch (error) {
      if (!isCurrentRequest()) return;
      setMessage(getErrorMessage(error));
    } finally {
      if (isCurrentRequest()) setIsDiscoverLoading(false);
    }
  }

  async function loadMyJoinRequests(
    params: {
      append?: boolean;
      cursor?: string | null;
    } = {},
    scope = accountScopeRef.current,
  ) {
    const requestId = ++myJoinRequestsRequestRef.current;
    const isCurrentRequest = () =>
      scope === accountScopeRef.current &&
      requestId === myJoinRequestsRequestRef.current;

    if (isCurrentRequest()) setIsMyJoinRequestsLoading(true);

    try {
      const response = await listMyJoinRequests(accessToken, {
        cursor: params.cursor,
        limit: 10,
      });
      if (!isCurrentRequest()) return;

      setMyJoinRequests((current) =>
        params.append
          ? [
              ...current,
              ...response.data.joinRequests.filter(
                (request) => !current.some((item) => item.id === request.id),
              ),
            ]
          : response.data.joinRequests,
      );
      setMyJoinRequestsPageInfo(response.data.pageInfo ?? null);
    } catch (error) {
      if (!isCurrentRequest()) return;
      setMessage(getErrorMessage(error));
    } finally {
      if (isCurrentRequest()) setIsMyJoinRequestsLoading(false);
    }
  }

  async function loadTeamDetail(
    teamId: string,
    scope = accountScopeRef.current,
    options: { preserveOnError?: boolean } = {},
  ) {
    if (
      scope !== accountScopeRef.current ||
      !teamId ||
      selectedTeamIdRef.current !== teamId
    ) {
      return;
    }

    const requestId = ++teamDetailRequestRef.current;
    const isCurrentRequest = () =>
      scope === accountScopeRef.current &&
      requestId === teamDetailRequestRef.current &&
      selectedTeamIdRef.current === teamId;

    setMessage(null);
    setLoadingTeamId(teamId);

    try {
      const teamResponse = await getTeam(accessToken, teamId);
      if (!isCurrentRequest()) return;

      const role = teamResponse.data.team.currentUserRole;
      const canLoadManagementData = role === "OWNER" || role === "EDITOR";
      const [pendingInvitesResponse, expiredInvitesResponse, requestsResponse] =
        canLoadManagementData
          ? await Promise.all([
              listTeamInvites(accessToken, teamId, { status: "PENDING" }),
              listTeamInvites(accessToken, teamId, { status: "EXPIRED" }),
              listTeamJoinRequests(accessToken, teamId),
            ])
          : [null, null, null];
      if (!isCurrentRequest()) return;

      setSelectedTeam(teamResponse.data.team);
      setInvites([
        ...(pendingInvitesResponse?.data.invites ?? []),
        ...(expiredInvitesResponse?.data.invites ?? []),
      ]);
      setJoinRequests(requestsResponse?.data.joinRequests ?? []);
    } catch (error) {
      if (!isCurrentRequest()) return;
      if (options.preserveOnError) throw error;
      setSelectedTeam(null);
      setInvites([]);
      setJoinRequests([]);
      setMessage(getErrorMessage(error));
    } finally {
      if (isCurrentRequest()) setLoadingTeamId(null);
    }
  }

  async function handleTeamCreated(
    team: TeamDetailData,
    scope = accountScopeRef.current,
  ) {
    if (scope !== accountScopeRef.current) return;

    await loadTeams(scope);
    if (scope !== accountScopeRef.current) return;

    selectTeam(team.id);
    setIsCreateTeamOpen(false);
  }

  function handleTeamUpdated(
    team: TeamDetailData,
    scope = accountScopeRef.current,
  ) {
    if (
      scope !== accountScopeRef.current ||
      selectedTeamIdRef.current !== team.id
    ) {
      return;
    }

    teamDetailRequestRef.current += 1;
    teamListRequestRef.current += 1;
    setSelectedTeam(team);
    setTeams((currentTeams) =>
      currentTeams.map((item) => (item.id === team.id ? team : item)),
    );
  }

  async function handleTeamDeleted(
    scope = accountScopeRef.current,
    deletedTeamId?: string,
  ) {
    if (
      scope !== accountScopeRef.current ||
      (deletedTeamId !== undefined &&
        selectedTeamIdRef.current !== deletedTeamId)
    ) {
      return;
    }

    selectTeam(null);
    await loadTeams(scope);
  }

  async function refreshSelectedTeam(
    scope = accountScopeRef.current,
    expectedTeamId = selectedTeamId,
  ) {
    if (
      scope !== accountScopeRef.current ||
      selectedTeamIdRef.current !== expectedTeamId
    ) {
      return;
    }

    await loadReceivedInvites(scope);
    await loadDiscoverableTeams({ query: discoverQuery }, scope);
    await loadMyJoinRequests({}, scope);
    if (scope !== accountScopeRef.current) return;

    if (!selectedTeamId) {
      await loadTeams(scope);
      return;
    }

    await loadTeamDetail(selectedTeamId, scope);
  }

  return (
    <section className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-3 py-3 sm:px-5 sm:py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <UsersRound className="size-4" />
              Teams
            </div>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">
              Shared workspaces
            </h2>
          </div>
          <button
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800"
            onClick={() => setIsCreateTeamOpen(true)}
            type="button"
          >
            <Plus className="size-4" />
            New team
          </button>
        </div>
      </div>

      <ReceivedInvitesPanel
        accessToken={accessToken}
        currentTime={inviteDisplayTime}
        invites={receivedInvites}
        onChanged={async () => {
          if (renderScope !== accountScopeRef.current) return;
          await loadReceivedInvites(renderScope);
          await loadTeams(renderScope);
        }}
      />

      <div className="grid min-w-0 gap-4 border-b border-slate-200 px-3 py-3 sm:px-5 sm:py-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <DiscoverTeamsPanel
          accessToken={accessToken}
          isLoading={isDiscoverLoading}
          pageInfo={discoverPageInfo}
          teams={discoverableTeams}
          onChanged={async () => {
            if (renderScope !== accountScopeRef.current) return;
            await loadDiscoverableTeams({ query: discoverQuery }, renderScope);
            await loadMyJoinRequests({}, renderScope);
          }}
          onLoadMore={async () => {
            if (renderScope !== accountScopeRef.current) return;
            await loadDiscoverableTeams(
              {
                append: true,
                cursor: discoverPageInfo?.nextCursor,
                query: discoverQuery,
              },
              renderScope,
            );
          }}
          onSearch={async (query) => {
            if (renderScope !== accountScopeRef.current) return;
            setDiscoverQuery(query);
            await loadDiscoverableTeams({ query }, renderScope);
          }}
        />
        <MyJoinRequestsPanel
          accessToken={accessToken}
          isLoading={isMyJoinRequestsLoading}
          joinRequests={myJoinRequests}
          key={renderScope}
          onCancelled={(request) => {
            if (renderScope !== accountScopeRef.current) return;
            myJoinRequestsRequestRef.current += 1;
            setIsMyJoinRequestsLoading(false);
            setMyJoinRequests((current) =>
              current.map((item) => (item.id === request.id ? request : item)),
            );
            discoveryRequestRef.current += 1;
            setIsDiscoverLoading(false);
            setDiscoverableTeams((current) =>
              current.map((team) =>
                team.pendingJoinRequestId === request.id
                  ? { ...team, pendingJoinRequestId: null }
                  : team,
              ),
            );
          }}
          onLoadMore={async () => {
            if (
              renderScope !== accountScopeRef.current ||
              isMyJoinRequestsLoading ||
              !myJoinRequestsPageInfo?.hasNextPage
            ) {
              return;
            }
            await loadMyJoinRequests(
              {
                append: true,
                cursor: myJoinRequestsPageInfo.nextCursor,
              },
              renderScope,
            );
          }}
          pageInfo={myJoinRequestsPageInfo}
        />
      </div>

      <div className="grid min-h-136 min-w-0 gap-0 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-slate-200 p-3 sm:p-4 lg:border-b-0 lg:border-r">
          <button
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            onClick={() => void refreshSelectedTeam(renderScope)}
            type="button"
          >
            <RefreshCcw className="size-4" />
            Refresh teams
          </button>
          <TeamList
            isLoading={status === "loading"}
            onSelect={selectTeam}
            onCreate={() => setIsCreateTeamOpen(true)}
            selectedTeamId={selectedTeamId}
            teams={teams}
          />
          {teamsPageInfo?.hasNextPage ? (
            <button
              type="button"
              disabled={isLoadingMoreTeams || status === "loading"}
              className="mt-3 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              onClick={() =>
                void loadTeams(renderScope, teamsPageInfo.nextCursor)
              }
            >
              {isLoadingMoreTeams ? "Loading teams…" : "Load more teams"}
            </button>
          ) : null}
        </aside>

        <div className="min-w-0 p-3 sm:p-5">
          {message ? (
            <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
              {message}
            </div>
          ) : null}

          {status === "error" ? (
            <EmptyState
              icon={<X className="size-5" />}
              title="Teams could not load"
              text="Refresh the workspace after checking your session."
            />
          ) : selectedTeam ? (
            <div className="min-w-0 space-y-5">
              <TeamOverview
                accessToken={accessToken}
                canEdit={canEditTeamSettings}
                canDelete={canManageMembers}
                key={selectedTeam.id}
                onDeleted={() =>
                  void handleTeamDeleted(renderScope, selectedTeam.id)
                }
                onUpdated={(team) => handleTeamUpdated(team, renderScope)}
                team={selectedTeam}
              />
              <TeamTasksPanel
                accessToken={accessToken}
                currentUserId={currentUserId}
                currentUserRole={selectedTeam.currentUserRole}
                teamId={selectedTeam.id}
                teamName={selectedTeam.name}
              />
              <section className="rounded-lg border border-slate-200 p-3 sm:p-4">
                <TeamChatPanel
                  accessToken={accessToken}
                  teamId={selectedTeam.id}
                  teamName={selectedTeam.name}
                  currentUserId={currentUserId}
                />
              </section>
              <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
                <TeamMembersPanel
                  key={`${renderScope}:${selectedTeam.id}`}
                  accessToken={accessToken}
                  canManage={canManageMembers}
                  currentUserRole={selectedTeam.currentUserRole}
                  isUserOnline={isUserOnline}
                  onLeft={() =>
                    void handleTeamDeleted(renderScope, selectedTeam.id)
                  }
                  onMembershipChanged={() =>
                    loadTeamDetail(selectedTeam.id, renderScope, {
                      preserveOnError: true,
                    })
                  }
                  onTeamUpdated={(team) => handleTeamUpdated(team, renderScope)}
                  teamId={selectedTeam.id}
                />
                <TeamInvitePanel
                  accessToken={accessToken}
                  canInvite={canInviteMembers}
                  canRevoke={canRevokeInvites}
                  currentTime={inviteDisplayTime}
                  invites={invites}
                  onInviteCreated={(invite) => {
                    if (renderScope !== accountScopeRef.current) return;
                    setInvites((current) => [invite, ...current]);
                  }}
                  onInviteRevoked={(inviteId) => {
                    if (renderScope !== accountScopeRef.current) return;
                    setInvites((current) =>
                      current.filter((i) => i.id !== inviteId),
                    );
                  }}
                  teamId={selectedTeam.id}
                />
              </div>
              <JoinRequestsPanel
                accessToken={accessToken}
                canManage={canManageMembers}
                joinRequests={joinRequests}
                key={`${renderScope}:${selectedTeam.id}`}
                onReviewed={(request) => {
                  if (
                    renderScope !== accountScopeRef.current ||
                    selectedTeamIdRef.current !== selectedTeam.id
                  ) {
                    return;
                  }
                  teamDetailRequestRef.current += 1;
                  setJoinRequests((current) =>
                    current.map((item) =>
                      item.id === request.id ? request : item,
                    ),
                  );
                }}
                onChanged={() =>
                  loadTeamDetail(selectedTeam.id, renderScope, {
                    preserveOnError: true,
                  })
                }
                teamId={selectedTeam.id}
              />
            </div>
          ) : selectedTeamId && loadingTeamId === selectedTeamId ? (
            <div className="flex min-h-64 items-center justify-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-6 text-sm font-medium text-slate-600">
              <Loader2 className="size-5 animate-spin" />
              Loading{" "}
              {teams.find((team) => team.id === selectedTeamId)?.name ??
                "selected team"}
              ...
            </div>
          ) : selectedTeamId ? (
            <EmptyState
              icon={<X className="size-5" />}
              title="Team details could not load"
              text="Refresh the selected team to try again."
            />
          ) : status === "loading" ? (
            <div className="flex min-h-64 items-center justify-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-6 text-sm font-medium text-slate-600">
              <Loader2 className="size-5 animate-spin" />
              Loading your teams...
            </div>
          ) : teams.length === 0 ? (
            <EmptyState
              actionLabel="Create team"
              icon={<Plus className="size-5" />}
              onAction={() => setIsCreateTeamOpen(true)}
              title="Create your first team"
              text="Teams bring tasks, members, chat, and future calls into one workspace."
            />
          ) : (
            <EmptyState
              icon={<UsersRound className="size-5" />}
              title="Select a team"
              text="Choose a team from your list to view its shared workspace."
            />
          )}
        </div>
      </div>

      <CreateTeamDialog
        accessToken={accessToken}
        isOpen={isCreateTeamOpen}
        onClose={() => setIsCreateTeamOpen(false)}
        onCreated={(team) => handleTeamCreated(team, renderScope)}
      />
    </section>
  );
}
