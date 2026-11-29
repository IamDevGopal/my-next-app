"use client";

import Link from "next/link";
import {
  Archive,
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
  onEdit,
  onManageAssignments,
  onManageAttachments,
  onManageComments,
  onManageResources,
  onPriorityChange,
  onStatusChange,
  task,
}: TaskTableRowProps) {
  const canMutate = task.permissions.canUpdate && !task.archivedAt;
  return (
    <DataTableRow>
      <DataTableCell label="Task" primary>
        <Link
          href={`/dashboard/tasks/${task.id}`}
          className="font-semibold leading-6 tracking-tight hover:text-primary"
        >
          {task.title}
        </Link>
        <p className="mt-1 text-xs text-muted">
          {task.scope === "TEAM"
            ? task.team?.name
            : task.scope === "SHARED"
              ? "Shared task"
              : "Personal workspace"}
        </p>
        {task.description ? (
          <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted">
            {task.description}
          </p>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {task.archivedAt ? (
            <ArchivedBadge />
          ) : (
            <span className="text-[11px] text-muted">
              {canMutate ? "Can edit" : "Read only"}
            </span>
          )}
          <button
            type="button"
            onClick={onManageComments}
            aria-label={`${task.commentsCount} comments for ${task.title}`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-sky-700 hover:bg-sky-50"
          >
            <MessageSquare aria-hidden="true" className="size-5" />
            {task.commentsCount}
          </button>
          <button
            type="button"
            onClick={onManageAttachments}
            aria-label={`${task.attachmentsCount} attachments for ${task.title}`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-violet-700 hover:bg-violet-50"
          >
            <Paperclip aria-hidden="true" className="size-5" />
            {task.attachmentsCount}
          </button>
        </div>
      </DataTableCell>
      <DataTableCell label="Status">
        {canMutate ? (
          <Select
            label={`Status for ${task.title}`}
            hideLabel
            value={task.status}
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
            value={task.priority}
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
            className="text-xs leading-5 tabular-nums text-muted"
          >
            {formatDateTime(task.dueAt)}
          </time>
        ) : (
          <span className="text-xs text-muted">No due date</span>
        )}
      </DataTableCell>
      <DataTableCell label="Assignees">
        <button
          type="button"
          onClick={onManageAssignments}
          className="flex min-h-10 w-full items-center gap-2 rounded-lg text-left text-xs text-muted hover:text-primary"
          aria-label={`Manage assignments for ${task.title}`}
        >
          <UsersRound
            aria-hidden="true"
            className="size-5 shrink-0 text-sky-700"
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
        <p className="mt-1 text-[11px] text-muted">
          Created by {task.creator.name}
        </p>
      </DataTableCell>
      <DataTableCell label="Actions" wide>
        <div className="flex flex-wrap items-center gap-1">
          <IconButton
            label={`Tools and activity for ${task.title}`}
            onClick={onManageResources}
          >
            <Wrench className="size-5" />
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
          {task.permissions.canArchive && !task.archivedAt ? (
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
