"use client";

import Link from "next/link";
import { ScopeMeetings } from "@/features/communication/components/scope-meetings";
import { useCommunication } from "@/features/communication/providers/communication-provider";
import {
  CalendarDays,
  Files,
  ListTodo,
  MessageSquare,
  RefreshCcw,
  UsersRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { WorkspaceArtwork } from "@/components/ui/workspace-artwork";
import { Feedback } from "@/components/ui/feedback";
import { useSession } from "@/features/auth/providers/session-provider";
import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";
import { listTasks } from "@/features/tasks/api/tasks.api";
import type { TaskData } from "@/features/tasks/types/task.type";
import { TaskStatusBadge } from "@/features/tasks/components/task-metadata";
import { listTeams } from "@/features/teams/api/teams.api";
import type { TeamSummaryData } from "@/features/teams/types/team.type";
import { getErrorMessage } from "@/lib/http/get-error-message";

/*
 * Overview composes bounded snapshots within the admitted workspace using
 * each feature's existing API owner. Loaded rows are not workspace totals.
 */
export function OverviewWorkspace() {
  const { config: meetingConfig } = useCommunication();
  const { getRequestToken, currentUser, sessionVersion } = useSession();
  const workspace = useWorkspace();
  const base = `/dashboard/workspaces/${workspace.id}`;
  const readOnly = workspace.role === "WORKSPACE_VIEWER";
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<TaskData[]>([]);
  const [teams, setTeams] = useState<TeamSummaryData[]>([]);
  const [errors, setErrors] = useState<{ tasks?: string; teams?: string }>({});
  useEffect(() => {
    const controller = new AbortController();
    const current = () => !controller.signal.aborted;
    const accessToken = getRequestToken();
    setLoading(true);
    setErrors({});
    setTasks([]);
    setTeams([]);
    void Promise.allSettled([
      listTasks(
        accessToken,
        { scope: "PERSONAL", limit: 5 },
        controller.signal,
      ),
      listTeams(accessToken, { limit: 4 }, controller.signal),
    ]).then(([taskResult, teamResult]) => {
      if (!current()) return;
      if (taskResult.status === "fulfilled")
        setTasks(taskResult.value.data.tasks);
      if (teamResult.status === "fulfilled")
        setTeams(teamResult.value.data.teams);
      setErrors({
        tasks:
          taskResult.status === "rejected"
            ? getErrorMessage(taskResult.reason)
            : undefined,
        teams:
          teamResult.status === "rejected"
            ? getErrorMessage(teamResult.reason)
            : undefined,
      });
      setLoading(false);
    });
    return () => controller.abort();
  }, [getRequestToken, sessionVersion, workspace.id, attempt]);

  return (
    <div className="space-y-7">
      <section className="workspace-banner p-6 sm:p-8">
        <WorkspaceArtwork className="absolute inset-y-0 right-0 h-full w-[min(75%,44rem)] text-primary opacity-15 [mask-image:linear-gradient(to_right,transparent,black_45%)] sm:opacity-25" />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="workspace-eyebrow">Your space to make progress</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              Welcome back, {currentUser.name.split(" ")[0]}
              <span className="text-primary">.</span>
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-6 text-muted">
              A clear view of your work, and a direct path to the people and
              projects that matter.
            </p>
            <Link
              href={base + (readOnly ? "/tasks?view=team" : "/tasks")}
              className="mt-6 inline-flex min-h-10 items-center gap-3 rounded-ui bg-primary px-4 text-sm font-semibold text-white shadow-sm hover:bg-primary-hover"
            >
              {readOnly ? "Review team tasks" : "Go to my tasks"}
            </Link>
          </div>
          <IconButton
            label="Refresh workspace overview"
            className="bg-surface/80"
            disabled={loading}
            onClick={() => setAttempt((value) => value + 1)}
          >
            <RefreshCcw
              className={"size-4 " + (loading ? "animate-spin" : "")}
            />
          </IconButton>
        </div>
      </section>
      <div
        className={
          "grid gap-4 sm:grid-cols-2 " +
          (meetingConfig?.enabled ? "xl:grid-cols-4" : "lg:grid-cols-3")
        }
      >
        {[
          {
            title: "Teams",
            description: "Find your people and shared work.",
            href: base + "/teams",
            icon: UsersRound,
          },
          {
            title: "Conversations",
            description: "Keep every discussion in context.",
            href: base + "/chat",
            icon: MessageSquare,
          },
          {
            title: "Your files",
            description: "Find the attachments you need.",
            href: base + "/files",
            icon: Files,
          },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="workspace-panel group flex items-start gap-4 p-5 transition hover:border-primary/20 hover:shadow-md"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-ui bg-surface-muted text-primary">
              <item.icon className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{item.title}</h3>
              </div>
              <p className="mt-1.5 text-xs leading-5 text-muted">
                {item.description}
              </p>
            </div>
          </Link>
        ))}
        {meetingConfig?.enabled && (
          <ScopeMeetings
            key={workspace.id}
            context={{ workspaceId: workspace.id }}
            name={workspace.name}
            presentation="card"
          />
        )}
      </div>
      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,1fr)]">
        <section className="workspace-panel min-w-0 overflow-hidden">
          <div className="workspace-toolbar">
            <div className="flex items-center gap-3">
              <ListTodo aria-hidden="true" className="size-5 text-primary" />
              <h3 className="text-sm font-semibold">Your individual tasks</h3>
            </div>
            <Link
              href={base + "/tasks"}
              className="inline-flex items-center gap-2 text-xs font-semibold text-primary"
            >
              View all
            </Link>
          </div>
          {errors.tasks ? (
            <div className="p-5">
              <Feedback>{errors.tasks}</Feedback>
            </div>
          ) : loading ? (
            <p role="status" className="p-8 text-sm text-muted">
              Loading your tasks…
            </p>
          ) : tasks.length ? (
            <ul className="divide-y divide-border">
              {tasks.map((task) => (
                <li key={task.id}>
                  <Link
                    href={base + "/tasks/" + task.id}
                    className="flex items-center gap-4 px-5 py-4 transition hover:bg-surface-muted/60"
                  >
                    <ListTodo
                      aria-hidden="true"
                      className="size-5 shrink-0 text-primary"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {task.title}
                      </p>
                      <div className="mt-1.5">
                        <TaskStatusBadge status={task.status} />
                      </div>
                    </div>
                    {task.dueAt ? (
                      <span className="hidden items-center gap-1.5 text-xs text-muted sm:flex">
                        <CalendarDays
                          aria-hidden="true"
                          className="size-4 text-primary"
                        />
                        {new Date(task.dueAt).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="workspace-empty">
              <ListTodo aria-hidden="true" className="size-9 text-primary" />
              <p className="text-sm font-semibold">A fresh start</p>
              <p className="max-w-xs text-sm text-muted">
                Open Tasks to plan your next piece of work.
              </p>
            </div>
          )}
        </section>
        <section className="workspace-panel min-w-0 overflow-hidden">
          <div className="workspace-toolbar">
            <div className="flex items-center gap-3">
              <UsersRound aria-hidden="true" className="size-5 text-primary" />
              <h3 className="text-sm font-semibold">Your teams</h3>
            </div>
            <Link
              href={base + "/teams"}
              className="inline-flex items-center gap-2 text-xs font-semibold text-primary"
            >
              View all
            </Link>
          </div>
          {errors.teams ? (
            <div className="p-5">
              <Feedback>{errors.teams}</Feedback>
            </div>
          ) : loading ? (
            <p role="status" className="p-8 text-sm text-muted">
              Loading your teams…
            </p>
          ) : teams.length ? (
            <ul className="divide-y divide-border">
              {teams.map((team) => (
                <li key={team.id}>
                  <Link
                    href={base + "/teams?team=" + team.id}
                    className="flex items-center gap-3 p-5 transition hover:bg-surface-muted/60"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-ui bg-primary-soft text-sm font-semibold text-primary">
                      {team.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {team.name}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {team.membersCount} members ·{" "}
                        <span className="capitalize">
                          {team.currentUserRole.toLowerCase()}
                        </span>
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="workspace-empty">
              <UsersRound aria-hidden="true" className="size-9 text-primary" />
              <p className="text-sm font-semibold">Find your team</p>
              <p className="max-w-xs text-sm text-muted">
                {readOnly
                  ? "Teams appear here when you are added to them."
                  : "Open Teams to create a team or review invitations in this workspace."}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
