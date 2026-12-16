"use client";
import {
  hasTableFilters,
  TableToolbar,
  TablePagination,
  defaultTableQuery,
  type TableQuery,
} from "@/components/ui/table-controls";
import { EmptyState } from "@/components/ui/empty-state";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";

import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";
import { useCursorList } from "@/lib/hooks/use-cursor-list";
import { workspaceDirectory } from "@/features/workspaces/api/workspace-collaboration.api";
import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";
import { UserAvatar } from "./user-avatar";

export function UserSearchPanel({ accessToken }: { accessToken: string }) {
  const workspace = useWorkspace();
  const [query, setQuery] = useState<TableQuery>({
    ...defaultTableQuery,
    sortBy: "name",
    sortOrder: "asc",
  });
  const list = useCursorList(
    JSON.stringify([accessToken, workspace.id, query]),
    async (cursor, signal) => {
      const page = await workspaceDirectory(
        accessToken,
        signal,
        query.q,
        cursor,
        query,
      );
      return { items: page.users, nextCursor: page.nextCursor };
    },
    (user) => user.id,
  );
  return (
    <section className="workspace-panel space-y-4 p-5 sm:p-7">
      <header>
        <h2 className="text-base font-semibold">People</h2>
        <p className="mt-1 text-sm text-muted">
          Find people in this workspace by name or username.
        </p>
      </header>
      <TableToolbar
        onRefresh={() => void list.reload()}
        refreshing={list.loading}
        label="People"
        value={query}
        onChange={setQuery}
        sorts={[
          { value: "name", label: "Name" },
          { value: "createdAt", label: "Account created" },
        ]}
      />
      {list.loading && (
        <p role="status" className="text-sm text-muted">
          Loading people…
        </p>
      )}
      {list.error && (
        <p role="alert" className="text-sm text-danger">
          {list.error}
        </p>
      )}
      {!list.loading && !list.error && !list.items.length && (
        <EmptyState
          filtered={hasTableFilters(query)}
          title="No people to display"
          description="People available in this workspace appear here."
        />
      )}
      {!!list.items.length && (
        <DataTable
          label="People"
          columns={["Person", "Username"]}
          sort={{
            key: query.sortBy,
            direction: query.sortOrder,
            columns: { Person: "name" },
            onChange: (sortBy, sortOrder) =>
              setQuery((value) => ({ ...value, sortBy, sortOrder })),
          }}
        >
          {list.items.map((user) => (
            <DataTableRow key={user.id}>
              <DataTableCell label="Person" primary>
                <div className="flex items-center gap-3">
                  <UserAvatar
                    avatarUrl={user.avatarUrl}
                    name={user.name}
                    size="sm"
                  />
                  <span className="font-semibold">{user.name}</span>
                </div>
              </DataTableCell>
              <DataTableCell label="Username">
                {user.username ? `@${user.username}` : "Not set"}
              </DataTableCell>
            </DataTableRow>
          ))}
        </DataTable>
      )}
      <TablePagination
        count={list.items.length}
        hasMore={!!list.nextCursor}
        loading={list.loading}
        error={list.error}
        onRetry={() => void list.reload()}
        onLoadMore={() => void list.more()}
      />
      {!!list.items.length && (
        <Link
          href="/dashboard/chat?view=requests"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
        >
          Open chat requests
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      )}
    </section>
  );
}
