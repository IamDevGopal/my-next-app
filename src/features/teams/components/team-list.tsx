"use client";

import { ArrowUpRight, Check, Plus } from "lucide-react";
import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";
import type { TeamSummaryData } from "../types/team.type";
import { RoleBadge } from "./role-badge";

export interface TeamListProps {
  isLoading: boolean;
  onCreate: () => void;
  onSelect: (teamId: string) => void;
  selectedTeamId: string | null;
  teams: TeamSummaryData[];
}

export function TeamList({
  isLoading,
  onCreate,
  onSelect,
  selectedTeamId,
  teams,
}: TeamListProps) {
  return (
    <div
      className="mt-4 max-h-96 space-y-2 overflow-y-auto p-1"
      role="region"
      aria-label="Team workspace list"
      tabIndex={0}
    >
      {isLoading ? (
        <div className="h-20 animate-pulse rounded-md bg-slate-100" />
      ) : null}
      {teams.length ? (
        <DataTable
          label="Your team workspaces"
          columns={["Workspace", "Your role", "Members", "Action"]}
        >
          {teams.map((team) => (
            <DataTableRow
              key={team.id}
              className={selectedTeamId === team.id ? "bg-primary-soft/60" : ""}
            >
              <DataTableCell label="Workspace" primary>
                <button
                  className="min-h-10 text-left font-semibold hover:text-primary"
                  aria-current={selectedTeamId === team.id ? "page" : undefined}
                  onClick={() => onSelect(team.id)}
                  type="button"
                >
                  {team.name}
                </button>
                <p className="mt-1 text-xs text-muted">
                  {team.description || "Team workspace"}
                </p>
              </DataTableCell>
              <DataTableCell label="Your role">
                <RoleBadge role={team.currentUserRole} />
              </DataTableCell>
              <DataTableCell label="Members">
                <span className="text-sm tabular-nums text-muted">
                  {team.membersCount}
                </span>
              </DataTableCell>
              <DataTableCell label="Action" wide>
                <button
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-primary hover:bg-primary-soft"
                  aria-label={`Open ${team.name}`}
                  onClick={() => onSelect(team.id)}
                  type="button"
                >
                  {selectedTeamId === team.id ? (
                    <Check aria-hidden="true" className="size-4" />
                  ) : (
                    <ArrowUpRight aria-hidden="true" className="size-4" />
                  )}
                  {selectedTeamId === team.id ? "Selected" : "Open workspace"}
                </button>
              </DataTableCell>
            </DataTableRow>
          ))}
        </DataTable>
      ) : null}
      {!isLoading && teams.length === 0 ? (
        <div className="rounded-md border border-dashed border-slate-300 p-3">
          <p className="text-sm text-muted">No teams yet.</p>
          <button
            className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
            onClick={onCreate}
            type="button"
          >
            <Plus className="size-4" />
            Create team
          </button>
        </div>
      ) : null}
    </div>
  );
}
