"use client";

import { Plus } from "lucide-react";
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
    <div className="mt-4 space-y-2">
      {isLoading ? (
        <div className="h-20 animate-pulse rounded-md bg-slate-100" />
      ) : null}
      {teams.map((team) => (
        <button
          className={`w-full min-w-0 rounded-md border px-3 py-3 text-left transition ${
            selectedTeamId === team.id
              ? "border-emerald-300 bg-primary-soft"
              : "border-border bg-surface hover:bg-surface-muted"
          }`}
          aria-current={selectedTeamId === team.id ? "page" : undefined}
          key={team.id}
          onClick={() => onSelect(team.id)}
          type="button"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="truncate text-sm font-semibold text-foreground">
              {team.name}
            </p>
            <RoleBadge role={team.currentUserRole} />
          </div>
          <p className="mt-1 text-xs text-muted">
            {team.membersCount} member{team.membersCount === 1 ? "" : "s"}
          </p>
        </button>
      ))}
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
