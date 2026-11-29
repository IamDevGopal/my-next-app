"use client";

import {
  ArrowUpRight,
  Compass,
  Inbox,
  LayoutGrid,
  ListTodo,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCcw,
  Settings2,
  ShieldCheck,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { WorkspaceTabs } from "@/components/ui/workspace-tabs";
import { useWorkspaceLocation } from "@/lib/navigation/use-workspace-location";
import { readWorkspaceId } from "@/lib/navigation/workspace-id";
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
  const location = useWorkspaceLocation();
  const requestedTeamId = readWorkspaceId(location.params?.get("team") ?? null);
  const requestedView = location.params?.get("view");
  const workspaceView =
    requestedView === "inbox" || requestedView === "discover"
      ? requestedView
      : "workspaces";
  const requestedTab = location.params?.get("tab") ?? "overview";
  const teamTab = [
    "overview",
    "tasks",
    "chat",
    "members",
    "access",
    "settings",
  ].includes(requestedTab)
    ? requestedTab
    : "overview";
  const accountKey = sessionVersion ?? accessToken;
  const [status, setStatus] = useState<TeamLoadStatus>("idle");
  const [teams, setTeams] = useState<TeamSummaryData[]>([]);
  const [teamsPageInfo, setTeamsPageInfo] = useState<PageInfoData | null>(null);
  const [isLoadingMoreTeams, setIsLoadingMoreTeams] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [selectedTeamState, setSelectedTeam] = useState<TeamDetailData | null>(
    null,
  );
  const selectedTeam =
    selectedTeamState?.id === requestedTeamId ? selectedTeamState : null;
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
    selectTeam(requestedTeamId, false);
    /* The URL owns selection; changing a detail tab must not reload the team. */
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [requestedTeamId, accountKey]);

  useEffect(() => {
    if (!selectedTeamId) {
      return;
    }

    void loadTeamDetail(selectedTeamId);
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [selectedTeamId]);

  function selectTeam(teamId: string | null, persist = true) {
    if (persist) location.update({ team: teamId, view: null, tab: null });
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

  const teamTabs = [
    { value: "overview", label: "Overview", icon: LayoutGrid },
    { value: "tasks", label: "Tasks", icon: ListTodo },
    { value: "chat", label: "Chat", icon: MessageSquare },
    { value: "members", label: "Members", icon: UsersRound },
    ...(canInviteMembers
      ? [{ value: "access", label: "Invites & access", icon: ShieldCheck }]
      : []),
    ...(canEditTeamSettings
      ? [{ value: "settings", label: "Settings", icon: Settings2 }]
      : []),
  ].map((tab) => ({ ...tab, href: location.href({ tab: tab.value }) }));

  return (
    <section className="workspace-panel min-w-0 overflow-hidden">
      <div className="workspace-toolbar">
        <div>
          <h2 className="workspace-title">Team spaces</h2>
          <p className="workspace-description">
            Work with your people. Keep each team&apos;s context together.
          </p>
        </div>
        <Button variant="primary" onClick={() => setIsCreateTeamOpen(true)}>
          <Plus className="size-4" />
          Create team
        </Button>
      </div>
      <WorkspaceTabs
        label="Team workspace sections"
        active={workspaceView}
        items={[
          {
            value: "workspaces",
            label: "My teams",
            icon: UsersRound,
            href: location.href({ view: null }),
          },
          {
            value: "inbox",
            label: "Invitations & requests",
            icon: Inbox,
            count: receivedInvites.filter(
              (invite) => invite.status === "PENDING",
            ).length,
            href: location.href({ view: "inbox" }),
          },
          {
            value: "discover",
            label: "Discover teams",
            icon: Compass,
            href: location.href({ view: "discover" }),
          },
        ]}
      />
      {message ? (
        <div className="p-4">
          <Feedback>{message}</Feedback>
        </div>
      ) : null}
      {workspaceView === "inbox" ? (
        <div className="space-y-6 p-4 sm:p-6">
          <header>
            <h3 className="workspace-title">Your team inbox</h3>
            <p className="workspace-description">
              Review invitations and follow the join requests you have sent.
            </p>
          </header>
          {receivedInvites.length ? (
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
          ) : (
            <div className="rounded-xl border border-dashed border-border p-8 text-center">
              <Inbox className="mx-auto mb-3 size-7 text-slate-300" />
              <p className="text-sm font-medium">No team invitations</p>
              <p className="mt-1 text-sm text-muted">
                Invitations from other teams will appear here.
              </p>
            </div>
          )}
          <MyJoinRequestsPanel
            accessToken={accessToken}
            isLoading={isMyJoinRequestsLoading}
            joinRequests={myJoinRequests}
            key={renderScope}
            pageInfo={myJoinRequestsPageInfo}
            onCancelled={(request) => {
              if (renderScope !== accountScopeRef.current) return;
              myJoinRequestsRequestRef.current += 1;
              setIsMyJoinRequestsLoading(false);
              setMyJoinRequests((current) =>
                current.map((item) =>
                  item.id === request.id ? request : item,
                ),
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
              )
                return;
              await loadMyJoinRequests(
                { append: true, cursor: myJoinRequestsPageInfo.nextCursor },
                renderScope,
              );
            }}
          />
        </div>
      ) : workspaceView === "discover" ? (
        <div className="p-4 sm:p-6">
          <DiscoverTeamsPanel
            accessToken={accessToken}
            isLoading={isDiscoverLoading}
            pageInfo={discoverPageInfo}
            teams={discoverableTeams}
            onChanged={async () => {
              if (renderScope !== accountScopeRef.current) return;
              await loadDiscoverableTeams(
                { query: discoverQuery },
                renderScope,
              );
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
        </div>
      ) : (
        <div className="min-h-[32rem] min-w-0">
          <aside
            aria-label="Your teams"
            className="min-w-0 border-b border-border bg-surface-muted/40 p-4 sm:p-6"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Your workspaces
              </h3>
              <Button
                variant="ghost"
                className="size-9 min-h-9 px-0"
                aria-label="Refresh teams"
                title="Refresh teams"
                onClick={() => void refreshSelectedTeam(renderScope)}
              >
                <RefreshCcw className="size-4" />
              </Button>
            </div>
            <TeamList
              isLoading={status === "loading"}
              onSelect={selectTeam}
              onCreate={() => setIsCreateTeamOpen(true)}
              selectedTeamId={selectedTeamId}
              teams={teams}
            />
            {teamsPageInfo?.hasNextPage ? (
              <Button
                className="mt-4 w-full"
                disabled={isLoadingMoreTeams || status === "loading"}
                onClick={() =>
                  void loadTeams(renderScope, teamsPageInfo.nextCursor)
                }
              >
                {isLoadingMoreTeams ? "Loading…" : "Load more teams"}
              </Button>
            ) : null}
          </aside>
          <div className="min-w-0">
            {status === "error" ? (
              <div className="p-6">
                <EmptyState
                  icon={<X className="size-5" />}
                  title="Teams could not load"
                  text="Refresh the workspace to try again."
                />
              </div>
            ) : selectedTeam ? (
              <>
                <header className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <UsersRound className="size-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="break-words text-xl font-semibold tracking-tight">
                      {selectedTeam.name}
                    </h3>
                    <p className="mt-1 text-xs text-muted">
                      {selectedTeam.membersCount} members
                      <span className="mx-2 text-slate-300">/</span>
                      <span className="capitalize">
                        {selectedTeam.currentUserRole.toLowerCase()}
                      </span>
                    </p>
                  </div>
                  <span className="rounded-full border border-border px-2.5 py-1 text-xs font-medium capitalize text-muted">
                    {selectedTeam.status.toLowerCase()}
                  </span>
                </header>
                <WorkspaceTabs
                  label="Selected team sections"
                  active={teamTab}
                  items={teamTabs}
                />
                <div className="min-w-0 p-4 sm:p-6">
                  {teamTab === "overview" ? (
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-sm font-semibold">
                          About this workspace
                        </h4>
                        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
                          {selectedTeam.description ||
                            "Your team's shared space for tasks, conversations and collaboration."}
                        </p>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3">
                        {[
                          {
                            tab: "tasks",
                            title: "Team tasks",
                            description: "Plan work and track progress",
                            icon: ListTodo,
                          },
                          {
                            tab: "chat",
                            title: "Team chat",
                            description: "Keep the conversation going",
                            icon: MessageSquare,
                          },
                          {
                            tab: "members",
                            title: "People",
                            description: "Meet your collaborators",
                            icon: UsersRound,
                          },
                        ].map((item) => (
                          <Link
                            key={item.tab}
                            href={location.href({ tab: item.tab })}
                            scroll={false}
                            className="group rounded-xl border border-border bg-surface p-4 transition hover:border-emerald-200 hover:bg-primary-soft/40"
                          >
                            <item.icon className="mb-5 size-5 text-primary" />
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-sm font-semibold">
                                {item.title}
                              </h4>
                              <ArrowUpRight className="size-4 text-slate-400 group-hover:text-primary" />
                            </div>
                            <p className="mt-1 text-xs leading-5 text-muted">
                              {item.description}
                            </p>
                          </Link>
                        ))}
                      </div>
                      <dl className="grid gap-4 rounded-xl bg-surface-muted p-4 text-sm sm:grid-cols-2">
                        <div>
                          <dt className="text-xs text-muted">
                            Workspace owner
                          </dt>
                          <dd className="mt-1 font-medium">
                            {selectedTeam.owner.name}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted">Visibility</dt>
                          <dd className="mt-1 font-medium capitalize">
                            {selectedTeam.visibility.toLowerCase()}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  ) : null}
                  {teamTab === "tasks" ? (
                    <TeamTasksPanel
                      accessToken={accessToken}
                      currentUserId={currentUserId}
                      currentUserRole={selectedTeam.currentUserRole}
                      teamId={selectedTeam.id}
                      teamName={selectedTeam.name}
                    />
                  ) : null}
                  {teamTab === "chat" ? (
                    selectedTeam.status === "ACTIVE" ? (
                      <TeamChatPanel
                        accessToken={accessToken}
                        teamId={selectedTeam.id}
                        teamName={selectedTeam.name}
                        currentUserId={currentUserId}
                      />
                    ) : (
                      <Feedback tone="neutral">
                        Chat is unavailable while the team is inactive.
                      </Feedback>
                    )
                  ) : null}
                  {teamTab === "members" ? (
                    <TeamMembersPanel
                      key={renderScope + ":" + selectedTeam.id}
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
                      onTeamUpdated={(team) =>
                        handleTeamUpdated(team, renderScope)
                      }
                      teamId={selectedTeam.id}
                    />
                  ) : null}
                  {teamTab === "access" && canInviteMembers ? (
                    <div className="space-y-6">
                      <TeamInvitePanel
                        accessToken={accessToken}
                        canInvite={canInviteMembers}
                        canRevoke={canRevokeInvites}
                        currentTime={inviteDisplayTime}
                        invites={invites}
                        teamId={selectedTeam.id}
                        onInviteCreated={(invite) => {
                          if (renderScope === accountScopeRef.current)
                            setInvites((current) => [invite, ...current]);
                        }}
                        onInviteRevoked={(inviteId) => {
                          if (renderScope === accountScopeRef.current)
                            setInvites((current) =>
                              current.filter(
                                (invite) => invite.id !== inviteId,
                              ),
                            );
                        }}
                      />
                      {canManageMembers ? (
                        <JoinRequestsPanel
                          accessToken={accessToken}
                          canManage={canManageMembers}
                          joinRequests={joinRequests}
                          key={renderScope + ":" + selectedTeam.id}
                          teamId={selectedTeam.id}
                          onReviewed={(request) => {
                            if (
                              renderScope !== accountScopeRef.current ||
                              selectedTeamIdRef.current !== selectedTeam.id
                            )
                              return;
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
                        />
                      ) : null}
                    </div>
                  ) : null}
                  {teamTab === "settings" && canEditTeamSettings ? (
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
                  ) : null}
                  {(teamTab === "settings" && !canEditTeamSettings) ||
                  (teamTab === "access" && !canInviteMembers) ? (
                    <Feedback tone="neutral">
                      Your role does not provide access to this section.
                    </Feedback>
                  ) : null}
                </div>
              </>
            ) : selectedTeamId && loadingTeamId === selectedTeamId ? (
              <div role="status" className="workspace-empty">
                <Loader2 className="size-6 animate-spin text-primary" />
                <p className="text-sm text-muted">Opening workspace…</p>
              </div>
            ) : selectedTeamId ? (
              <div className="p-6">
                <EmptyState
                  icon={<X className="size-5" />}
                  title="Team unavailable"
                  text="Your access may have changed. Refresh or choose another team."
                />
              </div>
            ) : status === "loading" ? (
              <div role="status" className="workspace-empty">
                <Loader2 className="size-6 animate-spin text-primary" />
                <p className="text-sm text-muted">Loading your workspaces…</p>
              </div>
            ) : (
              <div className="workspace-empty">
                <span className="flex size-16 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                  <UsersRound className="size-7" />
                </span>
                <h3 className="mt-2 text-lg font-semibold">
                  {teams.length
                    ? "Choose your workspace"
                    : "Great work starts with a team"}
                </h3>
                <p className="max-w-sm text-sm leading-6 text-muted">
                  {teams.length
                    ? "Select a team to find its tasks, conversations, people and settings in one organized space."
                    : "Create a team or discover an existing one to start collaborating."}
                </p>
                {!teams.length ? (
                  <Button
                    variant="primary"
                    onClick={() => setIsCreateTeamOpen(true)}
                  >
                    <Plus className="size-4" />
                    Create a team
                  </Button>
                ) : null}
              </div>
            )}
          </div>
        </div>
      )}
      <CreateTeamDialog
        accessToken={accessToken}
        isOpen={isCreateTeamOpen}
        onClose={() => setIsCreateTeamOpen(false)}
        onCreated={(team) => handleTeamCreated(team, renderScope)}
      />
    </section>
  );
}
