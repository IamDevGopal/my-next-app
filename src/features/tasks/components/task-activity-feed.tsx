"use client";
import { EmptyState } from "@/components/ui/empty-state";

import { activityLabel } from "../helpers/task-activity.helper";
import { formatTaskTime } from "../helpers/task-time.helper";
import { formatEnum } from "../helpers/task-display.helper";
import type { TaskActivityPage } from "../types/task-resources.type";
import { buttonClass } from "../constants/task-resource.styles";

export function TaskActivityFeed({
  activity,
  busy,
  onMore,
}: {
  activity: TaskActivityPage;
  busy: boolean;
  onMore: () => Promise<void>;
}) {
  return (
    <div className="space-y-4">
      {!busy && !activity.activities.length ? (
        <EmptyState
          title="No recorded activity yet"
          description="Changes to this task will appear here."
        />
      ) : null}
      <ol className="space-y-3">
        {activity.activities.map((row) => (
          <li
            key={row.id}
            className="rounded-ui border border-border p-3 text-sm"
          >
            <p>
              <strong>{row.actor?.name ?? "System"}</strong> ·{" "}
              {activityLabel(row.action)}
            </p>
            {typeof row.metadata?.name === "string" ? (
              <p className="text-muted">{row.metadata.name}</p>
            ) : null}
            {typeof row.metadata?.status === "string" ? (
              <p className="text-muted">
                Status: {formatEnum(row.metadata.status)}
              </p>
            ) : null}
            <time className="text-xs text-muted" dateTime={row.createdAt}>
              {formatTaskTime(row.createdAt)}
            </time>
          </li>
        ))}
      </ol>
      {activity.hasMore ? (
        <button
          type="button"
          className={buttonClass}
          disabled={busy}
          onClick={() => void onMore()}
        >
          Load older activity
        </button>
      ) : null}
    </div>
  );
}
