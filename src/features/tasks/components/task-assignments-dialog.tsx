"use client";
import { useConfirm } from "@/components/ui/confirmation-provider";

import { IconButton } from "@/components/ui/icon-button";

import { RefreshCcw, Loader2, Plus, UsersRound, X } from "lucide-react";

import { useEffect, useRef, useState } from "react";

import { TaskDialogShell } from "./task-dialog-shell";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { isUncertainWrite } from "@/lib/http/request-deadline";
import {
  createTaskAssignment,
  deleteTaskAssignment,
  getTaskAssignments,
} from "../api/tasks.api";

import type { TaskData, TaskAssignmentsResponseData } from "../types/task.type";

import type { CollectionStatus } from "../types/task-workspace.type";
import { EmptyState } from "./task-collection-states";
import { InlineSelect } from "./task-controls";
import { TaskAssigneeChip } from "./task-metadata";
import { formatDateTime } from "../helpers/task-display.helper";
import {
  getAvailableEligibleUsers,
  getFirstAvailableEligibleUserId,
} from "../helpers/task-assignment.helper";

interface TaskAssignmentsDialogProps {
  accessToken: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void | Promise<void>;
  task: TaskData | null;
}

export function TaskAssignmentsDialog({
  accessToken,
  isOpen,
  onClose,
  onUpdated,
  task,
}: TaskAssignmentsDialogProps) {
  if (!isOpen || !task) {
    return null;
  }

  return (
    <TaskAssignmentsDialogContent
      accessToken={accessToken}
      key={task.id}
      onClose={onClose}
      onUpdated={onUpdated}
      task={task}
    />
  );
}

function TaskAssignmentsDialogContent({
  accessToken,
  onClose,
  onUpdated,
  task,
}: Omit<TaskAssignmentsDialogProps, "isOpen" | "task"> & { task: TaskData }) {
  const confirm = useConfirm();
  const [status, setStatus] = useState<CollectionStatus>("loading");
  const [message, setMessage] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [eligibleSearch, setEligibleSearch] = useState("");
  const [isLoadingMoreEligible, setIsLoadingMoreEligible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyAssignmentId, setBusyAssignmentId] = useState<string | null>(null);
  const [assignmentsData, setAssignmentsData] =
    useState<TaskAssignmentsResponseData | null>(null);
  const eligibleRequestSequence = useRef(0);
  const eligibleLoadMoreInFlight = useRef(false);
  const mutationLock = useRef(false);
  const mounted = useRef(false);
  const [reviewRequired, setReviewRequired] = useState(false);
  const [reloadAttempt, setReloadAttempt] = useState(0);

  const canAssign = task.permissions.canAssign;
  const isPersonalTask = task.scope === "PERSONAL";
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let isCurrent = true;
    eligibleRequestSequence.current += 1;
    eligibleLoadMoreInFlight.current = false;
    setIsLoadingMoreEligible(false);

    async function loadAssignments() {
      setStatus("loading");
      setMessage(null);

      try {
        const response = await getTaskAssignments(accessToken, task.id, {
          q: eligibleSearch.trim() || undefined,
          limit: 20,
        });
        if (!isCurrent) return;
        setAssignmentsData(response.data);
        setSelectedUserId(getFirstAvailableEligibleUserId(response.data));
        setStatus("ready");
        setReviewRequired(false);
      } catch (error) {
        if (!isCurrent) return;
        setMessage(getErrorMessage(error));
        setStatus("error");
      }
    }

    void loadAssignments();

    return () => {
      isCurrent = false;
      eligibleRequestSequence.current += 1;
    };
  }, [accessToken, eligibleSearch, task.id, reloadAttempt]);

  async function loadMoreEligibleUsers() {
    const cursor = assignmentsData?.eligibleUsersPageInfo.nextCursor;
    if (
      !cursor ||
      mutationLock.current ||
      isLoadingMoreEligible ||
      eligibleLoadMoreInFlight.current
    ) {
      return;
    }

    eligibleLoadMoreInFlight.current = true;
    const requestId = eligibleRequestSequence.current;
    setIsLoadingMoreEligible(true);
    try {
      const response = await getTaskAssignments(accessToken, task.id, {
        q: eligibleSearch.trim() || undefined,
        limit: 20,
        cursor,
      });
      if (requestId !== eligibleRequestSequence.current) return;
      setAssignmentsData((current) => {
        if (!current) return response.data;
        const existingIds = new Set(
          current.eligibleUsers.map((user) => user.id),
        );
        return {
          ...response.data,
          eligibleUsers: [
            ...current.eligibleUsers,
            ...response.data.eligibleUsers.filter(
              (user) => !existingIds.has(user.id),
            ),
          ],
        };
      });
    } catch (error) {
      if (requestId === eligibleRequestSequence.current) {
        setMessage(getErrorMessage(error));
      }
    } finally {
      if (requestId === eligibleRequestSequence.current) {
        eligibleLoadMoreInFlight.current = false;
        setIsLoadingMoreEligible(false);
      }
    }
  }

  async function syncAssignments(
    operation: Promise<{ data: TaskAssignmentsResponseData }>,
  ) {
    const request = eligibleRequestSequence.current;
    await operation;
    if (!mounted.current) return;
    if (request !== eligibleRequestSequence.current) {
      setReloadAttempt((previous) => previous + 1);
      await onUpdated();
      return;
    }
    const response = await getTaskAssignments(accessToken, task.id, {
      q: eligibleSearch.trim() || undefined,
      limit: 20,
    });
    if (!mounted.current) return;
    if (request !== eligibleRequestSequence.current) {
      setReloadAttempt((previous) => previous + 1);
      await onUpdated();
      return;
    }
    setAssignmentsData(response.data);
    setSelectedUserId(getFirstAvailableEligibleUserId(response.data));
    await onUpdated();
  }

  async function handleAddAssignment() {
    if (
      !canAssign ||
      status !== "ready" ||
      reviewRequired ||
      mutationLock.current
    )
      return;
    if (!selectedUserId) {
      setMessage("Choose a team member before assigning responsibility.");
      return;
    }

    mutationLock.current = true;
    setIsSubmitting(true);
    setMessage(null);

    try {
      await syncAssignments(
        createTaskAssignment(accessToken, task.id, {
          assigneeUserId: selectedUserId,
        }),
      );
    } catch (error) {
      setReviewRequired(isUncertainWrite(error));
      setMessage(getErrorMessage(error));
    } finally {
      mutationLock.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleRemoveAssignment(assignmentId: string) {
    if (!(await confirm("Remove this assignment from the task?"))) return;
    if (
      !canAssign ||
      status !== "ready" ||
      reviewRequired ||
      mutationLock.current
    )
      return;
    mutationLock.current = true;
    setBusyAssignmentId(assignmentId);
    setMessage(null);

    try {
      await syncAssignments(
        deleteTaskAssignment(accessToken, task.id, assignmentId),
      );
    } catch (error) {
      setReviewRequired(isUncertainWrite(error));
      setMessage(getErrorMessage(error));
    } finally {
      mutationLock.current = false;
      setBusyAssignmentId(null);
    }
  }

  const assignments = assignmentsData?.assignments ?? [];
  const availableUsers = getAvailableEligibleUsers(assignmentsData);

  return (
    <TaskDialogShell label="Manage task assignments" onClose={onClose}>
      <section className="w-full max-w-2xl rounded-ui bg-surface shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-border px-4 py-4 sm:px-5">
          <div>
            <h3 className="text-lg font-semibold text-foreground">
              Task assignments
            </h3>
            <p className="mt-1 text-sm text-muted">{task.title}</p>
          </div>
          <button
            className="inline-flex size-9 items-center justify-center rounded-ui border border-border text-muted transition hover:bg-surface-muted"
            onClick={onClose}
            data-tooltip="Close"
            type="button"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-4 px-4 py-5 sm:px-5">
          {message ? (
            <div className="rounded-ui border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
              {message}
            </div>
          ) : null}
          {reviewRequired ? (
            <IconButton
              label="Refresh assignments to confirm the saved state"
              type="button"
              onClick={() => setReloadAttempt((previous) => previous + 1)}
            >
              <RefreshCcw aria-hidden="true" className="size-4" />
            </IconButton>
          ) : null}

          {status === "loading" ? (
            <div className="space-y-3">
              <div className="h-11 animate-pulse rounded-ui bg-slate-100" />
              <div className="h-28 animate-pulse rounded-ui bg-slate-100" />
            </div>
          ) : status === "error" ? (
            <EmptyState
              icon={<UsersRound className="size-5" />}
              text="Refresh the task workspace and reopen this panel after checking API availability."
              title="Assignments could not load"
            />
          ) : (
            <>
              <div className="rounded-ui border border-border bg-surface-muted p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                  {canAssign ? (
                    <input
                      aria-label="Search active team members"
                      className="h-11 min-w-0 flex-1 rounded-ui border border-border bg-surface px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                      onChange={(event) =>
                        setEligibleSearch(event.target.value)
                      }
                      placeholder="Search team members"
                      type="search"
                      value={eligibleSearch}
                      disabled={isSubmitting || busyAssignmentId !== null}
                    />
                  ) : null}
                  <InlineSelect
                    disabled={
                      !canAssign ||
                      availableUsers.length === 0 ||
                      isSubmitting ||
                      busyAssignmentId !== null ||
                      reviewRequired
                    }
                    label="Eligible team members"
                    onChange={setSelectedUserId}
                    options={
                      availableUsers.length > 0
                        ? availableUsers.map((user) => user.id)
                        : [""]
                    }
                    optionLabels={
                      availableUsers.length > 0
                        ? Object.fromEntries(
                            availableUsers.map((user) => [
                              user.id,
                              user.username
                                ? `${user.name} (@${user.username})`
                                : user.name,
                            ]),
                          )
                        : { "": "No available assignees" }
                    }
                    value={availableUsers.length > 0 ? selectedUserId : ""}
                    wrapperClassName="min-w-0 flex-1"
                  />
                  <button
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-ui bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70"
                    disabled={
                      !canAssign ||
                      !selectedUserId ||
                      isSubmitting ||
                      busyAssignmentId !== null ||
                      reviewRequired
                    }
                    onClick={() => void handleAddAssignment()}
                    type="button"
                  >
                    {isSubmitting ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Plus className="size-4" />
                    )}
                    Add assignee
                  </button>
                </div>

                {canAssign &&
                assignmentsData?.eligibleUsersPageInfo.hasNextPage ? (
                  <button
                    className="mt-3 text-sm font-semibold text-primary underline underline-offset-2 disabled:opacity-60"
                    disabled={
                      isLoadingMoreEligible ||
                      isSubmitting ||
                      busyAssignmentId !== null
                    }
                    onClick={() => void loadMoreEligibleUsers()}
                    type="button"
                  >
                    {isLoadingMoreEligible
                      ? "Loading members…"
                      : "Load more members"}
                  </button>
                ) : null}

                <p className="mt-3 text-sm text-muted">
                  {isPersonalTask
                    ? "Personal tasks stay with their creator. Assignments are available for team tasks."
                    : canAssign
                      ? "Owners and editors can assign active team members here."
                      : "You can review assignees here, but assignment controls stay read-only for this role."}
                </p>
              </div>

              {assignments.length > 0 ? (
                <div className="space-y-3">
                  {assignments.map((assignment) => (
                    <div
                      className="flex flex-col gap-3 rounded-ui border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between"
                      key={assignment.id}
                    >
                      <div className="min-w-0">
                        <TaskAssigneeChip assignment={assignment} />
                        <p className="mt-2 text-xs text-muted">
                          Assigned by {assignment.assignedBy.name} on{" "}
                          {formatDateTime(assignment.assignedAt)}
                        </p>
                      </div>
                      {canAssign ? (
                        <button
                          className="inline-flex h-9 shrink-0 items-center justify-center rounded-ui border border-danger/20 bg-surface px-3 text-sm font-semibold text-danger transition hover:bg-danger-surface disabled:opacity-70"
                          disabled={
                            isSubmitting ||
                            busyAssignmentId !== null ||
                            reviewRequired
                          }
                          onClick={() =>
                            void handleRemoveAssignment(assignment.id)
                          }
                          type="button"
                        >
                          {busyAssignmentId === assignment.id ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            "Remove"
                          )}
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<UsersRound className="size-5" />}
                  text={
                    isPersonalTask
                      ? "The creator is responsible for this personal task."
                      : "Add the first assignee so responsibility is visible to the team."
                  }
                  title="No assignees yet"
                />
              )}
            </>
          )}
        </div>
      </section>
    </TaskDialogShell>
  );
}
