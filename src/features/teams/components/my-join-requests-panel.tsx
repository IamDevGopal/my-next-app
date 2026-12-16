"use client";
import { useConfirm } from "@/components/ui/confirmation-provider";
import { IconButton } from "@/components/ui/icon-button";
import {
  hasTableFilters,
  defaultTableQuery,
  TableToolbar,
  TablePagination,
} from "@/components/ui/table-controls";
import { EmptyState } from "@/components/ui/empty-state";

import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";
import { useCursorList } from "@/lib/hooks/use-cursor-list";
import { listMyJoinRequests, cancelJoinRequest } from "../api/teams.api";

import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";

import { Loader2, Shield, X } from "lucide-react";
import { useRef, useState } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";

import { StatusPill } from "./team-workspace-controls";

export function MyJoinRequestsPanel({ accessToken }: { accessToken: string }) {
  const confirm = useConfirm();
  const workspace = useWorkspace();
  const [tableQuery, setTableQuery] = useState({
    ...defaultTableQuery,
    filters: {},
  } as import("@/components/ui/table-controls").TableQuery);
  const list = useCursorList(
    JSON.stringify([accessToken, workspace.id, tableQuery]),
    async (cursor, signal) => {
      const response = await listMyJoinRequests(
        accessToken,
        {
          cursor,
          limit: tableQuery.limit,
          q: tableQuery.q || undefined,
          sortOrder: tableQuery.sortOrder,
          status: (tableQuery.filters.status || undefined) as
            | import("../types/team.type").JoinRequestStatus
            | undefined,
        },
        signal,
      );
      return {
        items: response.data.joinRequests,
        nextCursor: response.data.pageInfo.nextCursor,
      };
    },
    (item) => item.id,
  );
  const joinRequests = list.items;

  const [cancellingIds, setCancellingIds] = useState<Set<string>>(new Set());
  const [cancelErrors, setCancelErrors] = useState<Record<string, string>>({});
  const cancelLocksRef = useRef(new Set<string>());

  async function handleCancel(requestId: string) {
    const request = joinRequests.find((item) => item.id === requestId);
    if (
      request?.status !== "PENDING" ||
      cancelLocksRef.current.has(requestId)
    ) {
      return;
    }

    const confirmed = await confirm(
      "Cancel this join request? You can request again later.",
    );

    if (!confirmed) {
      return;
    }

    cancelLocksRef.current.add(requestId);
    setCancellingIds(new Set(cancelLocksRef.current));
    setCancelErrors((current) => ({ ...current, [requestId]: "" }));

    try {
      await cancelJoinRequest(accessToken, requestId);
      await list.reload();
    } catch (error) {
      setCancelErrors((current) => ({
        ...current,
        [requestId]: getErrorMessage(error),
      }));
    } finally {
      cancelLocksRef.current.delete(requestId);
      setCancellingIds(new Set(cancelLocksRef.current));
    }
  }

  return (
    <section className="min-w-0 space-y-3 rounded-ui border border-border p-3 sm:p-4">
      {list.error && (
        <p role="alert" className="text-sm text-danger">
          {list.error}
        </p>
      )}
      {list.loading && !list.items.length && (
        <p role="status" className="text-sm text-muted">
          Loading records…
        </p>
      )}

      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-foreground">
          My join requests
        </h3>
        <Shield className="size-5 text-slate-400" />
      </div>
      <TableToolbar
        onRefresh={() => void list.reload()}
        refreshing={list.loading}
        label="Join requests"
        value={tableQuery}
        onChange={setTableQuery}
        sorts={[{ value: "createdAt", label: "Created" }]}
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { value: "PENDING", label: "Pending" },
              { value: "APPROVED", label: "Approved" },
              { value: "REJECTED", label: "Rejected" },
              { value: "CANCELLED", label: "Cancelled" },
            ],
          },
        ]}
      />
      <div className="mt-4 space-y-3">
        {joinRequests.length ? (
          <DataTable
            label="Your join requests"
            columns={["Team", "Status", "Action"]}
          >
            {joinRequests.map((request) => {
              const isPending = request.status === "PENDING";

              return (
                <DataTableRow key={request.id}>
                  <DataTableCell label="Team" primary>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {request.team.name}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {request.message ?? "No message added"}
                      </p>
                      {cancelErrors[request.id] ? (
                        <p
                          className="mt-2 text-xs font-medium text-rose-600"
                          role="alert"
                        >
                          {cancelErrors[request.id]}
                        </p>
                      ) : null}
                    </div>
                  </DataTableCell>
                  <DataTableCell label="Status">
                    <StatusPill value={request.status} />
                  </DataTableCell>
                  <DataTableCell label="Action" wide>
                    {isPending ? (
                      <IconButton
                        disabled={cancellingIds.has(request.id)}
                        onClick={() => void handleCancel(request.id)}
                        label={`Cancel request to ${request.team.name}`}
                        type="button"
                      >
                        {cancellingIds.has(request.id) ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <X className="size-3.5" />
                        )}
                      </IconButton>
                    ) : (
                      <span className="text-xs text-muted">No actions</span>
                    )}
                  </DataTableCell>
                </DataTableRow>
              );
            })}
          </DataTable>
        ) : null}
        {!list.loading && !list.error && joinRequests.length === 0 ? (
          <EmptyState
            filtered={hasTableFilters(tableQuery)}
            title="No join requests yet"
            description="Use Discover teams to find a team and request to join."
          />
        ) : null}
      </div>
      <TablePagination
        count={list.items.length}
        hasMore={Boolean(list.nextCursor)}
        loading={list.loading}
        onRetry={() => void list.reload()}
        onLoadMore={() => void list.more()}
        error={list.error}
      />
    </section>
  );
}
