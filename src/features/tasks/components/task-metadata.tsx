"use client";

import {
  Archive,
  CircleCheck,
  CircleDashed,
  CircleX,
  Flag,
  LoaderCircle,
  ScanEye,
  TriangleAlert,
  UsersRound,
} from "lucide-react";

import { UserAvatar } from "@/features/users/components/user-avatar";
import type { TaskData, TaskPriority, TaskStatus } from "../types/task.type";

import { formatEnum } from "../helpers/task-display.helper";

export function TaskMetaBlock({
  avatar,
  icon,
  label,
  value,
}: {
  avatar?: React.ReactNode;
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-ui bg-surface-muted px-3 py-2.5">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-ui bg-primary-soft text-primary [&>svg]:size-5">
        {avatar ?? icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          {label}
        </p>
        <p className="truncate text-sm font-semibold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const icons = {
    TODO: CircleDashed,
    IN_PROGRESS: LoaderCircle,
    IN_REVIEW: ScanEye,
    DONE: CircleCheck,
    CANCELLED: CircleX,
  };
  const Icon = icons[status];
  const styles: Record<TaskStatus, string> = {
    TODO: "bg-slate-100 text-slate-700",
    IN_PROGRESS: "bg-primary-soft text-primary",
    IN_REVIEW: "bg-accent/10 text-accent-foreground",
    DONE: "bg-success-surface text-success",
    CANCELLED: "bg-danger-surface text-danger",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-ui px-2 py-1 text-xs font-semibold ${styles[status]}`}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {formatEnum(status)}
    </span>
  );
}

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  const Icon = priority === "URGENT" ? TriangleAlert : Flag;
  const styles: Record<TaskPriority, string> = {
    LOW: "bg-slate-100 text-muted",
    MEDIUM: "bg-amber-50 text-amber-700",
    HIGH: "bg-orange-50 text-orange-700",
    URGENT: "bg-danger-surface text-danger",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-ui px-2 py-1 text-xs font-semibold ${styles[priority]}`}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {formatEnum(priority)}
    </span>
  );
}

export function ArchivedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-ui bg-slate-200 px-2 py-1 text-xs font-semibold text-slate-700">
      <Archive aria-hidden="true" className="size-4" />
      Archived
    </span>
  );
}

export function TaskAssigneeChip({
  assignment,
}: {
  assignment: TaskData["assignees"][number];
}) {
  const user = assignment.assigneeUser;

  return (
    <div className="inline-flex min-w-0 items-center gap-2 rounded-ui bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
      {user ? (
        <UserAvatar avatarUrl={user.avatarUrl} name={user.name} size="sm" />
      ) : (
        <div className="flex size-7 items-center justify-center rounded-full bg-surface text-muted">
          <UsersRound aria-hidden="true" className="size-4 text-primary" />
        </div>
      )}
      <span className="truncate">
        {user
          ? user.username
            ? `${user.name} (@${user.username})`
            : user.name
          : "Assigned target"}
      </span>
    </div>
  );
}
