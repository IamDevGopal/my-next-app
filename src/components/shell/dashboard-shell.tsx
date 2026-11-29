"use client";

import { ChevronRight, LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { useSession } from "@/features/auth/providers/session-provider";
import { signOutCurrentSession } from "@/features/auth/services/session-actions";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { UserAvatar } from "@/features/users/components/user-avatar";
import { Brand } from "./brand";
import { dashboardNavigation } from "./dashboard-navigation";

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { accessToken, currentUser: user } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const signOutLock = useRef(false);
  const active = dashboardNavigation.find(item => pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href + "/")));
  useEffect(() => { setMobileOpen(false); }, [pathname]);
  async function logout() {
    if (signOutLock.current) return;
    signOutLock.current = true; setSigningOut(true);
    try { const result = await signOutCurrentSession(); if (result.sessionCleared) router.replace("/login"); }
    finally { signOutLock.current = false; setSigningOut(false); }
  }
  const navigation = <>
    <div className="flex h-20 items-center justify-between px-6"><Link href="/dashboard" aria-label="TaskFlow overview" onClick={() => setMobileOpen(false)}><Brand /></Link><span className="lg:hidden"><IconButton label="Close navigation" onClick={() => setMobileOpen(false)}><X className="size-5" /></IconButton></span></div>
    <div className="mx-4 flex items-center gap-3 rounded-xl border border-border bg-surface-muted/70 p-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-sm font-semibold text-primary">{user.name.slice(0, 1).toUpperCase()}</span><div className="min-w-0 flex-1"><p className="text-xs text-muted">Your workspace</p><p className="truncate text-sm font-semibold">{user.name}</p></div></div>
    <nav aria-label="Main navigation" className="flex-1 space-y-7 overflow-y-auto px-4 py-6">{["Workspace", "Collaboration", "Account"].map(group => <div key={group}><p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">{group}</p><div className="space-y-1">{dashboardNavigation.filter(item => item.group === group).map(item => { const Icon = item.icon; const selected = active?.href === item.href; return <Link key={item.href} href={item.href} aria-current={selected ? "page" : undefined} onClick={() => setMobileOpen(false)} className={"flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition " + (selected ? "bg-primary-soft text-primary ring-1 ring-emerald-100" : "text-muted hover:bg-surface-muted hover:text-foreground")}><Icon aria-hidden="true" className="size-[18px]" /><span>{item.label}</span>{selected ? <span aria-hidden="true" className="ml-auto size-1.5 rounded-full bg-primary" /> : null}</Link>; })}</div></div>)}</nav>
    <div className="border-t border-border p-4"><div className="flex items-center gap-3 rounded-lg p-2"><UserAvatar avatarUrl={user.avatarUrl} name={user.name} size="sm" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{user.name}</p><p className="truncate text-xs text-muted">{user.email}</p></div><IconButton label={signingOut ? "Signing out" : "Sign out"} disabled={signingOut} onClick={() => void logout()}><LogOut className="size-4" /></IconButton></div></div>
  </>;
  return <div className="min-h-dvh bg-background text-foreground">
    <a href="#workspace-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:p-3 focus:text-white">Skip to content</a>
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface lg:flex">{navigation}</aside>
    {mobileOpen ? <Dialog label="Workspace navigation" onClose={() => setMobileOpen(false)}><div className="absolute inset-y-0 left-0 flex w-[min(20rem,90vw)] flex-col bg-surface shadow-xl">{navigation}</div></Dialog> : null}
    <div className="min-w-0 lg:pl-64">
      <header className="sticky top-0 z-20 flex min-h-18 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-8">
        <span className="lg:hidden"><IconButton label="Open navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}><Menu className="size-5" /></IconButton></span>
        <nav aria-label="Breadcrumb" className="min-w-0 flex-1"><ol className="flex items-center gap-2 text-sm"><li><Link href="/dashboard" className="text-muted hover:text-primary">Workspace</Link></li><li aria-hidden="true"><ChevronRight className="size-3.5 text-slate-300" /></li><li className="truncate font-medium" aria-current="page">{active?.label ?? "Workspace"}</li></ol></nav>
        <NotificationBell accessToken={accessToken} /><div className="mx-1 h-6 w-px bg-border" /><Link href="/dashboard/settings/profile" aria-label="Open your profile"><UserAvatar avatarUrl={user.avatarUrl} name={user.name} size="sm" /></Link>
      </header>
      <main id="workspace-content" tabIndex={-1} className="scroll-mt-24 mx-auto min-w-0 max-w-[1600px] px-4 pb-12 pt-6 outline-none sm:px-8 sm:pt-8">
        <div className="mb-7"><p className="workspace-eyebrow">{active?.group ?? "Workspace"}</p><h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{active?.label ?? "Workspace"}</h1><p className="workspace-description">{active?.description}</p></div>
        {children}
      </main>
    </div>
  </div>;
}
