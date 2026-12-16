"use client";

import type { ComponentProps } from "react";
import { OwnerLabel } from "@/components/ui/owner-label";

import {
  ArrowUpRight,
  Check,
  ListTodo,
  MessageSquare,
  UsersRound,
} from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";
import { ArchiveRestore } from "lucide-react";
import type { TeamSummaryData } from "../types/team.type";
import { RoleBadge } from "./role-badge";

export interface TeamListProps {
  onRestore?: (teamId: string) => void;
  restoringId?: string | null;
  isLoading: boolean;
  filtered?: boolean;
  onOpenSection?: (teamId: string, tab: string) => void;
  error?: string | null;
  sort?: ComponentProps<typeof DataTable>["sort"];
  onSelect: (teamId: string) => void;
  selectedTeamId: string | null;
  teams: TeamSummaryData[];
}

export function TeamList({
  onRestore,
  restoringId,
  isLoading,
  filtered = false,
  onOpenSection,
  error,
  sort,
  onSelect,
  selectedTeamId,
  teams,
}: TeamListProps) {
  return (
    <div
      className="mt-4 space-y-2"
      role="region"
      aria-label="Teams in this workspace"
      tabIndex={0}
    >
      {isLoading ? (
        <div className="h-20 animate-pulse rounded-ui bg-slate-100" />
      ) : null}
      {teams.length ? (
        <DataTable
          label="Your teams"
          sort={sort}
          columns={[
            "Team",
            "Team owner",
            "Your team role",
            "Members",
            "Actions",
          ]}
          className="workspace-records"
        >
          {teams.map((team) => (
            <DataTableRow
              key={team.id}
              className={selectedTeamId === team.id ? "bg-primary-soft/60" : ""}
            >
              <DataTableCell label="Team" primary>
                <button
                  className="min-h-10 text-left font-semibold hover:text-primary"
                  aria-current={selectedTeamId === team.id ? "page" : undefined}
                  disabled={team.status === "ARCHIVED"}
                  onClick={() => onSelect(team.id)}
                  type="button"
                >
                  {team.name}
                </button>
                <p className="mt-1 line-clamp-2 max-w-sm text-xs text-muted">
                  {team.description || "No description"}
                </p>
              </DataTableCell>
              <DataTableCell label="Team owner">
                <span className="font-medium">
                  {team.owner ? (
                    <OwnerLabel>{team.owner.name}</OwnerLabel>
                  ) : (
                    "Open team details"
                  )}
                </span>
              </DataTableCell>
              <DataTableCell label="Your team role">
                <RoleBadge role={team.currentUserRole} />
                {team.status === "ARCHIVED" && (
                  <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-muted">
                    Archived
                  </span>
                )}
              </DataTableCell>
              <DataTableCell label="Members">
                <span className="text-sm tabular-nums text-muted">
                  {team.membersCount}
                </span>
              </DataTableCell>
              <DataTableCell label="Actions" wide>
                <div className="flex items-center gap-1">
                  {team.status === "ARCHIVED" ? (
                    team.currentUserRole === "OWNER" && onRestore ? (
                      <IconButton
                        label={"Restore " + team.name}
                        disabled={Boolean(restoringId)}
                        onClick={() => onRestore(team.id)}
                      >
                        <ArchiveRestore className="size-4" />
                      </IconButton>
                    ) : (
                      <span className="text-xs text-muted">
                        Owner can restore
                      </span>
                    )
                  ) : (
                    <>
                      <IconButton
                        label={"Open " + team.name}
                        onClick={() => onSelect(team.id)}
                        type="button"
                      >
                        {selectedTeamId === team.id ? (
                          <Check aria-hidden="true" className="size-4" />
                        ) : (
                          <ArrowUpRight aria-hidden="true" className="size-4" />
                        )}
                      </IconButton>
                      {onOpenSection && (
                        <>
                          <IconButton
                            label={"Tasks in " + team.name}
                            onClick={() => onOpenSection(team.id, "tasks")}
                          >
                            <ListTodo aria-hidden="true" className="size-4" />
                          </IconButton>
                          <IconButton
                            label={"Chat in " + team.name}
                            onClick={() => onOpenSection(team.id, "chat")}
                          >
                            <MessageSquare
                              aria-hidden="true"
                              className="size-4"
                            />
                          </IconButton>
                          <IconButton
                            label={"Members of " + team.name}
                            onClick={() => onOpenSection(team.id, "members")}
                          >
                            <UsersRound aria-hidden="true" className="size-4" />
                          </IconButton>
                        </>
                      )}
                    </>
                  )}
                </div>
              </DataTableCell>
            </DataTableRow>
          ))}
        </DataTable>
      ) : null}
      {!isLoading && !error && teams.length === 0 ? (
        <EmptyState
          icon={<UsersRound />}
          filtered={filtered}
          title="No teams yet"
          description="Create a team, accept an invitation or discover a team to start collaborating."
        />
      ) : null}
    </div>
  );
}
