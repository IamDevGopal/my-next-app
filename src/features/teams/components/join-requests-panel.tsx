"use client";

import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";

import { Check, Loader2, Shield, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { UserAvatar } from "@/features/users/components/user-avatar";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { approveJoinRequest, rejectJoinRequest } from "../api/teams.api";
import type { TeamJoinRequestData } from "../types/team.type";

export interface JoinRequestsPanelProps {
  accessToken: string;
  canManage: boolean;
  joinRequests: TeamJoinRequestData[];
  onChanged: () => void | Promise<void>;
  onReviewed: (request: TeamJoinRequestData) => void;
  teamId: string;
}

export function JoinRequestsPanel({
  accessToken,
  canManage,
  joinRequests,
  onChanged,
  onReviewed,
  teamId,
}: JoinRequestsPanelProps) {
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

  const pendingRequests = joinRequests.filter(
    (request) => request.status === "PENDING",
  );

  async function review(requestId: string, action: "approve" | "reject") {
    const request = pendingRequests.find((item) => item.id === requestId);
    if (
      !canManage ||
      !request ||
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
      const response =
        action === "approve"
          ? await approveJoinRequest(accessToken, teamId, requestId)
          : await rejectJoinRequest(accessToken, teamId, requestId);
      if (!isActiveRef.current) return;
      confirmed = true;
      onReviewed(response.data.joinRequest);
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
      if (isActiveRef.current) setRefreshError(null);
    } catch (error) {
      if (isActiveRef.current) setRefreshError(getErrorMessage(error));
    } finally {
      refreshLockRef.current = false;
      if (isActiveRef.current) setIsRefreshing(false);
    }
  }

  return (
    <section className="min-w-0 rounded-lg border border-border p-3 sm:p-4">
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
          <button
            className="text-sm font-semibold text-primary disabled:opacity-60"
            disabled={isRefreshing || Object.keys(pendingReviews).length > 0}
            onClick={() => void refreshRequests()}
            type="button"
          >
            {isRefreshing ? "Refreshing requests..." : "Refresh requests"}
          </button>
        </div>
      ) : null}
      <div className="mt-4">
        {pendingRequests.length ? (
          <DataTable
            label="Pending join requests"
            columns={["Applicant", "Request", "Actions"]}
          >
            {pendingRequests.map((request) => (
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
                  {canManage ? (
                    <div className="flex flex-wrap gap-2">
                      <button
                        className="inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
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
                            aria-label="Approving request"
                            className="size-4 animate-spin"
                          />
                        ) : (
                          <Check className="size-4" />
                        )}
                        Approve
                      </button>
                      <button
                        className="inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-md border border-slate-300 bg-surface px-3 text-sm font-semibold text-slate-800 hover:bg-surface-muted disabled:opacity-60"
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
                            aria-label="Rejecting request"
                            className="size-4 animate-spin"
                          />
                        ) : (
                          <X className="size-4" />
                        )}
                        Reject
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-muted">
                      Owner review required
                    </span>
                  )}
                </DataTableCell>
              </DataTableRow>
            ))}
          </DataTable>
        ) : null}
        {pendingRequests.length === 0 ? (
          <p className="text-sm text-muted">No pending join requests.</p>
        ) : null}
      </div>
    </section>
  );
}
