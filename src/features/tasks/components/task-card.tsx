
"use client";

import Link from "next/link";
import { useRef } from "react";
import { Archive, Clock3, Edit3, Ellipsis, ListTodo, MessageSquare, Paperclip, UsersRound } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import type { TaskData, TaskPriority, TaskStatus } from "../types/task.type";
import { statusOptions, priorityOptions } from "../constants/task-options.constants";
import { InlineSelect } from "./task-controls";
import { TaskStatusBadge, TaskPriorityBadge, ArchivedBadge, TaskAssigneeChip } from "./task-metadata";
import { formatDateTime } from "../helpers/task-display.helper";

interface TaskCardProps {
  busy: boolean;
  canCreateTeamTask: boolean;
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


export function TaskCard({ busy, canCreateTeamTask, onArchive, onEdit, onManageAssignments, onManageAttachments, onManageComments, onManageResources, onPriorityChange, onStatusChange, task }: TaskCardProps) {
  const menu = useRef<HTMLDetailsElement>(null);
  const canMutate = task.permissions.canUpdate && !task.archivedAt;

  function choose(action: () => void) {
    if (menu.current) {
      menu.current.open = false;
      menu.current.querySelector("summary")?.focus();
    }
    action();
  }

  return (
    <article className="min-w-0 rounded-xl border border-border bg-surface p-5 transition hover:border-emerald-200 hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <TaskStatusBadge status={task.status} />
          <TaskPriorityBadge priority={task.priority} />
          {task.archivedAt ? <ArchivedBadge /> : null}
        </div>
        <details ref={menu} className="relative shrink-0" onKeyDown={event => {
          if (event.key === "Escape") {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }} onBlur={event => {
          if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
        }}>
          <summary aria-label={"More actions for " + task.title} title="More task actions" className="flex size-8 list-none items-center justify-center rounded-lg text-muted hover:bg-surface-muted [&::-webkit-details-marker]:hidden">
            <Ellipsis aria-hidden="true" className="size-5" />
          </summary>
          <div className="absolute right-0 top-10 z-10 w-56 space-y-1 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
            <button type="button" className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm hover:bg-surface-muted" onClick={() => choose(onManageResources)}><ListTodo className="size-4 text-muted" />Task tools & activity</button>
            {canMutate ? <button type="button" disabled={busy} className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm hover:bg-surface-muted disabled:opacity-50" onClick={() => choose(onEdit)}><Edit3 className="size-4 text-muted" />Edit task</button> : null}
            {task.permissions.canArchive && !task.archivedAt ? <button type="button" disabled={busy} className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm text-danger hover:bg-danger-surface disabled:opacity-50" onClick={() => choose(onArchive)}><Archive className="size-4" />Archive task</button> : null}
          </div>
        </details>
      </div>
      <h4 className="mt-4 break-words text-base font-semibold leading-6 tracking-tight">
        <Link href={"/dashboard/tasks/" + task.id} className="hover:text-primary">{task.title}</Link>
      </h4>
      <p className="mt-1 text-xs text-muted">
        {task.scope === "TEAM" ? task.team?.name : task.scope === "SHARED" ? "Shared task" : "Personal workspace"}
        <span className="mx-2 text-slate-300">/</span>
        {task.archivedAt ? "Archived" : task.permissions.canUpdate ? "Can edit" : "Read only"}
      </p>
      {task.description ? <p className="mt-3 line-clamp-2 break-words text-sm leading-6 text-muted">{task.description}</p> : null}
      <div className="mt-4 flex items-center gap-2 text-xs text-muted">
        <Clock3 aria-hidden="true" className="size-3.5" />
        {task.dueAt ? formatDateTime(task.dueAt) : "No due date"}
      </div>
      {task.assignees.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {task.assignees.slice(0, 2).map(assignment => <TaskAssigneeChip key={assignment.id} assignment={assignment} />)}
          {task.assignees.length > 2 ? <span className="rounded-lg bg-surface-muted px-2 py-1 text-xs text-muted">+{task.assignees.length - 2}</span> : null}
        </div>
      ) : null}
      {canMutate ? (
        <details className="mt-4 rounded-lg border border-border">
          <summary className="px-3 py-2.5 text-xs font-semibold text-muted">Quick edit</summary>
          <div className="grid gap-3 border-t border-border p-3 sm:grid-cols-2">
            <InlineSelect disabled={busy} label="Status" onChange={value => onStatusChange(value as TaskStatus)} options={statusOptions} value={task.status} />
            <InlineSelect disabled={busy} label="Priority" onChange={value => onPriorityChange(value as TaskPriority)} options={priorityOptions} value={task.priority} />
          </div>
        </details>
      ) : null}
      <div className="mt-4 flex items-center gap-3 border-t border-border pt-3 text-xs text-muted">
        <button type="button" onClick={onManageComments} aria-label={task.commentsCount + " comments"} title="Open comments" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1 hover:text-primary"><MessageSquare aria-hidden="true" className="size-4" />{task.commentsCount}</button>
        <button type="button" onClick={onManageAttachments} aria-label={task.attachmentsCount + " attachments"} title="Open attachments" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1 hover:text-primary"><Paperclip aria-hidden="true" className="size-4" />{task.attachmentsCount}</button>
        <IconButton label="View task assignments" className="size-9 min-h-9" onClick={onManageAssignments}><UsersRound className="size-4" /></IconButton>
        <span className="ml-auto truncate">{task.scope === "TEAM" && !canCreateTeamTask ? "Viewer access" : task.creator.name}</span>
      </div>
    </article>
  );
}
