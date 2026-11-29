"use client";

import Link from "next/link";
import { ListChecks, MessageSquare, Paperclip } from "lucide-react";
import { WorkspaceTabs } from "@/components/ui/workspace-tabs";
import { useWorkspaceLocation } from "@/lib/navigation/use-workspace-location";
import { useCallback, useEffect, useRef, useState } from "react";
import { getAuthSessionVersion } from "@/features/auth/utils/auth-storage";
import { useSession } from "@/features/auth/providers/session-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  archiveTask,
  getTask,
  updateTask,
  updateTaskStatus,
} from "../api/tasks.api";
import type { TaskData, TaskPriority, TaskStatus } from "../types/task.type";
import { AttachmentsPanel } from "./attachments-panel";
import { CommentsPanel } from "./comments-panel";
import { TaskResourcesPanel } from "./task-resources-panel";
import { TaskAssignmentsDialog } from "./task-assignments-dialog";
import { TaskEditorDialog } from "./task-editor-dialog";
import { statusOptions } from "../constants/task-options.constants";

export function TaskDetailScreen({ taskId }: { taskId: string }) {
  const { accessToken, currentUser, sessionVersion, getRequestToken } =
    useSession();
  const location = useWorkspaceLocation();
  const { update: updateLocation } = location;
  const requestedSection = location.params?.get("section");
  const section =
    requestedSection === "discussion" || requestedSection === "files"
      ? requestedSection
      : "tools";
  useEffect(() => {
    const openComment = () => {
      if (
        window.location.hash.startsWith("#comment-") &&
        section !== "discussion"
      )
        updateLocation({ section: "discussion" }, true, true);
    };
    openComment();
    window.addEventListener("hashchange", openComment);
    return () => window.removeEventListener("hashchange", openComment);
  }, [updateLocation, section]);
  const [task, setTask] = useState<TaskData | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [assignmentsOpen, setAssignmentsOpen] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const requestSequence = useRef(0);

  useEffect(() => {
    const request = ++requestSequence.current;
    let current = true;
    const token = getRequestToken();
    const version = sessionVersion;
    setLoading(true);
    setMessage(null);
    setTask(null);
    setEditOpen(false);
    setAssignmentsOpen(false);
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        taskId,
      )
    ) {
      setMessage("Task link is invalid.");
      setLoading(false);
      return;
    }
    void getTask(token, taskId)
      .then((taskResponse) => {
        if (
          !current ||
          request !== requestSequence.current ||
          version !== getAuthSessionVersion()
        )
          return;
        setTask(taskResponse.data.task);
      })
      .catch((error) => {
        if (
          current &&
          request === requestSequence.current &&
          version === getAuthSessionVersion()
        )
          setMessage(getErrorMessage(error));
      })
      .finally(() => {
        if (
          current &&
          request === requestSequence.current &&
          version === getAuthSessionVersion()
        )
          setLoading(false);
      });
    return () => {
      current = false;
      requestSequence.current += 1;
    };
  }, [taskId, attempt, sessionVersion, getRequestToken]);

  const reloadTask = useCallback(async () => {
    const request = ++requestSequence.current;
    const version = getAuthSessionVersion();
    try {
      const response = await getTask(getRequestToken(), taskId);
      if (
        request !== requestSequence.current ||
        version !== getAuthSessionVersion()
      )
        return;
      setTask(response.data.task);
    } catch (error) {
      if (
        request !== requestSequence.current ||
        version !== getAuthSessionVersion()
      )
        return;
      setTask(null);
      setMessage(getErrorMessage(error));
    }
  }, [getRequestToken, taskId]);

  async function change(action: () => Promise<unknown>) {
    if (busy) return;
    const version = getAuthSessionVersion();
    setBusy(true);
    setMessage(null);
    try {
      await action();
      if (version === getAuthSessionVersion()) await reloadTask();
    } catch (error) {
      if (version === getAuthSessionVersion()) {
        setMessage(getErrorMessage(error));
        await reloadTask();
      }
    } finally {
      if (version === getAuthSessionVersion()) setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          className="text-sm font-semibold text-emerald-800 underline"
          href="/dashboard/tasks"
        >
          Back to tasks
        </Link>
        <button
          type="button"
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          disabled={loading || busy}
          onClick={() => setAttempt((value) => value + 1)}
        >
          Refresh task
        </button>
      </div>
      {message ? (
        <p
          role="alert"
          className="rounded-md bg-rose-50 p-4 text-sm text-rose-800"
        >
          {message}
        </p>
      ) : null}
      {loading ? <p role="status">Loading task...</p> : null}
      {task ? (
        <>
          <section className="space-y-4 rounded-xl border border-border bg-surface p-5">
            <h2 className="break-words text-2xl font-semibold text-foreground">
              {task.title}
            </h2>
            <p className="text-sm text-muted">
              {task.team?.name ?? "Personal task"} ·{" "}
              {task.archivedAt
                ? "Archived"
                : task.permissions.canUpdate
                  ? "Can edit"
                  : "Read only"}
            </p>
            {task.description ? (
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                {task.description}
              </p>
            ) : null}
            <p className="text-sm text-muted">
              Due:{" "}
              {task.dueAt
                ? new Date(task.dueAt).toLocaleString()
                : "No due date"}
            </p>
            <p className="text-sm text-muted">
              Reminder:{" "}
              {task.reminderAt
                ? new Date(task.reminderAt).toLocaleString()
                : "Off"}
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <label className="text-sm">
                Status
                <select
                  className="ml-2 rounded-md border border-slate-300 px-3 py-2"
                  value={task.status}
                  disabled={!task.permissions.canUpdate || busy}
                  onChange={(event) =>
                    void change(() =>
                      updateTaskStatus(accessToken, task.id, {
                        status: event.target.value as TaskStatus,
                      }),
                    )
                  }
                >
                  {statusOptions.map((value) => (
                    <option key={value} value={value}>
                      {value.toLowerCase().replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                Priority
                <select
                  className="ml-2 rounded-md border border-slate-300 px-3 py-2"
                  value={task.priority}
                  disabled={!task.permissions.canUpdate || busy}
                  onChange={(event) =>
                    void change(() =>
                      updateTask(accessToken, task.id, {
                        priority: event.target.value as TaskPriority,
                      }),
                    )
                  }
                >
                  {(["LOW", "MEDIUM", "HIGH", "URGENT"] as const).map(
                    (value) => (
                      <option key={value} value={value}>
                        {value.toLowerCase()}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <button
                type="button"
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
                disabled={busy}
                onClick={() => setAssignmentsOpen(true)}
              >
                Assignments
              </button>
              {task.permissions.canUpdate ? (
                <button
                  type="button"
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm"
                  disabled={busy}
                  onClick={() => setEditOpen(true)}
                >
                  Edit task
                </button>
              ) : null}
              {task.permissions.canArchive ? (
                <button
                  type="button"
                  className="rounded-md border border-rose-300 px-3 py-2 text-sm text-rose-700"
                  disabled={busy}
                  onClick={() =>
                    confirmArchive
                      ? void change(() => archiveTask(accessToken, task.id))
                      : setConfirmArchive(true)
                  }
                >
                  {confirmArchive ? "Confirm archive" : "Archive task"}
                </button>
              ) : null}
              {confirmArchive && task.permissions.canArchive ? (
                <button
                  type="button"
                  className="text-sm underline"
                  disabled={busy}
                  onClick={() => setConfirmArchive(false)}
                >
                  Cancel archive
                </button>
              ) : null}
            </div>
          </section>
          <section className="workspace-panel overflow-hidden">
            <WorkspaceTabs
              label="Task collaboration sections"
              active={section}
              items={[
                {
                  value: "tools",
                  label: "Task tools",
                  icon: ListChecks,
                  href: location.href({ section: null }),
                },
                {
                  value: "discussion",
                  label: "Discussion",
                  icon: MessageSquare,
                  count: task.commentsCount,
                  href: location.href({ section: "discussion" }),
                },
                {
                  value: "files",
                  label: "Attachments",
                  icon: Paperclip,
                  count: task.attachmentsCount,
                  href: location.href({ section: "files" }),
                },
              ]}
            />
            <div className="p-4 sm:p-6">
              {section === "tools" ? (
                <TaskResourcesPanel
                  key={currentUser.id + ":" + task.id}
                  accessToken={accessToken}
                  currentUserId={currentUser.id}
                  task={task}
                  onUpdated={reloadTask}
                />
              ) : null}
              {section === "discussion" ? (
                <CommentsPanel
                  key={"comments:" + currentUser.id + ":" + task.id}
                  accessToken={accessToken}
                  currentUserId={currentUser.id}
                  taskId={task.id}
                  permissions={task.permissions}
                  teamRole={task.currentUserTeamRole}
                  onUpdated={() => void reloadTask()}
                />
              ) : null}
              {section === "files" ? (
                <AttachmentsPanel
                  key={"files:" + currentUser.id + ":" + task.id}
                  accessToken={accessToken}
                  taskId={task.id}
                  permissions={task.permissions}
                  onUpdated={() => void reloadTask()}
                />
              ) : null}
            </div>
          </section>
          <TaskEditorDialog
            accessToken={accessToken}
            isOpen={editOpen}
            task={task}
            scope={task.scope === "TEAM" ? "TEAM" : "PERSONAL"}
            team={
              task.team
                ? {
                    id: task.team.id,
                    name: task.team.name,
                    role: task.currentUserTeamRole,
                  }
                : null
            }
            onClose={() => setEditOpen(false)}
            onSubmitted={async () => {
              setEditOpen(false);
              await reloadTask();
            }}
          />
          <TaskAssignmentsDialog
            accessToken={accessToken}
            isOpen={assignmentsOpen}
            task={task}
            onClose={() => setAssignmentsOpen(false)}
            onUpdated={reloadTask}
          />
        </>
      ) : null}
    </div>
  );
}
