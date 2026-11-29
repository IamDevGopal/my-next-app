"use client";

import { Plus } from "lucide-react";

export function TaskListSkeleton({ compact }: { compact: boolean }) {
  return (
    <div
      role="status"
      aria-label="Loading tasks"
      className="mt-4 divide-y divide-border rounded-xl border border-border"
    >
      {Array.from({ length: compact ? 3 : 4 }).map((_, index) => (
        <div
          aria-hidden="true"
          className="grid gap-4 p-4 sm:grid-cols-[2fr_1fr_1fr]"
          key={index}
        >
          <div className="h-10 w-full animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-10 w-full animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-10 w-full animate-pulse rounded-lg bg-surface-muted" />
        </div>
      ))}
    </div>
  );
}

interface EmptyStateProps {
  actionLabel?: string;
  icon: React.ReactNode;
  onAction?: () => void;
  text: string;
  title: string;
}

export function EmptyState({
  actionLabel,
  icon,
  onAction,
  text,
  title,
}: EmptyStateProps) {
  return (
    <div className="mt-5 flex min-h-64 items-center justify-center rounded-xl border border-border bg-surface p-6 text-center sm:p-8">
      <div>
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary [&>svg]:size-7">
          {icon}
        </div>
        <h3 className="mt-3 text-base font-semibold text-foreground">
          {title}
        </h3>
        <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>
        {actionLabel && onAction ? (
          <button
            className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover"
            onClick={onAction}
            type="button"
          >
            <Plus className="size-4" />
            {actionLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}
