"use client";

import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";

import { Loader2, Shield, X } from "lucide-react";
import { useRef, useState } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { cancelJoinRequest } from "../api/teams.api";
import type { PageInfoData, TeamJoinRequestData } from "../types/team.type";
import { StatusPill } from "./team-workspace-controls";

export function MyJoinRequestsPanel({
  accessToken,
  isLoading,
  joinRequests,
  onCancelled,
  onLoadMore,
  pageInfo,
}: {
  accessToken: string;
  isLoading: boolean;
  joinRequests: TeamJoinRequestData[];
  onCancelled: (request: TeamJoinRequestData) => void;
  onLoadMore: () => void | Promise<void>;
  pageInfo: PageInfoData | null;
}) {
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

    const confirmed = window.confirm(
      "Cancel this join request? You can request again later.",
    );

    if (!confirmed) {
      return;
    }

    cancelLocksRef.current.add(requestId);
    setCancellingIds(new Set(cancelLocksRef.current));
    setCancelErrors((current) => ({ ...current, [requestId]: "" }));

    try {
      const response = await cancelJoinRequest(accessToken, requestId);
      onCancelled(response.data.joinRequest);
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
    <section className="min-w-0 rounded-lg border border-border p-3 sm:p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-foreground">
          My join requests
        </h3>
        <Shield className="size-5 text-slate-400" />
      </div>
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
                      <button
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-rose-200 bg-surface px-3 text-xs font-semibold text-danger transition hover:bg-danger-surface disabled:opacity-60"
                        disabled={cancellingIds.has(request.id)}
                        onClick={() => void handleCancel(request.id)}
                        title="Cancel request"
                        aria-label={`Cancel request to ${request.team.name}`}
                        type="button"
                      >
                        {cancellingIds.has(request.id) ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <X className="size-3.5" />
                        )}
                        Cancel request
                      </button>
                    ) : (
                      <span className="text-xs text-muted">No actions</span>
                    )}
                  </DataTableCell>
                </DataTableRow>
              );
            })}
          </DataTable>
        ) : null}
        {joinRequests.length === 0 ? (
          <div className="rounded-md border border-dashed border-border p-4 text-center">
            <Shield className="mx-auto size-8 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-muted">
              {isLoading ? "Loading requests..." : "No join requests sent yet."}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Discover teams above and request to join them.
            </p>
          </div>
        ) : null}
        {pageInfo?.hasNextPage ? (
          <button
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-surface px-3 text-sm font-semibold text-slate-800 transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isLoading}
            onClick={() => void onLoadMore()}
            type="button"
          >
            {isLoading ? <Loader2 className="size-4 animate-spin" /> : null}
            Load more requests
          </button>
        ) : null}
      </div>
    </section>
  );
}
