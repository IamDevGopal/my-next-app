"use client";

import Link from "next/link";
import { ArrowUpRight, Search, UsersRound } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { searchUsers } from "../api/users.api";
import type { PublicUserData } from "../types/user.type";
import { UserAvatar } from "./user-avatar";
import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";

interface UserSearchPanelProps {
  accessToken: string;
}

export function UserSearchPanel({ accessToken }: UserSearchPanelProps) {
  const searchInputId = useId();
  const searchHintId = `${searchInputId}-hint`;
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<PublicUserData[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<"neutral" | "danger">(
    "neutral",
  );
  const [isSearching, setIsSearching] = useState(false);
  const searchMessageId = `${searchInputId}-message`;
  const searchControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      searchControllerRef.current?.abort();
    };
  }, []);

  async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    searchControllerRef.current?.abort();
    searchControllerRef.current = null;
    setIsSearching(false);
    const normalizedQuery = query.trim();

    if (normalizedQuery.length < 3) {
      setUsers([]);
      setMessage("Type at least 3 characters.");
      setMessageTone("danger");
      return;
    }

    if (normalizedQuery.length > 80) {
      setUsers([]);
      setMessage("Search by name or username using 80 characters or fewer.");
      setMessageTone("danger");
      return;
    }

    setIsSearching(true);
    setMessage(null);
    setMessageTone("neutral");
    const controller = new AbortController();
    searchControllerRef.current = controller;

    try {
      const response = await searchUsers({
        accessToken,
        query: normalizedQuery,
        limit: 8,
        signal: controller.signal,
      });
      if (controller.signal.aborted) {
        return;
      }
      setUsers(response.data.users);
      setMessage(response.data.users.length === 0 ? "No users found." : null);
      setMessageTone("neutral");
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }
      setUsers([]);
      setMessage(getErrorMessage(error));
      setMessageTone("danger");
    } finally {
      if (searchControllerRef.current === controller) {
        searchControllerRef.current = null;
        setIsSearching(false);
      }
    }
  }

  return (
    <section className="workspace-panel p-5 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">People</h2>
          <p className="mt-1 text-sm text-muted">
            Find people to collaborate with
          </p>
        </div>
        <div className="flex size-10 items-center justify-center rounded-md bg-primary-soft text-primary">
          <Search className="size-5" />
        </div>
      </div>

      <form className="mt-5 flex gap-2" onSubmit={handleSearch}>
        <label className="sr-only" htmlFor={searchInputId}>
          Search users by name or username
        </label>
        <input
          id={searchInputId}
          aria-describedby={
            message ? `${searchHintId} ${searchMessageId}` : searchHintId
          }
          aria-invalid={Boolean(message && messageTone === "danger")}
          className="workspace-field min-w-0 flex-1"
          maxLength={80}
          onChange={(event) => {
            searchControllerRef.current?.abort();
            setQuery(event.target.value);
          }}
          placeholder="Search by name or username"
          type="search"
          value={query}
        />
        <button
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-slate-950 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
          disabled={isSearching}
          aria-label="Search users"
          type="submit"
          title="Search users"
        >
          <Search className="size-4" />
        </button>
      </form>
      {isSearching ? (
        <p role="status" className="mt-3 text-sm text-muted">
          Finding people…
        </p>
      ) : null}
      <p className="mt-2 text-xs text-muted" id={searchHintId}>
        Enter 3–80 characters. Email search is not supported. Up to 8 matches
        are shown; narrow your search for more specific results.
      </p>

      {!users.length && !message && !isSearching ? (
        <div className="workspace-empty">
          <UsersRound aria-hidden="true" className="size-9 text-slate-300" />
          <h3 className="text-base font-semibold">
            Find your next collaborator
          </h3>
          <p className="max-w-sm text-sm leading-6 text-muted">
            Search by name or username to discover people. Connect through a
            chat request when you are ready.
          </p>
        </div>
      ) : null}
      <div className="mt-5 space-y-4">
        {users.length ? (
          <DataTable
            label="People search results"
            columns={["Person", "Username", "About"]}
          >
            {users.map((user) => (
              <DataTableRow key={user.id}>
                <DataTableCell label="Person" primary>
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar
                      avatarUrl={user.avatarUrl}
                      name={user.name}
                      size="sm"
                    />
                    <h3 className="truncate text-sm font-semibold text-foreground">
                      {user.name}
                    </h3>
                  </div>
                </DataTableCell>
                <DataTableCell label="Username">
                  <span className="text-sm text-muted">
                    {user.username ? `@${user.username}` : "Not set"}
                  </span>
                </DataTableCell>
                <DataTableCell label="About">
                  <p className="text-xs leading-5 text-muted">
                    {user.profile?.headline ?? "TaskFlow member"}
                  </p>
                </DataTableCell>
              </DataTableRow>
            ))}
          </DataTable>
        ) : null}
        {users.length ? (
          <Link
            href="/dashboard/chat?view=requests"
            className="inline-flex items-center gap-2 self-start rounded-lg bg-primary-soft p-3 text-sm font-semibold text-primary"
          >
            Open chat requests
            <ArrowUpRight className="size-4" />
          </Link>
        ) : null}
        {message ? (
          <p
            className={`text-sm font-medium ${
              messageTone === "danger" ? "text-rose-600" : "text-muted"
            }`}
            id={searchMessageId}
            aria-live={messageTone === "danger" ? "assertive" : "polite"}
            role={messageTone === "danger" ? "alert" : "status"}
          >
            {message}
          </p>
        ) : null}
      </div>
    </section>
  );
}
