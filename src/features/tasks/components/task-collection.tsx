"use client";

import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { isUncertainWrite } from "@/lib/http/request-deadline";

import {
  Clock3,
  ListTodo,
  Filter,
  Search,
  Loader2,
  Plus,
  RefreshCcw,
  ShieldCheck,
} from "lucide-react";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

import { TaskDialogShell } from "./task-dialog-shell";
import { TaskResourcesPanel } from "./task-resources-panel";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  type ListTasksQuery,
  archiveTask,
  listTasks,
  updateTask,
  updateTaskStatus,
} from "../api/tasks.api";

import type {
  PageInfoData,
  TaskData,
  TaskPriority,
  TaskScope,
  TaskStatus,
} from "../types/task.type";

import type {
  TeamContext,
  CollectionStatus,
  SelectFilterValue,
} from "../types/task-workspace.type";
import {
  statusOptions,
  priorityOptions,
} from "../constants/task-options.constants";
import { DataTable } from "@/components/ui/data-table";
import { TaskTableRow } from "./task-table-row";
import { TaskEditorDialog } from "./task-editor-dialog";
import { TaskAssignmentsDialog } from "./task-assignments-dialog";
import {
  TaskCommentsDialog,
  TaskAttachmentsDialog,
} from "./task-resource-dialogs";
import { TaskListSkeleton, EmptyState } from "./task-collection-states";
import { InlineSelect } from "./task-controls";
import { isTeamEditor, formatEnum } from "../helpers/task-display.helper";

interface TaskCollectionProps {
  accessToken: string;
  currentUserId: string;
  compact?: boolean;
  heading: string;
  scope: TaskScope;
  subheading: string;
  team?: TeamContext | null;
}

export function TaskCollection({
  accessToken,
  currentUserId,
  compact = false,
  heading,
  scope,
  subheading,
  team = null,
}: TaskCollectionProps) {
  const [status, setStatus] = useState<CollectionStatus>("loading");
  const searchInputId = useId();
  const [tasks, setTasks] = useState<TaskData[]>([]);
  const [pageInfo, setPageInfo] = useState<PageInfoData | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskData | null>(null);
  const [assignmentTask, setAssignmentTask] = useState<TaskData | null>(null);
  const [commentTask, setCommentTask] = useState<TaskData | null>(null);
  const [attachmentTask, setAttachmentTask] = useState<TaskData | null>(null);
  const [resourcesTask, setResourcesTask] = useState<TaskData | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<SelectFilterValue<TaskStatus>>("ALL");
  const [priorityFilter, setPriorityFilter] =
    useState<SelectFilterValue<TaskPriority>>("ALL");
  const [includeArchived, setIncludeArchived] = useState(false);
  const taskRequestId = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  const mounted = useRef(false);
  const mutationLock = useRef(false);
  const [appliedFilters, setAppliedFilters] = useState<
    Pick<ListTasksQuery, "q" | "status" | "priority" | "includeArchived">
  >({ includeArchived: false });

  const canCreateTask =
    scope === "PERSONAL" || (team?.role ? isTeamEditor(team.role) : false);
  const emptyTeamContext = scope === "TEAM" && !team?.id;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const loadTasks = useCallback(
    async (
      options: {
        append?: boolean;
        cursor?: string | null;
        withRefreshState?: boolean;
      } = {},
    ) => {
      const requestId = ++taskRequestId.current;
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      const current = () =>
        mounted.current && requestId === taskRequestId.current;
      if (emptyTeamContext) {
        setTasks([]);
        setPageInfo(null);
        setStatus("ready");
        return true;
      }
      if (options.withRefreshState) setIsRefreshing(true);
      else if (!options.append) setStatus("loading");
      if (!options.append) setPageInfo(null);
      setMessage(null);
      try {
        const response = await listTasks(
          accessToken,
          {
            limit: compact ? 10 : 20,
            cursor: options.cursor,
            ...appliedFilters,
            scope,
            teamId: scope === "TEAM" ? team?.id : undefined,
          },
          controller.signal,
        );
        if (!current()) return false;
        setTasks((previous) =>
          options.append
            ? [
                ...previous,
                ...response.data.tasks.filter(
                  (task) => !previous.some((row) => row.id === task.id),
                ),
              ]
            : response.data.tasks,
        );
        setPageInfo(response.data.pageInfo);
        setStatus("ready");
        return true;
      } catch (error) {
        if (!current()) return false;
        setMessage(getErrorMessage(error));
        setStatus(
          options.append || options.withRefreshState ? "ready" : "error",
        );
        return false;
      } finally {
        if (current()) setIsRefreshing(false);
      }
    },
    [accessToken, appliedFilters, compact, emptyTeamContext, scope, team?.id],
  );

  const reloadCollection = useCallback(
    () => loadTasks({ withRefreshState: true }),
    [loadTasks],
  );
  const refreshTasks = useCallback(async () => {
    await reloadCollection();
  }, [reloadCollection]);
  const latestRefresh = useRef(reloadCollection);
  useEffect(() => {
    latestRefresh.current = reloadCollection;
  }, [reloadCollection]);
  useEffect(() => {
    void loadTasks();
    return () => {
      taskRequestId.current += 1;
      controllerRef.current?.abort();
    };
  }, [loadTasks]);

  async function changeTask(
    task: TaskData,
    allowed: boolean,
    operation: () => Promise<unknown>,
  ) {
    if (!allowed || task.archivedAt || mutationLock.current) return;
    mutationLock.current = true;
    const version = getAuthSessionVersion();
    const current = () =>
      mounted.current && version === getAuthSessionVersion();
    setBusyTaskId(task.id);
    setMessage(null);
    try {
      await operation();
      if (!current()) return;
      if (!(await latestRefresh.current()) && current())
        setMessage(
          "Change saved, but the task list could not refresh. Refresh before another change.",
        );
    } catch (error) {
      if (!current()) return;
      if (isUncertainWrite(error)) await latestRefresh.current();
      if (current()) setMessage(getErrorMessage(error));
    } finally {
      mutationLock.current = false;
      if (current()) setBusyTaskId(null);
    }
  }
  async function handleStatusChange(task: TaskData, nextStatus: TaskStatus) {
    if (task.status !== nextStatus)
      await changeTask(task, task.permissions.canUpdate, () =>
        updateTaskStatus(accessToken, task.id, { status: nextStatus }),
      );
  }
  async function handlePriorityChange(
    task: TaskData,
    nextPriority: TaskPriority,
  ) {
    if (task.priority !== nextPriority)
      await changeTask(task, task.permissions.canUpdate, () =>
        updateTask(accessToken, task.id, { priority: nextPriority }),
      );
  }
  async function handleArchive(task: TaskData) {
    await changeTask(task, task.permissions.canArchive, () =>
      archiveTask(accessToken, task.id),
    );
  }

  async function handleTaskSubmitted() {
    setEditingTask(null);
    setIsDialogOpen(false);
    await refreshTasks();
  }

  return (
    <section
      className={`task-collection min-w-0 rounded-xl border border-border ${
        compact ? "p-3 sm:p-4" : "p-0 border-0"
      }`}
    >
      <div className="task-collection-header">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <ListTodo aria-hidden="true" className="size-5" />
            </span>
            <h3 className="text-lg font-semibold text-foreground">{heading}</h3>
            {scope === "TEAM" && team ? (
              <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                {formatEnum(team.role ?? "VIEWER")}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted">{subheading}</p>
        </div>

        <div className="task-collection-actions">
          <Button
            disabled={isRefreshing || status === "loading"}
            onClick={() => void refreshTasks()}
            type="button"
          >
            {isRefreshing ? (
              <Loader2 aria-hidden="true" className="size-5 animate-spin" />
            ) : (
              <RefreshCcw aria-hidden="true" className="size-5 text-primary" />
            )}
            Refresh
          </Button>
          <Button
            variant="primary"
            disabled={!canCreateTask || emptyTeamContext}
            onClick={() => {
              setEditingTask(null);
              setIsDialogOpen(true);
            }}
            type="button"
          >
            <Plus aria-hidden="true" className="size-5" />
            New task
          </Button>
        </div>
      </div>

      {scope === "TEAM" && team?.role === "VIEWER" ? (
        <div className="mt-4 rounded-md border border-border bg-surface-muted px-4 py-3 text-sm text-slate-700">
          You can review team tasks here, but changes stay disabled because this
          membership is read-only.
        </div>
      ) : null}

      <form
        className="task-filters mt-5"
        aria-label={`${heading} filters`}
        onSubmit={(event) => {
          event.preventDefault();
          setAppliedFilters({
            q: query.trim() || undefined,
            status: statusFilter === "ALL" ? undefined : statusFilter,
            priority: priorityFilter === "ALL" ? undefined : priorityFilter,
            includeArchived,
          });
        }}
      >
        <div className="task-filter-search min-w-0">
          <label className="workspace-control-label" htmlFor={searchInputId}>
            Search tasks
          </label>
          <div className="relative mt-2">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-3 size-5 text-primary"
            />
            <input
              id={searchInputId}
              type="search"
              className="workspace-field pl-10"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Title or description"
              value={query}
            />
          </div>
        </div>

        <InlineSelect
          label="Status"
          onChange={(value) =>
            setStatusFilter(value as SelectFilterValue<TaskStatus>)
          }
          options={["ALL", ...statusOptions]}
          value={statusFilter}
        />
        <InlineSelect
          label="Priority"
          onChange={(value) =>
            setPriorityFilter(value as SelectFilterValue<TaskPriority>)
          }
          options={["ALL", ...priorityOptions]}
          value={priorityFilter}
        />

        <div className="task-filter-actions">
          <label className="inline-flex min-h-11 min-w-0 cursor-pointer items-center gap-2.5 rounded-lg text-sm font-medium text-muted">
            <input
              checked={includeArchived}
              className="size-4 shrink-0 rounded border-slate-300 accent-primary"
              onChange={(event) => setIncludeArchived(event.target.checked)}
              type="checkbox"
            />
            Include archived
          </label>
          <Button variant="primary" type="submit">
            <Filter aria-hidden="true" className="size-5" />
            Apply filters
          </Button>
        </div>
      </form>

      {message ? (
        <div
          role="alert"
          className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
        >
          {message}
        </div>
      ) : null}

      {status === "loading" ? (
        <TaskListSkeleton compact={compact} />
      ) : status === "error" ? (
        <EmptyState
          icon={<ShieldCheck className="size-5" />}
          text="Refresh this task workspace after checking your session or API availability."
          title="Tasks could not load"
        />
      ) : emptyTeamContext ? (
        <EmptyState
          icon={<ShieldCheck className="size-5" />}
          text="Choose a team before loading shared task work."
          title="Select a team"
        />
      ) : tasks.length === 0 ? (
        <EmptyState
          actionLabel={canCreateTask ? "Create task" : undefined}
          icon={<ListTodo className="size-6" />}
          onAction={
            canCreateTask
              ? () => {
                  setEditingTask(null);
                  setIsDialogOpen(true);
                }
              : undefined
          }
          text={
            includeArchived ||
            query ||
            statusFilter !== "ALL" ||
            priorityFilter !== "ALL"
              ? "Try clearing the current filters or create a new task."
              : "Start with a task so this workspace has something concrete to track."
          }
          title="No tasks found"
        />
      ) : (
        <>
          <div className="mt-4">
            <p className="mb-3 text-xs text-muted" role="status">
              {tasks.length} task{tasks.length === 1 ? "" : "s"} loaded
              {pageInfo?.hasNextPage ? " · More available" : ""}
            </p>
            <DataTable
              label={heading}
              columns={[
                "Task",
                "Status",
                "Priority",
                "Due date",
                "Assignees",
                "Actions",
              ]}
            >
              {tasks.map((task) => (
                <TaskTableRow
                  busy={busyTaskId !== null}
                  key={task.id}
                  onArchive={() => void handleArchive(task)}
                  onEdit={() => {
                    setEditingTask(task);
                    setIsDialogOpen(true);
                  }}
                  onManageAssignments={() => setAssignmentTask(task)}
                  onManageAttachments={() => setAttachmentTask(task)}
                  onManageComments={() => setCommentTask(task)}
                  onManageResources={() => setResourcesTask(task)}
                  onPriorityChange={(value) =>
                    void handlePriorityChange(task, value)
                  }
                  onStatusChange={(value) =>
                    void handleStatusChange(task, value)
                  }
                  task={task}
                />
              ))}
            </DataTable>
          </div>

          {pageInfo?.hasNextPage ? (
            <div className="mt-4 flex justify-center">
              <button
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-300 bg-surface px-4 text-sm font-semibold text-slate-800 transition hover:bg-surface-muted"
                disabled={isRefreshing || busyTaskId !== null}
                onClick={() =>
                  void loadTasks({
                    append: true,
                    cursor: pageInfo.nextCursor,
                    withRefreshState: true,
                  })
                }
                type="button"
              >
                {isRefreshing ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Clock3 className="size-4" />
                )}
                Load more
              </button>
            </div>
          ) : null}
        </>
      )}

      <TaskEditorDialog
        accessToken={accessToken}
        isOpen={isDialogOpen}
        onClose={() => {
          setEditingTask(null);
          setIsDialogOpen(false);
        }}
        onSubmitted={handleTaskSubmitted}
        scope={
          editingTask?.scope === "TEAM"
            ? "TEAM"
            : scope === "TEAM"
              ? "TEAM"
              : "PERSONAL"
        }
        task={editingTask}
        team={team}
      />
      <TaskAssignmentsDialog
        accessToken={accessToken}
        isOpen={assignmentTask !== null}
        onClose={() => setAssignmentTask(null)}
        onUpdated={refreshTasks}
        task={assignmentTask}
      />
      <TaskCommentsDialog
        accessToken={accessToken}
        currentUserId={currentUserId}
        isOpen={commentTask !== null}
        onClose={() => setCommentTask(null)}
        onUpdated={refreshTasks}
        task={commentTask}
        teamRole={team?.role ?? null}
      />
      <TaskAttachmentsDialog
        accessToken={accessToken}
        isOpen={attachmentTask !== null}
        onClose={() => setAttachmentTask(null)}
        onUpdated={refreshTasks}
        task={attachmentTask}
      />
      {resourcesTask ? (
        <TaskDialogShell
          label="Task tools"
          onClose={() => setResourcesTask(null)}
        >
          <section className="max-h-[90dvh] w-full max-w-4xl overflow-y-auto rounded-xl bg-surface p-5 shadow-xl">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold">{resourcesTask.title}</h3>
              <button
                type="button"
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
                onClick={() => setResourcesTask(null)}
              >
                Close
              </button>
            </div>
            <TaskResourcesPanel
              key={currentUserId + ":" + resourcesTask.id}
              accessToken={accessToken}
              currentUserId={currentUserId}
              task={resourcesTask}
              onUpdated={refreshTasks}
            />
          </section>
        </TaskDialogShell>
      ) : null}
    </section>
  );
}
