"use client";

import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";

import { Loader2, Search, UserPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { createJoinRequest } from "../api/teams.api";
import type { PageInfoData, TeamDiscoveryData } from "../types/team.type";
import { formatEnum } from "../helpers/team-display.helper";
import { StatusPill } from "./team-workspace-controls";

export interface DiscoverTeamsPanelProps {
  accessToken: string;
  isLoading: boolean;
  onLoadMore: () => void | Promise<void>;
  teams: TeamDiscoveryData[];
  onChanged: () => void | Promise<void>;
  onSearch: (query?: string) => void | Promise<void>;
  pageInfo: PageInfoData | null;
}

export function DiscoverTeamsPanel({
  accessToken,
  isLoading,
  onLoadMore,
  teams,
  onChanged,
  onSearch,
  pageInfo,
}: DiscoverTeamsPanelProps) {
  const [query, setQuery] = useState("");
  const isInitialSearch = useRef(true);
  const onSearchRef = useRef(onSearch);
  const [messageByTeamId, setMessageByTeamId] = useState<
    Record<string, string>
  >({});
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const [busyTeamId, setBusyTeamId] = useState<string | null>(null);
  const isSearchTooShort = query.trim().length > 0 && query.trim().length < 3;

  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    if (isInitialSearch.current) {
      isInitialSearch.current = false;
      return;
    }

    const normalizedQuery = query.trim();
    if (normalizedQuery.length > 0 && normalizedQuery.length < 3) {
      setSearchMessage("Enter at least 3 characters to search teams.");
      return;
    }

    setSearchMessage(null);

    const timeoutId = window.setTimeout(() => {
      void onSearchRef.current(normalizedQuery || undefined);
    }, 350);

    return () => window.clearTimeout(timeoutId);
  }, [query]);

  async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedQuery = query.trim();
    if (normalizedQuery.length > 0 && normalizedQuery.length < 3) {
      setSearchMessage("Enter at least 3 characters to search teams.");
      return;
    }

    setSearchMessage(null);
    await onSearch(normalizedQuery || undefined);
  }

  async function requestToJoin(team: TeamDiscoveryData) {
    setBusyTeamId(team.id);
    setMessageByTeamId((current) => ({ ...current, [team.id]: "" }));

    try {
      await createJoinRequest(accessToken, team.id);
      setMessageByTeamId((current) => ({
        ...current,
        [team.id]: "Request sent.",
      }));
      await onChanged();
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
            Find public/internal teams and request access. Search requires at
            least 3 characters.
          </p>
        </div>
        <form className="flex min-w-0 gap-2 sm:w-80" onSubmit={handleSearch}>
          <input
            className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-emerald-600 focus:ring-3 focus:ring-emerald-100"
            minLength={3}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search teams"
            aria-label="Search discoverable teams"
            value={query}
          />
          <button
            className="inline-flex size-10 items-center justify-center rounded-md bg-slate-950 text-white"
            disabled={isLoading || isSearchTooShort}
            title="Search teams"
            type="submit"
          >
            <Search className="size-4" />
          </button>
        </form>
      </div>
      {searchMessage ? (
        <p className="mt-2 text-sm font-medium text-amber-700">
          {searchMessage}
        </p>
      ) : null}
      <div className="mt-4">
        {teams.length > 0 && !isSearchTooShort ? (
          <DataTable
            label="Discover teams"
            columns={["Team", "Join policy", "Members", "Action"]}
          >
            {isSearchTooShort
              ? null
              : teams.map((team) => {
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
                              {formatEnum(team.visibility)} ·{" "}
                              {team.membersCount} members
                            </p>
                          </div>
                        </div>
                        {team.description ? (
                          <p className="mt-2 line-clamp-2 text-sm text-muted">
                            {team.description}
                          </p>
                        ) : null}
                        <p className="min-w-0 truncate text-xs text-muted">
                          Owner: {team.owner.name}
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
                        <button
                          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={cannotRequest || busyTeamId === team.id}
                          onClick={() => void requestToJoin(team)}
                          type="button"
                        >
                          {busyTeamId === team.id ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <UserPlus className="size-4" />
                          )}
                          {team.pendingJoinRequestId ? "Requested" : "Request"}
                        </button>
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
        {!isSearchTooShort && teams.length === 0 ? (
          <p className="text-sm text-muted">
            {isLoading ? "Searching teams..." : "No discoverable teams found."}
          </p>
        ) : null}
        {!isSearchTooShort && pageInfo?.hasNextPage ? (
          <button
            className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-surface px-3 text-sm font-semibold text-slate-800 transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isLoading}
            onClick={() => void onLoadMore()}
            type="button"
          >
            {isLoading ? <Loader2 className="size-4 animate-spin" /> : null}
            Load more teams
          </button>
        ) : null}
      </div>
    </section>
  );
}
