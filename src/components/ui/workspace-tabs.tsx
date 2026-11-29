import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export interface WorkspaceTab {
  value: string;
  label: string;
  href: string;
  icon?: LucideIcon;
  count?: number;
}

export function WorkspaceTabs({
  items,
  active,
  label,
  className = "",
}: {
  items: WorkspaceTab[];
  active: string;
  label: string;
  className?: string;
}) {
  return (
    <nav
      aria-label={label}
      className={
        "flex min-w-0 gap-1 overflow-x-auto border-b border-border px-3 sm:px-5 " +
        className
      }
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.value}
            href={item.href}
            scroll={false}
            aria-current={active === item.value ? "page" : undefined}
            className={
              "inline-flex min-h-13 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium transition " +
              (active === item.value
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:border-slate-200 hover:text-foreground")
            }
          >
            {Icon ? (
              <Icon
                aria-hidden="true"
                className="size-5 shrink-0 text-primary"
              />
            ) : null}
            {item.label}
            {item.count !== undefined && item.count > 0 ? (
              <span className="rounded-md bg-surface-muted px-1.5 py-0.5 text-xs tabular-nums">
                {item.count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
