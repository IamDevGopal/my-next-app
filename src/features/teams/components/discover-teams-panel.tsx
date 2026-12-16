"use client";
import {
  hasTableFilters,
  defaultTableQuery,
  TableToolbar,
  TablePagination,
} from "@/components/ui/table-controls";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";

import { OwnerLabel } from "@/components/ui/owner-label";

import { useCursorList } from "@/lib/hooks/use-cursor-list";
import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";

import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";

import { Loader2, UserPlus } from "lucide-react";
import { useState } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { discoverTeams, createJoinRequest } from "../api/teams.api";
import type { TeamDiscoveryData } from "../types/team.type";
import { formatEnum } from "../helpers/team-display.helper";
import { StatusPill } from "./team-workspace-controls";

export interface DiscoverTeamsPanelProps {
  accessToken: string;
}

export function DiscoverTeamsPanel({ accessToken }: DiscoverTeamsPanelProps) {
  const workspace = useWorkspace();
  const [tableQuery, setTableQuery] = useState(defaultTableQuery);
  const list = useCursorList(
    JSON.stringify([accessToken, workspace.id, tableQuery]),
    async (cursor, signal) => {
      const response = await discoverTeams(
        accessToken,
        {
          cursor,
          q: tableQuery.q || undefined,
          limit: tableQuery.limit,
          sortBy: tableQuery.sortBy,
          sortOrder: tableQuery.sortOrder,
          visibility: (tableQuery.filters.visibility || undefined) as
            | "PUBLIC"
            | "INTERNAL"
            | undefined,
          joinPolicy: (tableQuery.filters.joinPolicy || undefined) as
            | import("../types/team.type").TeamJoinPolicy
            | undefined,
        },
        signal,
      );
      return {
        items: response.data.teams,
        nextCursor: response.data.pageInfo.nextCursor,
      };
    },
    (team) => team.id,
  );
  const teams = list.items;
  const isLoading = list.loading;
  const [messageByTeamId, setMessageByTeamId] = useState<
    Record<string, string>
  >({});
  const [busyTeamId, setBusyTeamId] = useState<string | null>(null);
  async function requestToJoin(team: TeamDiscoveryData) {
    setBusyTeamId(team.id);
    setMessageByTeamId((current) => ({ ...current, [team.id]: "" }));

    try {
      await createJoinRequest(accessToken, team.id);
      setMessageByTeamId((current) => ({
        ...current,
        [team.id]: "Request sent.",
      }));
      await list.reload();
    } catch (error) {
      setMessageByTeamId((current) => ({
        ...current,
        [team.id]: getErrorMessage(error),
      }));
    } finally {
      setBusyTeamId(null);
    }
  }

  return (
    <section className="min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Discover teams
          </h3>
          <p className="mt-1 text-sm text-muted">
            Find public/internal teams and request access.
          </p>
        </div>
      </div>
      <TableToolbar
        onRefresh={() => void list.reload()}
        refreshing={list.loading}
        label="Discover teams"
        value={tableQuery}
        onChange={setTableQuery}
        sorts={[
          { value: "createdAt", label: "Created" },
          { value: "name", label: "Name" },
        ]}
        filters={[
          {
            key: "visibility",
            label: "Visibility",
            options: [
              { value: "PUBLIC", label: "Public" },
              { value: "INTERNAL", label: "Internal" },
            ],
          },
          {
            key: "joinPolicy",
            label: "Join policy",
            options: [
              { value: "INVITE_ONLY", label: "Invite only" },
              { value: "REQUEST_ONLY", label: "Request only" },
              { value: "INVITE_OR_REQUEST", label: "Invite or request" },
            ],
          },
        ]}
      />
      {list.error && (
        <p role="alert" className="text-sm text-danger">
          {list.error}
        </p>
      )}
      <div className="mt-4">
        {teams.length > 0 ? (
          <DataTable
            label="Discover teams"
            sort={{
              key: tableQuery.sortBy,
              direction: tableQuery.sortOrder,
              columns: { Team: "name" },
              onChange: (sortBy, sortOrder) =>
                setTableQuery((current) => ({ ...current, sortBy, sortOrder })),
            }}
            columns={["Team", "Join policy", "Members", "Action"]}
          >
            {teams.map((team) => {
              const cannotRequest =
                team.joinPolicy === "INVITE_ONLY" ||
                team.pendingJoinRequestId !== null;

              return (
                <DataTableRow key={team.id}>
                  <DataTableCell label="Team" primary>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {team.name}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {formatEnum(team.visibility)} · {team.membersCount}{" "}
                          members
                        </p>
                      </div>
                    </div>
                    {team.description ? (
                      <p className="mt-2 line-clamp-2 text-sm text-muted">
                        {team.description}
                      </p>
                    ) : null}
                    <p className="min-w-0 truncate text-xs text-muted">
                      <OwnerLabel>Owner: {team.owner.name}</OwnerLabel>
                    </p>
                  </DataTableCell>
                  <DataTableCell label="Join policy">
                    <StatusPill value={team.joinPolicy} />
                  </DataTableCell>
                  <DataTableCell label="Members">
                    <span className="tabular-nums text-muted">
                      {team.membersCount}
                    </span>
                  </DataTableCell>
                  <DataTableCell label="Action" wide>
                    <IconButton
                      label={
                        team.pendingJoinRequestId
                          ? `Join request pending for ${team.name}`
                          : `Request to join ${team.name}`
                      }
                      disabled={cannotRequest || busyTeamId === team.id}
                      onClick={() => void requestToJoin(team)}
                      type="button"
                    >
                      {busyTeamId === team.id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <UserPlus className="size-4" />
                      )}
                    </IconButton>
                    {messageByTeamId[team.id] ? (
                      <p className="mt-2 text-xs font-medium text-muted">
                        {messageByTeamId[team.id]}
                      </p>
                    ) : null}
                  </DataTableCell>
                </DataTableRow>
              );
            })}
          </DataTable>
        ) : null}
        {isLoading && (
          <p role="status" className="text-sm text-muted">
            Searching teams…
          </p>
        )}
        {!isLoading && !list.error && teams.length === 0 && (
          <EmptyState
            filtered={hasTableFilters(tableQuery)}
            title="No discoverable teams"
            description="Teams available to request access will appear here."
          />
        )}
        <TablePagination
          count={teams.length}
          hasMore={Boolean(list.nextCursor)}
          loading={list.loading}
          onRetry={() => void list.reload()}
          onLoadMore={() => void list.more()}
          error={list.error}
        />
      </div>
    </section>
  );
}
