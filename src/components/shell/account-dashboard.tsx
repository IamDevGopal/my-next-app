"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useAccountWorkspace } from "@/features/workspaces/hooks/use-account-workspace";
import { DashboardShell } from "./dashboard-shell";

export function AccountDashboard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { workspace, loading, error, retry } = useAccountWorkspace();
  const notifications = pathname === "/dashboard/settings/notifications";
  const enterWorkspace = pathname === "/dashboard" || notifications;

  useEffect(() => {
    if (!enterWorkspace || !workspace) return;
    router.replace(
      `/dashboard/workspaces/${workspace.id}${notifications ? "/settings/notifications" : ""}`,
    );
  }, [enterWorkspace, notifications, router, workspace]);

  return (
    <DashboardShell workspace={workspace} workspaceLoading={loading}>
      {error ? (
        <div
          role="alert"
          className="mb-5 rounded-ui border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <p>Workspace selection could not be loaded. {error}</p>
          <Button className="mt-3" onClick={retry}>
            Retry workspace selection
          </Button>
          <Link
            href="/dashboard/workspaces"
            className="ml-3 font-semibold underline"
          >
            View workspaces
          </Link>
        </div>
      ) : null}
      {enterWorkspace && (loading || workspace) ? (
        <p role="status" className="workspace-panel p-6 text-sm text-muted">
          Opening your workspace…
        </p>
      ) : notifications ? (
        !error && (
          <section className="workspace-panel p-6 text-sm text-muted">
            <p>
              No active workspace is available for notifications. Company
              members can contact their company administrator.
            </p>
            <Link
              href="/dashboard/workspaces"
              className="mt-3 inline-block font-semibold text-primary"
            >
              View workspaces and invitations
            </Link>
          </section>
        )
      ) : (
        children
      )}
    </DashboardShell>
  );
}
