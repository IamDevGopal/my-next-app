import { OwnerLabel } from "@/components/ui/owner-label";
import {
  Bell,
  Check,
  CheckCheck,
  Circle,
  Files,
  LayoutDashboard,
  ListTodo,
  MessageSquare,
  Paperclip,
  UsersRound,
} from "lucide-react";

const sampleTasks = [
  {
    title: "Outline the launch plan",
    context: "Project brief · Asha",
    status: "In progress",
    done: false,
  },
  {
    title: "Review the homepage copy",
    context: "Content review · Noah",
    status: "To do",
    done: false,
  },
  {
    title: "Share the release notes",
    context: "Team handoff · Lily",
    status: "Done",
    done: true,
  },
];

export function WorkspacePreview({
  variant = "tasks",
}: {
  variant?: "tasks" | "teams" | "messages";
}) {
  return (
    <figure className="min-w-0">
      <div
        aria-hidden="true"
        className="overflow-hidden rounded-ui border border-border bg-surface shadow-[0_28px_80px_-32px] shadow-primary/30"
      >
        <div className="flex items-center gap-1.5 border-b border-border bg-surface-muted/60 px-4 py-3">
          <span className="size-2 rounded-full bg-slate-300" />
          <span className="size-2 rounded-full bg-slate-300" />
          <span className="size-2 rounded-full bg-primary/40" />
          <span className="ml-auto text-[10px] font-medium tracking-wide text-muted">
            Cohespace / Northstar workspace
          </span>
        </div>
        <div className="flex min-h-[360px]">
          <div className="hidden w-36 shrink-0 border-r border-border bg-surface-muted/30 p-4 sm:block">
            <div className="mb-7 flex items-center gap-2 text-xs font-bold">
              <span className="flex size-6 items-center justify-center rounded-ui bg-primary text-white">
                <ListTodo className="size-3.5" />
              </span>
              Cohespace
            </div>
            {[
              { icon: LayoutDashboard, label: "Overview" },
              { icon: ListTodo, label: "Tasks" },
              { icon: Files, label: "Files" },
              { icon: UsersRound, label: "Teams" },
              { icon: MessageSquare, label: "Messages" },
            ].map((item) => (
              <div
                key={item.label}
                className={
                  "mb-1 flex items-center gap-2 rounded-ui px-2 py-2.5 text-[11px] " +
                  ((variant === "tasks" && item.label === "Tasks") ||
                  (variant === "teams" && item.label === "Teams") ||
                  (variant === "messages" && item.label === "Messages")
                    ? "bg-primary-soft font-semibold text-primary"
                    : "text-muted")
                }
              >
                <item.icon className="size-3.5" />
                {item.label}
              </div>
            ))}
          </div>
          <div className="min-w-0 flex-1 p-4 sm:p-5">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-primary">
                  Company workspace
                </p>
                <h3 className="mt-1 text-lg font-semibold tracking-tight">
                  Northstar / Launch team
                </h3>
              </div>
              <Bell className="mt-1 size-4 text-slate-400" />
            </div>
            {variant === "tasks" ? (
              <>
                <div className="mb-4 flex gap-4 border-b border-border pb-2 text-[11px]">
                  <span className="font-semibold text-primary">Team tasks</span>
                  <span className="text-muted">Personal</span>
                  <span className="text-muted">Shared</span>
                </div>
                <div className="space-y-2.5">
                  {sampleTasks.map((task) => (
                    <div
                      key={task.title}
                      className="flex items-center gap-3 rounded-ui border border-border p-3"
                    >
                      <span
                        className={
                          "flex size-6 shrink-0 items-center justify-center rounded-full " +
                          (task.done
                            ? "bg-primary-soft text-primary"
                            : "text-slate-300")
                        }
                      >
                        {task.done ? (
                          <Check className="size-4" />
                        ) : (
                          <Circle className="size-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">
                          {task.title}
                        </p>
                        <p className="mt-1 text-[10px] text-muted">
                          {task.context}
                        </p>
                      </div>
                      <span
                        className={
                          "hidden rounded-ui px-2 py-1 text-[9px] font-medium md:inline " +
                          (task.done
                            ? "bg-primary-soft text-primary"
                            : "bg-surface-muted text-muted")
                        }
                      >
                        {task.status}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-2 rounded-ui bg-primary-soft/70 px-3 py-2.5 text-[10px] text-primary">
                  <MessageSquare className="size-3.5 shrink-0" />
                  Decisions and files stay on the task.
                </div>
              </>
            ) : variant === "teams" ? (
              <>
                <div className="mb-4 rounded-ui bg-surface-muted p-3">
                  <p className="text-xs font-semibold">
                    One space. Clear responsibilities.
                  </p>
                  <p className="mt-1 text-[10px] leading-5 text-muted">
                    Tasks, chat, people and access have their own place.
                  </p>
                </div>
                {[
                  { name: "Asha", initials: "AS", role: "Owner" },
                  { name: "Noah", initials: "NO", role: "Editor" },
                  { name: "Lily", initials: "LI", role: "Viewer" },
                ].map((person) => (
                  <div
                    key={person.name}
                    className="flex items-center gap-3 border-b border-border py-3"
                  >
                    <span className="flex size-8 items-center justify-center rounded-full bg-primary-soft text-[10px] font-semibold text-primary">
                      {person.initials}
                    </span>
                    <span className="flex-1 text-xs font-medium">
                      {person.name}
                    </span>
                    <span className="rounded-ui border border-border px-2 py-1 text-[10px] text-muted">
                      {person.role === "Owner" ? (
                        <OwnerLabel>{person.role}</OwnerLabel>
                      ) : (
                        person.role
                      )}
                    </span>
                  </div>
                ))}
              </>
            ) : (
              <>
                <div className="mb-4 flex items-center gap-2 text-[10px] text-muted">
                  <span className="size-1.5 rounded-full bg-primary" />
                  Direct conversation · accepted request
                </div>
                <div className="max-w-[85%] rounded-ui bg-surface-muted p-3 text-[11px] leading-5">
                  Could you review the brief on the launch task?
                </div>
                <div className="ml-auto mt-3 max-w-[85%] rounded-ui bg-primary p-3 text-[11px] leading-5 text-white">
                  I have added my feedback in the task discussion.
                  <div className="mt-1 flex justify-end">
                    <CheckCheck className="size-3 text-on-primary/80" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 rounded-ui border border-border p-3 text-[11px]">
                  <Paperclip className="size-4 text-primary" />
                  <div>
                    <p className="font-medium">launch-brief.pdf</p>
                    <p className="mt-0.5 text-[10px] text-muted">
                      Attached to the conversation
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <figcaption className="mt-4 text-center text-[11px] leading-5 text-muted">
        Illustrative workspace · sample content, showing{" "}
        {variant === "tasks"
          ? "tasks and their shared context"
          : variant === "teams"
            ? "team membership and roles"
            : "a conversation connected to work"}
        .
      </figcaption>
    </figure>
  );
}
