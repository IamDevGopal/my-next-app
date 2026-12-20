"use client";

import { OwnerLabel } from "@/components/ui/owner-label";

import {
  Building2,
  ChevronRight,
  ChevronsUpDown,
  Layers3,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { useSession } from "@/features/auth/providers/session-provider";
import { signOutCurrentSession } from "@/features/auth/services/session-actions";
import {
  CompanyAdministrationProvider,
  useCompanyAdministration,
} from "@/features/companies/providers/company-administration-provider";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { UserAvatar } from "@/features/users/components/user-avatar";
import type { WorkspaceData } from "@/features/workspaces/schemas/workspace.schema";
import { Brand } from "./brand";
import { getDashboardNavigation } from "./dashboard-navigation";
import { AccountMenu } from "./account-menu";

interface DashboardShellProps {
  children: ReactNode;
  workspace?: WorkspaceData;
  heading?: string;
  workspaceLoading?: boolean;
}

export function DashboardShell(props: DashboardShellProps) {
  const pathname = usePathname() ?? "/dashboard";
  return (
    <CompanyAdministrationProvider context={pathname}>
      <DashboardShellContent {...props} />
    </CompanyAdministrationProvider>
  );
}

function DashboardShellContent({
  children,
  workspace,
  heading,
  workspaceLoading = false,
}: DashboardShellProps) {
  const pathname = usePathname() ?? "/dashboard";
  const router = useRouter();
  const signOutLock = useRef(false);
  const [signingOut, setSigningOut] = useState(false);
  const { accessToken, sessionVersion, currentUser: user } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerPanel, setHeaderPanel] = useState<
    "account" | "notifications" | null
  >(null);
  const setAccountOpen = useCallback((open: boolean) => {
    setHeaderPanel((current) =>
      open ? "account" : current === "account" ? null : current,
    );
  }, []);
  const setNotificationsOpen = useCallback((open: boolean) => {
    setHeaderPanel((current) =>
      open ? "notifications" : current === "notifications" ? null : current,
    );
  }, []);
  const { admission } = useCompanyAdministration();
  const companyAccess =
    admission.status === "allowed" ? admission.profile : null;
  const companyPage = pathname === "/dashboard/company";
  const workspacePage =
    !!workspace && pathname.startsWith(`/dashboard/workspaces/${workspace.id}`);

  useEffect(() => {
    setMobileOpen(false);
    setHeaderPanel(null);
  }, [pathname, sessionVersion]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  const companyName = companyAccess?.company.name ?? null;
  const navigationItems = getDashboardNavigation(
    workspace?.id,
    companyName !== null,
  );
  const active = [...navigationItems]
    .sort((a, b) => b.href.length - a.href.length)
    .find(
      (item) =>
        pathname === item.href ||
        (item.href !== "/dashboard" && pathname.startsWith(item.href + "/")),
    );
  const detail =
    workspace &&
    pathname.startsWith("/dashboard/workspaces/" + workspace.id + "/tasks/");
  const pageTitle =
    heading ??
    (detail
      ? "Task details"
      : (active?.label ??
        (companyPage
          ? "Company administration"
          : pathname === "/dashboard"
            ? "Your workspace"
            : "Workspace")));
  const role = workspace?.role.replace("WORKSPACE_", "").toLowerCase();
  const readOnly = workspace?.role === "WORKSPACE_VIEWER";

  /* Both sign-out controls share one in-flight action and disabled state. */
  async function logout() {
    if (signOutLock.current) return;
    signOutLock.current = true;
    setSigningOut(true);
    try {
      const result = await signOutCurrentSession();
      if (result.sessionCleared) router.replace("/login");
    } finally {
      signOutLock.current = false;
      setSigningOut(false);
    }
  }

  const navigation = (
    <>
      <div className="flex h-20 shrink-0 items-center justify-between px-5">
        <Link
          href="/dashboard"
          aria-label="Cohespace workspaces"
          onClick={() => setMobileOpen(false)}
        >
          <Brand />
        </Link>
        <span className="lg:hidden">
          <IconButton
            label="Close navigation"
            onClick={() => setMobileOpen(false)}
          >
            <X className="size-5" />
          </IconButton>
        </span>
      </div>
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]">
        <div className="px-4">
          <Link
            href="/dashboard/workspaces"
            aria-current={
              pathname === "/dashboard/workspaces" ? "page" : undefined
            }
            onClick={() => setMobileOpen(false)}
            aria-label={
              workspace
                ? "Switch workspace from " + workspace.name
                : "View available workspaces"
            }
            className="flex min-w-0 items-center gap-3 rounded-ui border border-border bg-surface-muted/60 p-3 transition hover:border-primary/20 hover:bg-primary-soft/60"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-ui bg-primary-soft text-primary">
              {workspace?.kind === "COMPANY" ? (
                <Building2 aria-hidden="true" className="size-5" />
              ) : (
                <Layers3 aria-hidden="true" className="size-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">
                {workspace
                  ? workspace.kind === "COMPANY"
                    ? "Company workspace"
                    : "Personal workspace"
                  : "Your environments"}
              </p>
              <p className="mt-0.5 whitespace-normal break-words text-sm font-semibold leading-5 [overflow-wrap:anywhere]">
                {workspace?.name ??
                  (workspaceLoading
                    ? "Loading your workspace…"
                    : "Available workspaces")}
              </p>
              <p className="mt-1 text-xs font-medium text-primary">
                {workspace ? "Switch workspace" : "View available spaces"}
              </p>
            </div>
            <ChevronsUpDown
              aria-hidden="true"
              className="size-4 shrink-0 text-muted"
            />
          </Link>
        </div>
        <nav
          aria-label="Main navigation"
          className="min-w-0 space-y-5 px-4 py-5"
        >
          {(["Organization", "Workspace", "Meetings", "Account"] as const).map(
            (group) => {
              const items = navigationItems.filter(
                (item) =>
                  item.group === group &&
                  (group !== "Account" ||
                    item.href === "/dashboard/settings/security"),
              );
              if (!items.length) return null;
              return (
                <div
                  key={group}
                  className={
                    group === "Organization"
                      ? "min-w-0 border-b border-border pb-5"
                      : "min-w-0"
                  }
                >
                  {group !== "Organization" ? (
                    <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted">
                      {group}
                    </p>
                  ) : null}
                  <div className="space-y-1">
                    {items.map((item) => {
                      const selected =
                        active?.href === item.href ||
                        (item.href ===
                          `/dashboard/workspaces/${workspace?.id}/settings` &&
                          pathname.startsWith(item.href + "/"));
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={selected ? "page" : undefined}
                          onClick={() => setMobileOpen(false)}
                          className={
                            "flex min-h-12 min-w-0 items-center gap-3 rounded-ui border px-3 py-2 text-sm font-medium transition " +
                            (selected
                              ? "border-primary/20 bg-primary-soft text-primary"
                              : "border-transparent text-muted hover:border-border hover:bg-surface-muted hover:text-foreground")
                          }
                        >
                          <span
                            className={
                              "flex size-8 shrink-0 items-center justify-center rounded-ui " +
                              item.iconClassName
                            }
                          >
                            <item.icon aria-hidden="true" className="size-4" />
                          </span>
                          <span className="min-w-0 flex-1">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            },
          )}
        </nav>
      </div>
      <div className="shrink-0 border-t border-border p-4">
        <div className="flex min-w-0 items-center gap-3 rounded-ui p-2">
          <UserAvatar avatarUrl={user.avatarUrl} name={user.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="break-words text-sm font-semibold leading-5">
              {user.name}
            </p>
            <p className="mt-0.5 break-words text-xs leading-5 text-muted [overflow-wrap:anywhere]">
              {user.email}
            </p>
          </div>
          <IconButton
            danger
            label={signingOut ? "Signing out" : "Sign out"}
            disabled={signingOut}
            onClick={() => void logout()}
          >
            <LogOut aria-hidden="true" className="size-4" />
          </IconButton>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-ui focus:bg-primary focus:p-3 focus:text-white"
      >
        Skip to content
      </a>
      <aside
        aria-label="Dashboard sidebar"
        className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-border bg-surface lg:flex"
      >
        {navigation}
      </aside>
      {mobileOpen ? (
        <Dialog
          label="Workspace navigation"
          onClose={() => setMobileOpen(false)}
        >
          <div
            id="mobile-dashboard-navigation"
            className="absolute inset-y-0 left-0 flex w-[min(20rem,90vw)] flex-col border-r border-border bg-surface shadow-xl"
          >
            {navigation}
          </div>
        </Dialog>
      ) : null}
      <div className="min-w-0 lg:pl-72">
        <header className="sticky top-0 z-20 flex min-h-18 min-w-0 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-8">
          <span className="lg:hidden">
            <IconButton
              label="Open navigation"
              aria-haspopup="dialog"
              aria-expanded={mobileOpen}
              aria-controls={
                mobileOpen ? "mobile-dashboard-navigation" : undefined
              }
              onClick={() => {
                setHeaderPanel(null);
                setMobileOpen(true);
              }}
            >
              <Menu className="size-5" />
            </IconButton>
          </span>
          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="flex min-w-0 items-center gap-2 text-sm">
              <li className="hidden shrink-0 sm:block">
                <Link
                  href="/dashboard/workspaces"
                  className="text-muted hover:text-primary"
                >
                  Workspaces
                </Link>
              </li>
              <li aria-hidden="true" className="hidden sm:block">
                <ChevronRight className="size-3.5 text-muted" />
              </li>
              {workspacePage && workspace ? (
                <>
                  <li className="hidden min-w-0 break-words md:block [overflow-wrap:anywhere]">
                    <Link
                      href={"/dashboard/workspaces/" + workspace.id}
                      className="text-muted hover:text-primary"
                    >
                      {workspace.name}
                    </Link>
                  </li>
                  <li aria-hidden="true" className="hidden md:block">
                    <ChevronRight className="size-3.5 text-muted" />
                  </li>
                </>
              ) : null}
              <li
                className="min-w-0 break-words font-medium"
                aria-current="page"
              >
                {pageTitle}
              </li>
            </ol>
          </nav>
          {workspacePage && workspace ? (
            <NotificationBell
              key={`${sessionVersion}:${workspace.id}`}
              accessToken={accessToken}
              open={headerPanel === "notifications"}
              onOpenChange={setNotificationsOpen}
            />
          ) : null}
          <span
            className="mx-1 h-6 w-px shrink-0 bg-border"
            aria-hidden="true"
          />
          <AccountMenu
            key={sessionVersion}
            open={headerPanel === "account"}
            onOpenChange={setAccountOpen}
            signingOut={signingOut}
            onSignOut={() => void logout()}
            destinations={navigationItems.filter(
              (item) =>
                item.group === "Account" || item.group === "Organization",
            )}
            companyLabel={
              companyName === null ? null : (
                <>
                  {companyName} ·{" "}
                  {companyAccess?.role === "COMPANY_OWNER" ? (
                    <OwnerLabel>Company owner</OwnerLabel>
                  ) : (
                    "Company admin"
                  )}
                </>
              )
            }
          />
        </header>
        <main
          id="workspace-content"
          tabIndex={-1}
          className="mx-auto min-w-0 max-w-[1600px] scroll-mt-24 px-4 pb-12 pt-6 outline-none sm:px-8 sm:pt-8"
        >
          <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="workspace-eyebrow">
                {workspace?.company?.name ??
                  companyName ??
                  (workspace ? "Personal workspace" : "Your account")}
              </p>
              <h1 className="mt-2 break-words text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
                {pageTitle}
              </h1>
              <p className="workspace-description">
                {heading
                  ? "Choose an available environment to continue."
                  : detail
                    ? "Review the task, its discussion and supporting details."
                    : active?.description}
              </p>
            </div>
            {workspacePage && workspace ? (
              <span
                className={
                  "inline-flex items-center gap-2 rounded-ui border px-3 py-1.5 text-xs font-medium " +
                  (readOnly
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-border bg-surface text-muted")
                }
              >
                {workspace?.role === "WORKSPACE_OWNER" ? (
                  <OwnerLabel>Owner access</OwnerLabel>
                ) : (
                  <>
                    <ShieldCheck aria-hidden="true" className="size-3.5" />
                    <span className="capitalize">
                      {readOnly ? "Read-only access" : role + " access"}
                    </span>
                  </>
                )}
              </span>
            ) : null}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
