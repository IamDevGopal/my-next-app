"use client";

import Link from "next/link";
import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";
import {
  Archive,
  ArchiveRestore,
  Edit3,
  Wrench,
  MessageSquare,
  Paperclip,
  UsersRound,
} from "lucide-react";
import { DataTableCell, DataTableRow } from "@/components/ui/data-table";
import { IconButton } from "@/components/ui/icon-button";
import { Select } from "@/components/ui/select";
import type { TaskData, TaskPriority, TaskStatus } from "../types/task.type";
import {
  statusOptions,
  priorityOptions,
} from "../constants/task-options.constants";
import {
  TaskStatusBadge,
  TaskPriorityBadge,
  ArchivedBadge,
} from "./task-metadata";
import { formatDateTime, formatEnum } from "../helpers/task-display.helper";

interface TaskTableRowProps {
  busy: boolean;
  onArchive: () => void;
  onRestore: () => void;
  onEdit: () => void;
  onManageAssignments: () => void;
  onManageAttachments: () => void;
  onManageComments: () => void;
  onManageResources: () => void;
  onPriorityChange: (value: TaskPriority) => void;
  onStatusChange: (value: TaskStatus) => void;
  task: TaskData;
}

export function TaskTableRow({
  busy,
  onArchive,
  onRestore,
  onEdit,
  onManageAssignments,
  onManageAttachments,
  onManageComments,
  onManageResources,
  onPriorityChange,
  onStatusChange,
  task,
}: TaskTableRowProps) {
  const workspace = useWorkspace();
  const workspaceCanWrite = workspace.role !== "WORKSPACE_VIEWER";
  const canMutate =
    workspaceCanWrite && task.permissions.canUpdate && !task.archivedAt;
  return (
    <DataTableRow>
      <DataTableCell label="Task" primary>
        <Link
          href={`/dashboard/workspaces/${workspace.id}/tasks/${task.id}`}
          className="break-words font-semibold leading-5 tracking-tight hover:text-primary"
          title={task.description ?? undefined}
        >
          {task.title}
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
          <span className="break-words">
            {task.scope === "TEAM"
              ? (task.team?.name ?? "Team task")
              : task.scope === "SHARED"
                ? "Shared task"
                : "Individual task"}
          </span>
          {task.archivedAt ? (
            <ArchivedBadge />
          ) : (
            !canMutate && <span>Read only</span>
          )}
          <button
            type="button"
            onClick={onManageComments}
            aria-label={`${task.commentsCount} comments for ${task.title}`}
            className="inline-flex min-h-7 items-center gap-1 rounded-ui px-1.5 font-medium text-primary hover:bg-primary-soft"
          >
            <MessageSquare aria-hidden="true" className="size-4" />
            {task.commentsCount}
          </button>
          <button
            type="button"
            onClick={onManageAttachments}
            aria-label={`${task.attachmentsCount} attachments for ${task.title}`}
            className="inline-flex min-h-7 items-center gap-1 rounded-ui px-1.5 font-medium text-primary hover:bg-primary-soft"
          >
            <Paperclip aria-hidden="true" className="size-4" />
            {task.attachmentsCount}
          </button>
        </div>
      </DataTableCell>
      <DataTableCell label="Status">
        {canMutate ? (
          <Select
            label={`Status for ${task.title}`}
            hideLabel
            size="compact"
            value={task.status}
            selectedDisplay={<TaskStatusBadge status={task.status} />}
            disabled={busy}
            onChange={(value) => onStatusChange(value as TaskStatus)}
            options={statusOptions.map((value) => ({
              value,
              label: formatEnum(value),
            }))}
          />
        ) : (
          <TaskStatusBadge status={task.status} />
        )}
      </DataTableCell>
      <DataTableCell label="Priority">
        {canMutate ? (
          <Select
            label={`Priority for ${task.title}`}
            hideLabel
            size="compact"
            value={task.priority}
            selectedDisplay={<TaskPriorityBadge priority={task.priority} />}
            disabled={busy}
            onChange={(value) => onPriorityChange(value as TaskPriority)}
            options={priorityOptions.map((value) => ({
              value,
              label: formatEnum(value),
            }))}
          />
        ) : (
          <TaskPriorityBadge priority={task.priority} />
        )}
      </DataTableCell>
      <DataTableCell label="Due date">
        {task.dueAt ? (
          <time
            dateTime={task.dueAt}
            data-tooltip={formatDateTime(task.dueAt)}
            className="text-xs leading-5 tabular-nums text-muted"
          >
            {new Date(task.dueAt).toLocaleDateString(undefined, {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </time>
        ) : (
          <span className="text-xs text-muted">No due date</span>
        )}
      </DataTableCell>
      <DataTableCell label="Assignees">
        <button
          type="button"
          onClick={onManageAssignments}
          className="flex min-h-8 w-full items-center gap-1.5 rounded-ui text-left text-xs text-muted hover:text-primary"
          aria-label={`Manage assignments for ${task.title}`}
        >
          <UsersRound
            aria-hidden="true"
            className="size-4 shrink-0 text-primary"
          />
          <span>
            {task.assignees.length
              ? task.assignees
                  .slice(0, 2)
                  .map(
                    (assignment) =>
                      assignment.assigneeUser?.name ?? "Assigned target",
                  )
                  .join(", ") +
                (task.assignees.length > 2
                  ? ` +${task.assignees.length - 2}`
                  : "")
              : "Unassigned"}
          </span>
        </button>
        <p className="text-xs leading-5 text-muted">
          Created by {task.creator.name}
        </p>
      </DataTableCell>
      <DataTableCell label="Actions" wide>
        <div className="flex flex-wrap items-center gap-1 [&>button]:size-8 [&>button]:min-h-8">
          <IconButton
            label={`Tools and activity for ${task.title}`}
            onClick={onManageResources}
          >
            <Wrench className="size-4" />
          </IconButton>
          {canMutate ? (
            <IconButton
              label={`Edit ${task.title}`}
              disabled={busy}
              onClick={onEdit}
            >
              <Edit3 className="size-4" />
            </IconButton>
          ) : null}
          {workspaceCanWrite && task.permissions.canRestore && (
            <IconButton
              label={"Restore " + task.title}
              disabled={busy}
              onClick={onRestore}
            >
              <ArchiveRestore className="size-4" />
            </IconButton>
          )}
          {workspaceCanWrite &&
          task.permissions.canArchive &&
          !task.archivedAt ? (
            <IconButton
              label={`Archive ${task.title}`}
              danger
              disabled={busy}
              onClick={onArchive}
            >
              <Archive className="size-4" />
            </IconButton>
          ) : null}
        </div>
      </DataTableCell>
    </DataTableRow>
  );
}
