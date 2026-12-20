"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { DashboardShell } from "./dashboard-shell";
import { AccountDashboard } from "./account-dashboard";

const WORKSPACE_ROUTE = new RegExp(
  "^/dashboard/workspaces/[a-f0-9-]{36}(?:/(?:tasks(?:/[a-f0-9-]{36})?|teams|files|people|chat|settings(?:/notifications)?))?$",
  "i",
);
const ACCOUNT_ROUTES = [
  "/dashboard",
  "/dashboard/workspaces",
  "/dashboard/company",
  "/dashboard/settings/security",
  "/dashboard/settings/profile",
  "/dashboard/settings/notifications",
];

/* Workspace routes own admission. Account pages restore navigation context;
 * the unscoped notifications shortcut resolves to an admitted workspace route. */
export function DashboardBoundary({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/dashboard";
  if (WORKSPACE_ROUTE.test(pathname)) return children;
  const accountRoute =
    ACCOUNT_ROUTES.includes(pathname) ||
    /^\/dashboard\/(?:meetings|communication)(?:\/[a-f0-9-]{36})?$/i.test(
      pathname,
    );
  if (accountRoute) return <AccountDashboard>{children}</AccountDashboard>;

  return (
    <DashboardShell heading="Choose a workspace">
      <section className="workspace-panel p-6 sm:p-8">
        <h2 className="text-lg font-semibold">
          This destination needs a workspace
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          Open an available environment to find its tasks, people and
          conversations.
        </p>
        <Link
          href="/dashboard/workspaces"
          className="mt-5 inline-flex min-h-11 items-center rounded-ui bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          View your workspaces
        </Link>
      </section>
    </DashboardShell>
  );
}
