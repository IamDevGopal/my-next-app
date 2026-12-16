"use client";
import { useConfirm } from "@/components/ui/confirmation-provider";

import {
  defaultTableQuery,
  TableToolbar,
  TablePagination,
} from "@/components/ui/table-controls";

import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";
import { isUncertainWrite } from "@/lib/http/request-deadline";

import { ListTodo, Plus, ShieldCheck } from "lucide-react";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

import { TaskDialogShell } from "./task-dialog-shell";
import { TaskResourcesPanel } from "./task-resources-panel";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  type ListTasksQuery,
  archiveTask,
  restoreTask,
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
  const workspaceCanWrite = useWorkspace().role !== "WORKSPACE_VIEWER";
  const confirm = useConfirm();
  const [status, setStatus] = useState<CollectionStatus>("loading");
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
  const [tableQuery, setTableQuery] = useState(defaultTableQuery);
  const taskRequestId = useRef(0);
  const pageLock = useRef(false);
  const controllerRef = useRef<AbortController | null>(null);
  const mounted = useRef(false);
  const mutationLock = useRef(false);
  const [appliedFilters, setAppliedFilters] = useState<
    Pick<
      ListTasksQuery,
      | "q"
      | "status"
      | "priority"
      | "includeArchived"
      | "limit"
      | "sortBy"
      | "sortOrder"
    >
  >({ includeArchived: false });

  const canCreateTask =
    workspaceCanWrite &&
    (scope === "PERSONAL" || (team?.role ? isTeamEditor(team.role) : false));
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
      if (options.append && pageLock.current) return false;
      pageLock.current = true;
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
        pageLock.current = false;
        return true;
      }
      if (options.withRefreshState) setIsRefreshing(true);
      else if (!options.append) setStatus("loading");
      if (!options.append) {
        setPageInfo(null);
        setTasks([]);
      }
      setMessage(null);
      try {
        const response = await listTasks(
          accessToken,
          {
            limit: 20,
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
        if (current()) {
          pageLock.current = false;
          setIsRefreshing(false);
        }
      }
    },
    [accessToken, appliedFilters, emptyTeamContext, scope, team?.id],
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
    if (!allowed || mutationLock.current) return;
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
    if (
      !(await confirm({
        title: "Archive task?",
        description: `Archive “${task.title}”? You can restore it from the archived task list.`,
        confirmLabel: "Archive task",
      }))
    )
      return;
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
      className={`task-collection min-w-0 rounded-ui border border-border ${
        compact ? "p-3 sm:p-4" : "p-0 border-0"
      }`}
    >
      <div className="task-collection-header">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-ui bg-primary-soft text-primary">
              <ListTodo aria-hidden="true" className="size-5" />
            </span>
            <h3 className="text-lg font-semibold text-foreground">{heading}</h3>
            {scope === "TEAM" && team ? (
              <span className="rounded-ui bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                {formatEnum(team.role ?? "VIEWER")}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted">{subheading}</p>
        </div>

        <div className="task-collection-actions">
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
        <div className="mt-4 rounded-ui border border-border bg-surface-muted px-4 py-3 text-sm text-slate-700">
          You can review team tasks here, but changes stay disabled because this
          membership is read-only.
        </div>
      ) : null}

      <TableToolbar
        onRefresh={() => void refreshTasks()}
        refreshing={isRefreshing || status === "loading"}
        label="Tasks"
        value={tableQuery}
        onChange={(next) => {
          setTableQuery(next);
          setAppliedFilters({
            q: next.q || undefined,
            status: (next.filters.status || undefined) as
              | TaskStatus
              | undefined,
            priority: (next.filters.priority || undefined) as
              | TaskPriority
              | undefined,
            includeArchived: next.filters.archived === "true",
            limit: next.limit,
            sortBy: next.sortBy,
            sortOrder: next.sortOrder,
          });
        }}
        sorts={[
          { value: "createdAt", label: "Created" },
          { value: "title", label: "Title" },
          { value: "status", label: "Status" },
          { value: "priority", label: "Priority" },
          { value: "dueAt", label: "Due date" },
        ]}
        filters={[
          {
            key: "status",
            label: "Status",
            options: statusOptions.map((value) => ({
              value,
              label: value.replaceAll("_", " ").toLowerCase(),
            })),
          },
          {
            key: "priority",
            label: "Priority",
            options: priorityOptions.map((value) => ({
              value,
              label: value.toLowerCase(),
            })),
          },
          {
            key: "archived",
            label: "Archived records",
            allLabel: "Exclude archived",
            options: [{ value: "true", label: "Include archived" }],
          },
        ]}
      />

      {message ? (
        <div
          role="alert"
          className="mt-4 rounded-ui border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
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
          icon={<ListTodo className="size-6" />}
          text={
            tableQuery.q || Object.values(tableQuery.filters).some(Boolean)
              ? "Change or clear your search and filters to see more tasks."
              : canCreateTask
                ? "Use New task to start tracking work here."
                : "Tasks shared with you will appear here."
          }
          title={
            tableQuery.q || Object.values(tableQuery.filters).some(Boolean)
              ? "No matching tasks"
              : "No tasks yet"
          }
        />
      ) : (
        <>
          <div className="mt-4">
            <DataTable
              label={heading}
              className="task-list"
              sort={{
                key: tableQuery.sortBy,
                direction: tableQuery.sortOrder,
                columns: {
                  Task: "title",
                  Status: "status",
                  Priority: "priority",
                  "Due date": "dueAt",
                },
                onChange: (sortBy, sortOrder) => {
                  setTableQuery((current) => ({
                    ...current,
                    sortBy,
                    sortOrder,
                  }));
                  setAppliedFilters((current) => ({
                    ...current,
                    sortBy,
                    sortOrder,
                  }));
                },
              }}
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
                  onRestore={() =>
                    void changeTask(task, task.permissions.canRestore, () =>
                      restoreTask(accessToken, task.id),
                    )
                  }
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

          <TablePagination
            count={tasks.length}
            hasMore={Boolean(pageInfo?.hasNextPage)}
            loading={isRefreshing}
            onLoadMore={() =>
              void loadTasks({
                append: true,
                cursor: pageInfo?.nextCursor,
                withRefreshState: true,
              })
            }
            error={message}
          />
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
          <section className="max-h-[90dvh] w-full max-w-4xl overflow-y-auto rounded-ui bg-surface p-5 shadow-xl">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold">{resourcesTask.title}</h3>
              <button
                type="button"
                className="rounded-ui border border-slate-300 px-3 py-2 text-sm"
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
