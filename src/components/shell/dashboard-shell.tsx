"use client";

import { LayoutDashboard, LogOut, Settings2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useSession } from "@/features/auth/providers/session-provider";
import { signOutCurrentSession } from "@/features/auth/services/session-actions";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { OnlineIndicator } from "@/features/presence/components/online-indicator";
import { useUserPresence } from "@/features/presence/providers/presence-provider";
import { UserAvatar } from "@/features/users/components/user-avatar";
import { dashboardNavigation } from "./dashboard-navigation";

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { accessToken, currentUser: user } = useSession();
  const isUserOnline = useUserPresence();
  const [signingOut, setSigningOut] = useState(false);
  const active = dashboardNavigation.find(
    (item) => pathname === item.href || pathname?.startsWith(`${item.href}/`),
  );

  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const result = await signOutCurrentSession();
      if (result.sessionCleared) router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-100">
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:p-3"
      >
        Skip to content
      </a>
      <div className="grid min-h-screen items-stretch lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="z-30 border-b border-slate-200 bg-white p-3 shadow-sm sm:p-6 lg:flex lg:min-h-screen lg:self-stretch lg:flex-col lg:border-b-0 lg:border-r lg:shadow-none">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex size-9 items-center justify-center rounded-md bg-emerald-700 text-white sm:size-10">
              <LayoutDashboard className="size-4 sm:size-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-emerald-700">TaskFlow</p>
              <p className="text-base font-semibold text-slate-950">
                Workspace
              </p>
            </div>
          </div>
          <nav
            aria-label="Workspace"
            className="mt-3 grid grid-cols-3 gap-1 sm:mt-6 lg:grid-cols-1"
          >
            {dashboardNavigation
              .filter((item) => item.primary)
              .map((item) => {
                const selected = active?.href === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={selected ? "page" : undefined}
                    aria-label={item.label}
                    className={`flex h-10 min-w-0 items-center justify-center gap-2 rounded-md px-2 text-sm font-semibold transition sm:justify-start sm:gap-3 sm:px-3 ${selected ? "bg-emerald-50 text-emerald-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                    <span className="max-[360px]:sr-only">{item.label}</span>
                  </Link>
                );
              })}
          </nav>
          <div className="mt-3 flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 p-2 sm:mt-6 sm:block sm:p-3 lg:sticky lg:bottom-6">
            <div className="flex items-center gap-3">
              <div className="relative">
                <UserAvatar
                  avatarUrl={user.avatarUrl}
                  name={user.name}
                  size="sm"
                />
                <div className="absolute -bottom-0.5 -right-0.5">
                  <OnlineIndicator isOnline={isUserOnline(user.id)} size="sm" />
                </div>
              </div>
              <div className="min-w-0 max-[360px]:hidden sm:block">
                <p className="truncate text-sm font-semibold text-slate-950">
                  {user.name}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {user.profile?.headline ?? user.email}
                </p>
              </div>
            </div>
            <button
              className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 sm:mt-3 sm:h-10 sm:w-full"
              onClick={() => void logout()}
              disabled={signingOut}
              type="button"
            >
              <LogOut aria-hidden="true" className="size-4" />
              <span className="max-[360px]:sr-only">
                {signingOut ? "Signing out…" : "Logout"}
              </span>
            </button>
          </div>
        </aside>
        <main
          id="workspace-content"
          tabIndex={-1}
          className="min-w-0 p-3 outline-none sm:p-6"
        >
          <div className="mx-auto max-w-7xl min-w-0">
            <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-emerald-700">
                  {active?.group ?? "Workspace"}
                </p>
                <h1 className="mt-1 text-xl font-semibold text-slate-950 sm:text-2xl">
                  {active?.label ?? "Workspace"}
                </h1>
                {active ? (
                  <p className="mt-1 text-sm text-slate-500">
                    {active.description}
                  </p>
                ) : null}
              </div>
              <div className="flex w-full items-center gap-3 rounded-md border border-slate-200 bg-white px-3 py-2 shadow-sm sm:w-auto">
                <UserAvatar
                  avatarUrl={user.avatarUrl}
                  name={user.name}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-950">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {user.email}
                  </p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <NotificationBell accessToken={accessToken} />
                  <Link
                    href="/dashboard/settings/profile"
                    aria-label="Profile settings"
                    title="Profile settings"
                    aria-current={
                      active?.href === "/dashboard/settings/profile"
                        ? "page"
                        : undefined
                    }
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition hover:bg-slate-50"
                  >
                    <Settings2 aria-hidden="true" className="size-4" />
                  </Link>
                  <Link
                    href="/dashboard/settings/security"
                    aria-label="Security settings"
                    title="Security settings"
                    aria-current={
                      active?.href === "/dashboard/settings/security"
                        ? "page"
                        : undefined
                    }
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition hover:bg-slate-50"
                  >
                    <ShieldCheck aria-hidden="true" className="size-4" />
                  </Link>
                </div>
              </div>
            </header>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
