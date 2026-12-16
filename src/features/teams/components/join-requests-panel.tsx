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
import {
  listTeamJoinRequests,
  approveJoinRequest,
  rejectJoinRequest,
} from "../api/teams.api";

import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";

import { Check, Loader2, Shield, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { UserAvatar } from "@/features/users/components/user-avatar";
import { getErrorMessage } from "@/lib/http/get-error-message";

export interface JoinRequestsPanelProps {
  accessToken: string;
  canManage: boolean;
  onChanged: () => void | Promise<void>;
  teamId: string;
}

export function JoinRequestsPanel({
  accessToken,
  canManage,
  onChanged,
  teamId,
}: JoinRequestsPanelProps) {
  const confirm = useConfirm();
  const workspace = useWorkspace();
  const [tableQuery, setTableQuery] = useState({
    ...defaultTableQuery,
    filters: { status: "PENDING" },
  } as import("@/components/ui/table-controls").TableQuery);
  const list = useCursorList(
    JSON.stringify([accessToken, workspace.id, teamId, tableQuery]),
    async (cursor, signal) => {
      const response = await listTeamJoinRequests(
        accessToken,
        teamId,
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

  const [pendingReviews, setPendingReviews] = useState<
    Record<string, "approve" | "reject">
  >({});
  const [reviewErrors, setReviewErrors] = useState<Record<string, string>>({});
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const reviewLocksRef = useRef(new Set<string>());
  const refreshLockRef = useRef(false);
  const isActiveRef = useRef(true);

  useEffect(() => {
    isActiveRef.current = true;
    return () => {
      isActiveRef.current = false;
    };
  }, []);

  const visibleRequests = joinRequests;

  async function review(requestId: string, action: "approve" | "reject") {
    if (
      action === "reject" &&
      !(await confirm("Reject this pending invitation or membership request?"))
    )
      return;
    const request = visibleRequests.find((item) => item.id === requestId);
    if (
      !canManage ||
      !request ||
      request.status !== "PENDING" ||
      reviewLocksRef.current.has(requestId) ||
      refreshLockRef.current ||
      refreshError !== null
    ) {
      return;
    }

    reviewLocksRef.current.add(requestId);
    setPendingReviews((current) => ({ ...current, [requestId]: action }));
    setReviewErrors((current) => ({ ...current, [requestId]: "" }));
    let confirmed = false;

    try {
      await (action === "approve"
        ? approveJoinRequest(accessToken, teamId, requestId)
        : rejectJoinRequest(accessToken, teamId, requestId));
      if (!isActiveRef.current) return;
      confirmed = true;
    } catch (error) {
      if (!isActiveRef.current) return;
      setReviewErrors((current) => ({
        ...current,
        [requestId]: `${request.user.name}: ${getErrorMessage(error)}`,
      }));
    }

    /* Refresh even after failure so a committed change with a lost response is reconciled. */
    try {
      if (!isActiveRef.current) return;
      await onChanged();
      await list.reload();
    } catch (error) {
      if (!isActiveRef.current) return;
      setRefreshError(
        `${confirmed ? "Request updated, but" : "After this attempt,"} team details could not refresh. ${getErrorMessage(error)} Refresh before trying another action.`,
      );
    } finally {
      if (isActiveRef.current) {
        reviewLocksRef.current.delete(requestId);
        setPendingReviews((current) => {
          const next = { ...current };
          delete next[requestId];
          return next;
        });
      }
    }
  }

  async function refreshRequests() {
    if (refreshLockRef.current || reviewLocksRef.current.size > 0) return;
    refreshLockRef.current = true;
    setIsRefreshing(true);
    try {
      await onChanged();
      await list.reload();
      if (isActiveRef.current) setRefreshError(null);
    } catch (error) {
      if (isActiveRef.current) setRefreshError(getErrorMessage(error));
    } finally {
      refreshLockRef.current = false;
      if (isActiveRef.current) setIsRefreshing(false);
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
          Join requests
        </h3>
        <Shield className="size-5 text-slate-400" />
      </div>
      {Object.entries(reviewErrors).map(([requestId, error]) =>
        error ? (
          <p
            className="mt-3 text-sm font-medium text-rose-600"
            key={requestId}
            role="alert"
          >
            {error}
          </p>
        ) : null,
      )}
      {refreshError ? (
        <div className="mt-3 space-y-2">
          <p className="text-sm font-medium text-rose-600" role="alert">
            {refreshError}
          </p>
        </div>
      ) : null}
      <TableToolbar
        onRefresh={() => void refreshRequests()}
        refreshing={
          isRefreshing || list.loading || Object.keys(pendingReviews).length > 0
        }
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
      <div className="mt-4">
        {visibleRequests.length ? (
          <DataTable
            label="Pending join requests"
            columns={["Applicant", "Request", "Actions"]}
          >
            {visibleRequests.map((request) => (
              <DataTableRow key={request.id}>
                <DataTableCell label="Applicant" primary>
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar
                      avatarUrl={request.user.avatarUrl}
                      name={request.user.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-semibold text-foreground">
                        {request.user.name}
                      </h4>
                    </div>
                  </div>
                </DataTableCell>
                <DataTableCell label="Request">
                  <p className="text-xs leading-5 text-muted">
                    {request.message ?? "Wants to join this team"}
                  </p>
                </DataTableCell>
                <DataTableCell label="Actions" wide>
                  {canManage && request.status === "PENDING" ? (
                    <div className="flex flex-wrap gap-2">
                      <IconButton
                        label={`Approve request from ${request.user.name}`}
                        disabled={
                          !!pendingReviews[request.id] ||
                          isRefreshing ||
                          refreshError !== null
                        }
                        onClick={() => void review(request.id, "approve")}
                        type="button"
                      >
                        {pendingReviews[request.id] === "approve" ? (
                          <Loader2
                            aria-hidden="true"
                            className="size-4 animate-spin"
                          />
                        ) : (
                          <Check aria-hidden="true" className="size-4" />
                        )}
                      </IconButton>
                      <IconButton
                        label={`Reject request from ${request.user.name}`}
                        disabled={
                          !!pendingReviews[request.id] ||
                          isRefreshing ||
                          refreshError !== null
                        }
                        onClick={() => void review(request.id, "reject")}
                        type="button"
                      >
                        {pendingReviews[request.id] === "reject" ? (
                          <Loader2
                            aria-hidden="true"
                            className="size-4 animate-spin"
                          />
                        ) : (
                          <X aria-hidden="true" className="size-4" />
                        )}
                      </IconButton>
                    </div>
                  ) : (
                    <span className="text-xs text-muted">
                      {request.status === "PENDING"
                        ? "Owner review required"
                        : request.status.toLowerCase()}
                    </span>
                  )}
                </DataTableCell>
              </DataTableRow>
            ))}
          </DataTable>
        ) : null}
        {!list.loading && !list.error && visibleRequests.length === 0 ? (
          <EmptyState
            filtered={hasTableFilters(tableQuery)}
            title="No join requests yet"
            description="Requests to join this team will appear here."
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
