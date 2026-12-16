"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ListTodo, MessageSquare, UsersRound } from "lucide-react";
import { WorkspacePreview } from "./workspace-preview";

const tabs = [
  {
    id: "tasks",
    label: "Organize the work",
    title: "Make the next step visible.",
    description:
      "A task is more useful when the owner, deadline and supporting context travel with it.",
    points: [
      "Personal, team and shared work have distinct spaces.",
      "Assignments and priorities make responsibility clearer.",
      "Comments and attachments keep the detail nearby.",
    ],
    icon: ListTodo,
  },
  {
    id: "teams",
    label: "Bring people together",
    title: "A shared space with clear roles.",
    description:
      "Create teams within your selected personal or company workspace, with access shaped by workspace membership and team roles.",
    points: [
      "Enter a workspace, then create or join a team there.",
      "Find tasks, chat and members in their own sections.",
      "Owner, Editor and Viewer roles keep responsibility explicit.",
    ],
    icon: UsersRound,
  },
  {
    id: "messages",
    label: "Keep the context",
    title: "Talk about the work. Find it again.",
    description:
      "Use direct and team conversations for collaboration, while keeping task decisions with the task.",
    points: [
      "Direct conversations start with accepted workspace requests.",
      "Team chat follows team access.",
      "Share relevant attachments in the conversation.",
    ],
    icon: MessageSquare,
  },
] as const;

export function ProductTour() {
  const id = useId();
  const [active, setActive] = useState<(typeof tabs)[number]["id"]>("tasks");
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft")
      next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    setActive(tabs[next].id);
    buttons.current[next]?.focus();
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="Explore the Cohespace workflow"
        className="flex gap-2 overflow-x-auto rounded-ui border border-border bg-surface p-2"
      >
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(node) => {
              buttons.current[index] = node;
            }}
            type="button"
            role="tab"
            id={id + "-tab-" + tab.id}
            aria-controls={id + "-panel-" + tab.id}
            aria-selected={active === tab.id}
            tabIndex={active === tab.id ? 0 : -1}
            onKeyDown={(event) => move(event, index)}
            onClick={() => setActive(tab.id)}
            className={
              "inline-flex min-h-12 flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-ui px-4 text-sm font-semibold transition " +
              (active === tab.id
                ? "bg-primary text-white shadow-sm"
                : "text-muted hover:bg-surface-muted")
            }
          >
            <tab.icon aria-hidden="true" className="size-4" />
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={id + "-panel-" + tab.id}
          aria-labelledby={id + "-tab-" + tab.id}
          hidden={active !== tab.id}
          tabIndex={0}
          className="mt-10 rounded-ui outline-offset-8"
        >
          <div className="grid items-center gap-10 lg:grid-cols-[.85fr_1.15fr] lg:gap-16">
            <div>
              <h3 className="text-3xl font-semibold leading-tight tracking-tight">
                {tab.title}
              </h3>
              <p className="mt-4 text-base leading-7 text-muted">
                {tab.description}
              </p>
              <ul className="mt-6 space-y-4">
                {tab.points.map((point) => (
                  <li
                    key={point}
                    className="flex gap-3 text-sm leading-6 text-muted"
                  >
                    <Check
                      aria-hidden="true"
                      className="mt-1 size-4 shrink-0 text-primary"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            <WorkspacePreview variant={tab.id} />
          </div>
        </div>
      ))}
    </div>
  );
}
