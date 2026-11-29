"use client";

import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";

import { ChevronDown, Loader2, Trash2, UsersRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { OnlineIndicator } from "@/features/presence/components/online-indicator";
import { UserAvatar } from "@/features/users/components/user-avatar";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  listTeamMembers,
  leaveTeam,
  removeTeamMember,
  updateTeamMember,
  transferTeamOwnership,
} from "../api/teams.api";
import type {
  PageInfoData,
  TeamDetailData,
  TeamMemberData,
} from "../types/team.type";
import { RoleBadge } from "./role-badge";
import { RoleChangeDialog } from "./role-change-dialog";

export interface TeamMembersPanelProps {
  accessToken: string;
  canManage: boolean;
  currentUserRole: TeamMemberData["role"];
  isUserOnline?: (userId: string) => boolean;
  onLeft: () => void;
  onMembershipChanged: () => Promise<void>;
  onTeamUpdated: (team: TeamDetailData) => void;
  teamId: string;
}

export function TeamMembersPanel({
  accessToken,
  canManage,
  currentUserRole,
  isUserOnline,
  onLeft,
  onMembershipChanged,
  onTeamUpdated,
  teamId,
}: TeamMembersPanelProps) {
  const [members, setMembers] = useState<TeamMemberData[]>([]);
  const [pageInfo, setPageInfo] = useState<PageInfoData | null>(null);
  const [isMembersLoading, setIsMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState<string | null>(null);
  const [roleChangeMember, setRoleChangeMember] =
    useState<TeamMemberData | null>(null);
  const [isRoleChangeBusy, setIsRoleChangeBusy] = useState(false);
  const [roleChangeError, setRoleChangeError] = useState<string | null>(null);
  const [isGovernanceBusy, setIsGovernanceBusy] = useState(false);
  const [removingMemberIds, setRemovingMemberIds] = useState<Set<string>>(
    new Set(),
  );
  const [removalErrors, setRemovalErrors] = useState<Record<string, string>>(
    {},
  );
  const removalLocksRef = useRef(new Set<string>());
  const membersRequestRef = useRef(0);
  const membersScopeRef = useRef(0);

  useEffect(() => {
    const scope = ++membersScopeRef.current;
    void loadMembers({}, scope);
    return () => {
      membersScopeRef.current += 1;
      membersRequestRef.current += 1;
    };
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [accessToken, teamId]);

  async function loadMembers(
    params: { append?: boolean; cursor?: string | null } = {},
    scope = membersScopeRef.current,
  ) {
    if (scope !== membersScopeRef.current) return;
    const requestId = ++membersRequestRef.current;
    const isCurrentRequest = () =>
      scope === membersScopeRef.current &&
      requestId === membersRequestRef.current;

    setIsMembersLoading(true);
    setMembersError(null);

    try {
      const response = await listTeamMembers(accessToken, teamId, {
        cursor: params.cursor,
        limit: 20,
      });
      if (!isCurrentRequest()) return;
      setMembers((current) =>
        params.append
          ? [
              ...current,
              ...response.data.members.filter(
                (member) => !current.some((item) => item.id === member.id),
              ),
            ]
          : response.data.members,
      );
      setPageInfo(response.data.pageInfo);
    } catch (error) {
      if (!isCurrentRequest()) return;
      setMembersError(getErrorMessage(error));
    } finally {
      if (isCurrentRequest()) setIsMembersLoading(false);
    }
  }

  async function handleRoleChange(memberId: string, role: "EDITOR" | "VIEWER") {
    if (removalLocksRef.current.size > 0) return;
    setIsRoleChangeBusy(true);

    try {
      await updateTeamMember(accessToken, teamId, memberId, {
        role,
      });
      await loadMembers();
      await onMembershipChanged();
      setRoleChangeMember(null);
    } catch (error) {
      setRoleChangeError(getErrorMessage(error));
    } finally {
      setIsRoleChangeBusy(false);
    }
  }

  async function handleRemove(memberId: string) {
    const member = members.find((item) => item.id === memberId);
    if (
      !canManage ||
      !member ||
      member.role === "OWNER" ||
      isGovernanceBusy ||
      isRoleChangeBusy ||
      isMembersLoading ||
      membersError !== null ||
      removalLocksRef.current.has(memberId)
    ) {
      return;
    }

    const confirmed = window.confirm(
      "Remove this member from the team? This action can be undone by re-inviting them.",
    );

    if (!confirmed) {
      return;
    }

    const scope = membersScopeRef.current;
    removalLocksRef.current.add(memberId);
    setRemovingMemberIds(new Set(removalLocksRef.current));
    setRemovalErrors((current) => ({ ...current, [memberId]: "" }));

    try {
      await removeTeamMember(accessToken, teamId, memberId);
      if (scope !== membersScopeRef.current) return;
      membersRequestRef.current += 1;
      setMembers((current) => current.filter((item) => item.id !== memberId));
    } catch (error) {
      if (scope !== membersScopeRef.current) return;
      setRemovalErrors((current) => ({
        ...current,
        [memberId]: `${member.user.name}: ${getErrorMessage(error)}`,
      }));
    }

    /* Re-read after either outcome: a failed response may follow a committed removal. */
    try {
      if (scope !== membersScopeRef.current) return;
      await loadMembers({}, scope);
      if (scope !== membersScopeRef.current) return;
      await onMembershipChanged();
    } catch (error) {
      if (scope !== membersScopeRef.current) return;
      setMembersError(
        `Team details could not refresh: ${getErrorMessage(error)}`,
      );
    } finally {
      if (scope === membersScopeRef.current) {
        removalLocksRef.current.delete(memberId);
        setRemovingMemberIds(new Set(removalLocksRef.current));
      }
    }
  }

  async function refreshMembers() {
    const scope = membersScopeRef.current;
    await loadMembers({}, scope);
    if (scope !== membersScopeRef.current) return;
    try {
      await onMembershipChanged();
    } catch (error) {
      if (scope !== membersScopeRef.current) return;
      setMembersError(getErrorMessage(error));
    }
  }

  async function handleTransferOwnership(member: TeamMemberData) {
    if (removalLocksRef.current.size > 0) return;
    const confirmed = window.confirm(
      `Transfer team ownership to ${member.user.name}? You will become an editor.`,
    );

    if (!confirmed) return;

    setIsGovernanceBusy(true);
    setMembersError(null);

    try {
      const response = await transferTeamOwnership(
        accessToken,
        teamId,
        member.id,
      );
      onTeamUpdated(response.data.team);
      await loadMembers();
    } catch (error) {
      setMembersError(getErrorMessage(error));
    } finally {
      setIsGovernanceBusy(false);
    }
  }

  async function handleLeaveTeam() {
    const confirmed = window.confirm(
      "Leave this team? You will lose access to its tasks and chat.",
    );

    if (!confirmed) return;

    setIsGovernanceBusy(true);
    setMembersError(null);

    try {
      await leaveTeam(accessToken, teamId);
      onLeft();
    } catch (error) {
      setMembersError(getErrorMessage(error));
    } finally {
      setIsGovernanceBusy(false);
    }
  }

  return (
    <section className="min-w-0 rounded-lg border border-border p-3 sm:p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-foreground">Members</h3>
        <div className="flex items-center gap-2">
          {currentUserRole !== "OWNER" ? (
            <button
              className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-60"
              disabled={isGovernanceBusy}
              onClick={() => void handleLeaveTeam()}
              type="button"
            >
              Leave team
            </button>
          ) : null}
          <UsersRound className="size-5 text-slate-400" />
        </div>
      </div>
      <DataTable
        className="mt-4"
        label="Team members"
        columns={["Member", "Role", "Joined", "Actions"]}
      >
        {members.map((member) => (
          <DataTableRow key={member.id}>
            <DataTableCell label="Member" primary>
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative shrink-0">
                  <UserAvatar
                    avatarUrl={member.user.avatarUrl}
                    name={member.user.name}
                    size="sm"
                  />
                  {isUserOnline ? (
                    <div className="absolute -bottom-0.5 -right-0.5">
                      <OnlineIndicator
                        isOnline={isUserOnline(member.user.id)}
                        size="sm"
                      />
                    </div>
                  ) : null}
                </div>
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-semibold text-foreground">
                    {member.user.name}
                  </h4>
                  <p className="truncate text-xs text-muted">
                    {member.user.username
                      ? `@${member.user.username}`
                      : (member.user.profile?.headline ?? "Team member")}
                  </p>
                </div>
              </div>
            </DataTableCell>
            <DataTableCell label="Role">
              {canManage && member.role !== "OWNER" ? (
                <button
                  className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-surface-muted disabled:opacity-60"
                  disabled={removingMemberIds.size > 0 || isGovernanceBusy}
                  onClick={() => setRoleChangeMember(member)}
                  title="Change role"
                  type="button"
                >
                  <RoleBadge role={member.role} showTooltip={false} />
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 text-primary"
                  />
                </button>
              ) : (
                <RoleBadge role={member.role} />
              )}
            </DataTableCell>
            <DataTableCell label="Joined">
              <time dateTime={member.joinedAt} className="text-xs text-muted">
                {new Date(member.joinedAt).toLocaleDateString([], {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </time>
            </DataTableCell>
            <DataTableCell label="Actions" wide>
              <div className="flex flex-wrap items-center gap-2">
                {canManage && member.role !== "OWNER" ? (
                  <>
                    <button
                      className="min-h-10 rounded-md border border-emerald-200 bg-surface px-2.5 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary-soft disabled:opacity-60"
                      disabled={
                        isGovernanceBusy ||
                        isRoleChangeBusy ||
                        removingMemberIds.size > 0
                      }
                      onClick={() => void handleTransferOwnership(member)}
                      type="button"
                    >
                      Make owner
                    </button>
                    <button
                      className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-rose-200 bg-surface text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
                      disabled={
                        removingMemberIds.has(member.id) ||
                        isGovernanceBusy ||
                        isRoleChangeBusy ||
                        isMembersLoading ||
                        membersError !== null
                      }
                      onClick={() => void handleRemove(member.id)}
                      title="Remove member"
                      aria-label={`Remove ${member.user.name} from team`}
                      type="button"
                    >
                      {removingMemberIds.has(member.id) ? (
                        <Loader2
                          aria-label="Removing member"
                          className="size-4 animate-spin"
                        />
                      ) : (
                        <Trash2 className="size-4" />
                      )}
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-muted">
                    {member.role === "OWNER" ? "Workspace owner" : "No actions"}
                  </span>
                )}
              </div>
            </DataTableCell>
          </DataTableRow>
        ))}
      </DataTable>

      {membersError ? (
        <div className="mt-3 space-y-2">
          <p className="text-sm font-medium text-rose-600" role="alert">
            {membersError}
          </p>
          <button
            className="text-sm font-semibold text-primary disabled:opacity-60"
            disabled={isMembersLoading || removingMemberIds.size > 0}
            onClick={() => void refreshMembers()}
            type="button"
          >
            Refresh members
          </button>
        </div>
      ) : null}
      {Object.entries(removalErrors).map(([memberId, error]) =>
        error ? (
          <p
            className="mt-3 text-sm font-medium text-rose-600"
            key={memberId}
            role="alert"
          >
            {error}
          </p>
        ) : null,
      )}

      {pageInfo?.hasNextPage ? (
        <button
          className="mt-4 rounded-md border border-border bg-surface px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60"
          disabled={
            isMembersLoading ||
            removingMemberIds.size > 0 ||
            membersError !== null
          }
          onClick={() =>
            void loadMembers({ append: true, cursor: pageInfo.nextCursor })
          }
          type="button"
        >
          {isMembersLoading ? "Loading…" : "Load more members"}
        </button>
      ) : null}

      {isMembersLoading && members.length === 0 ? (
        <p className="mt-4 text-sm text-muted">Loading members…</p>
      ) : null}

      {roleChangeError ? (
        <p className="mt-3 text-sm font-medium text-rose-600">
          {roleChangeError}
        </p>
      ) : null}

      {roleChangeMember ? (
        <RoleChangeDialog
          isBusy={isRoleChangeBusy}
          isOpen={true}
          member={roleChangeMember}
          onClose={() => {
            setRoleChangeMember(null);
            setRoleChangeError(null);
          }}
          onConfirm={handleRoleChange}
        />
      ) : null}
    </section>
  );
}
