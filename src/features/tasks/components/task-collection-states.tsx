"use client";

import { Plus } from "lucide-react";
import { EmptyState as SharedEmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export function TaskListSkeleton({ compact }: { compact: boolean }) {
  return (
    <div
      role="status"
      aria-label="Loading tasks"
      className="mt-4 divide-y divide-border rounded-ui border border-border"
    >
      {Array.from({ length: compact ? 3 : 4 }).map((_, index) => (
        <div
          aria-hidden="true"
          className="grid gap-4 p-4 sm:grid-cols-[2fr_1fr_1fr]"
          key={index}
        >
          <div className="h-10 w-full animate-pulse rounded-ui bg-surface-muted" />
          <div className="h-10 w-full animate-pulse rounded-ui bg-surface-muted" />
          <div className="h-10 w-full animate-pulse rounded-ui bg-surface-muted" />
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
    <SharedEmptyState icon={icon} title={title} description={text}>
      {actionLabel && onAction && (
        <Button variant="primary" onClick={onAction}>
          <Plus aria-hidden="true" className="size-4" />
          {actionLabel}
        </Button>
      )}
    </SharedEmptyState>
  );
}
