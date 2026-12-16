import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  icon,
  children,
  filtered = false,
}: {
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
  filtered?: boolean;
}) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-ui border border-dashed border-border bg-surface-muted/40 px-5 py-8 text-center">
      <span
        aria-hidden="true"
        className="mb-1 flex size-10 items-center justify-center rounded-ui bg-primary-soft text-primary [&>svg]:size-5"
      >
        {icon ?? <Inbox />}
      </span>
      <h3 className="text-sm font-semibold text-foreground">
        {filtered ? "No matching results" : title}
      </h3>
      {(filtered || description) && (
        <p className="max-w-md text-sm leading-6 text-muted">
          {filtered
            ? "Change or clear your search and filters to see more results."
            : description}
        </p>
      )}
      {children && (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {children}
        </div>
      )}
    </div>
  );
}
