"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, Files, ListTodo, MessageSquare, RefreshCcw, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { useSession } from "@/features/auth/providers/session-provider";
import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { listTasks } from "@/features/tasks/api/tasks.api";
import type { TaskData } from "@/features/tasks/types/task.type";
import { listTeams } from "@/features/teams/api/teams.api";
import type { TeamSummaryData } from "@/features/teams/types/team.type";
import { getErrorMessage } from "@/lib/http/get-error-message";

/* Overview composes bounded snapshots from each feature's existing API owner. */
export function OverviewWorkspace() {
  const { accessToken, currentUser } = useSession();
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<TaskData[]>([]);
  const [teams, setTeams] = useState<TeamSummaryData[]>([]);
  const [errors, setErrors] = useState<{ tasks?: string; teams?: string }>({});
  useEffect(() => {
    const controller = new AbortController();
    const version = getAuthSessionVersion();
    const current = () => !controller.signal.aborted && version === getAuthSessionVersion();
    setLoading(true); setErrors({});
    void Promise.allSettled([listTasks(accessToken, { scope: "PERSONAL", limit: 5 }, controller.signal), listTeams(accessToken, { limit: 4 }, controller.signal)]).then(([taskResult, teamResult]) => {
      if (!current()) return;
      if (taskResult.status === "fulfilled") setTasks(taskResult.value.data.tasks);
      if (teamResult.status === "fulfilled") setTeams(teamResult.value.data.teams);
      setErrors({ tasks: taskResult.status === "rejected" ? getErrorMessage(taskResult.reason) : undefined, teams: teamResult.status === "rejected" ? getErrorMessage(teamResult.reason) : undefined });
      setLoading(false);
    });
    return () => controller.abort();
  }, [accessToken, attempt]);

  return <div className="space-y-7">
    <section className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-emerald-50/60 to-emerald-100/50 p-6 sm:p-8"><div aria-hidden="true" className="absolute -right-8 -top-20 size-64 rounded-full border-[32px] border-emerald-200/20" /><div className="relative flex flex-wrap items-start justify-between gap-5"><div><p className="workspace-eyebrow">Your space to make progress</p><h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Welcome back, {currentUser.name.split(" ")[0]}<span className="text-primary">.</span></h2><p className="mt-3 max-w-lg text-sm leading-6 text-muted">A clear view of your work, and a direct path to the people and projects that matter.</p><Link href="/dashboard/tasks" className="mt-6 inline-flex min-h-10 items-center gap-3 rounded-lg bg-primary px-4 text-sm font-semibold text-white shadow-sm hover:bg-primary-hover">Go to my tasks<ArrowRight className="size-4" /></Link></div><Button className="bg-surface/80" disabled={loading} onClick={() => setAttempt(value => value + 1)}><RefreshCcw className={"size-4 " + (loading ? "animate-spin" : "")} />Refresh</Button></div></section>
    <div className="grid gap-4 sm:grid-cols-3">{[{ title: "Team workspaces", description: "Find your people and shared work.", href: "/dashboard/teams", icon: UsersRound }, { title: "Conversations", description: "Keep every discussion in context.", href: "/dashboard/chat", icon: MessageSquare }, { title: "Your files", description: "Find the attachments you need.", href: "/dashboard/files", icon: Files }].map(item => <Link key={item.href} href={item.href} className="workspace-panel group flex items-start gap-4 p-5 transition hover:border-emerald-200 hover:shadow-md"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-primary"><item.icon className="size-5" /></span><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{item.title}</h3><ArrowUpRight className="size-4 text-slate-400 group-hover:text-primary" /></div><p className="mt-1.5 text-xs leading-5 text-muted">{item.description}</p></div></Link>)}</div>
    <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,1fr)]">
      <section className="workspace-panel min-w-0 overflow-hidden"><div className="workspace-toolbar"><div className="flex items-center gap-3"><ListTodo className="size-4 text-primary" /><h3 className="text-sm font-semibold">Personal tasks</h3></div><Link href="/dashboard/tasks" className="inline-flex items-center gap-2 text-xs font-semibold text-primary">View all<ArrowRight className="size-3.5" /></Link></div>{errors.tasks ? <div className="p-5"><Feedback>{errors.tasks}</Feedback></div> : loading ? <p role="status" className="p-8 text-sm text-muted">Loading your tasks…</p> : tasks.length ? <ul className="divide-y divide-border">{tasks.map(task => <li key={task.id}><Link href={"/dashboard/tasks/" + task.id} className="flex items-center gap-4 px-5 py-4 transition hover:bg-surface-muted/60"><CheckCircle2 className={"size-5 shrink-0 " + (task.status === "DONE" ? "text-primary" : "text-slate-300")} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{task.title}</p><p className="mt-1 text-xs capitalize text-muted">{task.status.toLowerCase().replaceAll("_", " ")}</p></div>{task.dueAt ? <span className="hidden items-center gap-1.5 text-xs text-muted sm:flex"><CalendarDays className="size-3.5" />{new Date(task.dueAt).toLocaleDateString([], { month: "short", day: "numeric" })}</span> : null}<ArrowUpRight className="size-4 shrink-0 text-slate-300" /></Link></li>)}</ul> : <div className="workspace-empty"><ListTodo className="size-8 text-slate-300" /><p className="text-sm font-semibold">A fresh start</p><p className="max-w-xs text-sm text-muted">Open Tasks to plan your next piece of work.</p></div>}</section>
      <section className="workspace-panel min-w-0 overflow-hidden"><div className="workspace-toolbar"><div className="flex items-center gap-3"><UsersRound className="size-4 text-primary" /><h3 className="text-sm font-semibold">Your teams</h3></div><Link href="/dashboard/teams" className="inline-flex items-center gap-2 text-xs font-semibold text-primary">View all<ArrowRight className="size-3.5" /></Link></div>{errors.teams ? <div className="p-5"><Feedback>{errors.teams}</Feedback></div> : loading ? <p role="status" className="p-8 text-sm text-muted">Loading your teams…</p> : teams.length ? <ul className="divide-y divide-border">{teams.map(team => <li key={team.id}><Link href={"/dashboard/teams?team=" + team.id} className="flex items-center gap-3 p-5 transition hover:bg-surface-muted/60"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-sm font-semibold text-primary">{team.name.slice(0, 2).toUpperCase()}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{team.name}</p><p className="mt-1 text-xs text-muted">{team.membersCount} members · <span className="capitalize">{team.currentUserRole.toLowerCase()}</span></p></div><ArrowUpRight className="size-4 shrink-0 text-slate-300" /></Link></li>)}</ul> : <div className="workspace-empty"><UsersRound className="size-8 text-slate-300" /><p className="text-sm font-semibold">Find your team</p><p className="max-w-xs text-sm text-muted">Create a workspace or accept a team invitation to get started.</p></div>}</section>
    </div>
  </div>;
}
