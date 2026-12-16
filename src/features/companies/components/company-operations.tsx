"use client";
import {
  hasTableFilters,
  TableToolbar,
  TablePagination,
  defaultTableQuery,
} from "@/components/ui/table-controls";
import { useState } from "react";
import { useSession } from "@/features/auth/providers/session-provider";

import { useCursorList } from "@/lib/hooks/use-cursor-list";
import { getCompanyOperations } from "../api/company.api";
import {
  companyActivity,
  companyDate,
} from "../helpers/company-display.helper";
import {
  CompanyCell,
  CompanyEmpty,
  CompanyIdentity,
  CompanyRow,
  CompanyTable,
} from "./company-table";

export function CompanyOperations() {
  const { getRequestToken, sessionVersion } = useSession();
  const [query, setQuery] = useState(defaultTableQuery);
  const [snapshotState, setSnapshot] = useState<{
    scope: string;
    data: Awaited<ReturnType<typeof getCompanyOperations>>;
  } | null>(null);
  const scope = JSON.stringify([sessionVersion, query]);
  const list = useCursorList(
    scope,
    async (cursor, signal) => {
      const page = await getCompanyOperations(
        getRequestToken(),
        signal,
        cursor,
        query,
      );
      if (!signal.aborted) setSnapshot({ scope, data: page });
      return { items: page.entries, nextCursor: page.nextCursor };
    },
    (item) => item.id,
  );
  const snapshot = snapshotState?.scope === scope ? snapshotState.data : null;
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="workspace-title">Company activity</h2>
          <p className="workspace-description">
            Account health, workspace availability and recent administrative
            changes.
          </p>
        </div>
      </header>
      <TableToolbar
        refreshing={list.loading}
        onRefresh={() => void list.reload()}
        label="Company activity"
        value={query}
        onChange={setQuery}
        sorts={[
          { value: "createdAt", label: "Date & time" },
          { value: "action", label: "Activity" },
        ]}
      />
      {list.loading && (
        <p role="status" className="text-sm text-muted">
          Loading company activity…
        </p>
      )}
      {list.error && (
        <p role="alert" className="text-sm text-danger">
          {list.error}
        </p>
      )}
      {snapshot && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
            {[
              {
                label: "Active employees",
                count: snapshot.accounts
                  .filter((row) => row.status === "ACTIVE")
                  .reduce((total, row) => total + row.count, 0),
              },
              {
                label: "Awaiting activation",
                count: snapshot.accounts
                  .filter((row) => row.status === "PENDING")
                  .reduce((total, row) => total + row.count, 0),
              },
              {
                label: "Active workspaces",
                count: snapshot.workspaces
                  .filter((row) => row.status === "ACTIVE")
                  .reduce((total, row) => total + row.count, 0),
              },
              {
                label: "Archived workspaces",
                count: snapshot.workspaces
                  .filter((row) => row.status === "ARCHIVED")
                  .reduce((total, row) => total + row.count, 0),
              },
            ].map((metric) => (
              <div key={metric.label} className="workspace-panel p-4">
                <p className="text-xs font-medium text-muted">{metric.label}</p>
                <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-foreground">
                  {metric.count}
                </p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Activity</h3>
            <p className="text-xs text-muted">
              Updated {companyDate(snapshot.sampledAt)}
            </p>
          </div>
          {list.items.length ? (
            <CompanyTable
              sort={{
                key: query.sortBy,
                direction: query.sortOrder,
                columns: { Activity: "action", "Date & time": "createdAt" },
                onChange: (sortBy, sortOrder) =>
                  setQuery((value) => ({ ...value, sortBy, sortOrder })),
              }}
              label="Recent company activity"
              columns={["Activity", "Performed by", "Date & time"]}
            >
              {list.items.map((entry) => (
                <CompanyRow key={entry.id}>
                  <CompanyCell label="Activity" primary>
                    <span className="font-medium">
                      {companyActivity(entry.action)}
                    </span>
                  </CompanyCell>
                  <CompanyCell label="Performed by">
                    <CompanyIdentity
                      name={entry.actor?.name ?? "Employee unavailable"}
                      email={entry.actor?.email}
                    />
                  </CompanyCell>
                  <CompanyCell label="Date & time">
                    <time dateTime={entry.createdAt}>
                      {companyDate(entry.createdAt)}
                    </time>
                  </CompanyCell>
                </CompanyRow>
              ))}
            </CompanyTable>
          ) : (
            <CompanyEmpty filtered={hasTableFilters(query)}>
              No company activity yet.
            </CompanyEmpty>
          )}
        </>
      )}
      <TablePagination
        count={list.items.length}
        hasMore={!!list.nextCursor}
        loading={list.loading}
        error={list.error}
        onRetry={() => void list.reload()}
        onLoadMore={() => void list.more()}
      />
    </section>
  );
}
