"use client";

import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import {
  X,
  Video,
  Zap,
  CalendarDays,
  UsersRound,
  ArrowLeft,
  ShieldCheck,
  Clock3,
} from "lucide-react";
import { Select } from "@/components/ui/select";
import { localDateTimeInput } from "../helpers/meeting-schedule.helper";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/providers/session-provider";
import { listWorkspaces } from "@/features/workspaces/api/workspaces.api";
import type { WorkspaceData } from "@/features/workspaces/schemas/workspace.schema";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { apiRequest } from "@/lib/http/api-client";
import {
  createSession,
  communicationDirectory,
} from "../api/communication.api";
import { useCommunication } from "../providers/communication-provider";
import type {
  Admission,
  CreateSession,
  DirectoryMember,
  MeetingCreationOptions,
} from "../types/communication.type";
import { MemberPicker } from "./member-picker";

export function MeetingCreateDialog({
  options,
  onClose,
}: {
  options: MeetingCreationOptions;
  onClose: () => void;
}) {
  const initialWorkspaceId = options.context?.workspaceId ?? "";
  const initialTeamId = options.context?.teamId ?? "";
  const initialCompanyId = options.context?.companyId ?? "";
  const initialTitle = options.title ?? "";
  const [scheduling, setScheduling] = useState(options.mode === "scheduled");
  const [step, setStep] = useState<"choice" | "details">(
    options.mode ? "details" : "choice",
  );
  const [clock, setClock] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  const minStart = localDateTimeInput(
    new Date(Math.ceil(clock / 60000) * 60000),
  );
  const field = "mt-1 w-full rounded-ui border border-border bg-surface p-2";
  const { getRequestToken, currentUser } = useSession();
  const { config, refresh } = useCommunication();
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<WorkspaceData[]>([]);
  const [workspaceAfter, setWorkspaceAfter] = useState<string | null>(null);
  const [contextId, setContextId] = useState(
    initialCompanyId ? "company" : initialWorkspaceId,
  );
  const [kind, setKind] = useState<CreateSession["kind"]>("MEETING");
  const [teamId, setTeamId] = useState(initialTeamId);
  const [teams, setTeams] = useState<{ id: string; name: string }[]>([]);
  const [teamCursor, setTeamCursor] = useState<string | null>(null);
  const [title, setTitle] = useState(initialTitle);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [admission, setAdmission] = useState<Admission>("INVITE_ONLY");
  const [selected, setSelected] = useState<DirectoryMember[]>([]);
  const [selectionNotice, setSelectionNotice] = useState<string | null>(null);
  const [companyAudience, setCompanyAudience] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<CreateSession | null>(null);
  const context =
    contextId === "company" && config?.company
      ? { companyId: config.company.id }
      : { workspaceId: contextId, ...(teamId ? { teamId } : {}) };
  useEffect(() => {
    if (!teamId || !contextId || contextId === "company" || !config?.enabled)
      return;
    const controller = new AbortController();
    void communicationDirectory(
      getRequestToken(),
      { workspaceId: contextId, teamId },
      "",
      undefined,
      controller.signal,
    )
      .then((r) => {
        if (controller.signal.aborted) return;
        const members = r.users.filter((u) => u.id !== currentUser.id);
        if (members.length <= config.inviteBatch && r.users.length < 50) {
          setSelected(members);
          setSelectionNotice(
            "Team members were preselected. Adjust the invitees below.",
          );
        } else {
          setSelected([]);
          setSelectionNotice(
            `This team exceeds the ${config.inviteBatch}-recipient invitation batch. Select the first invitees and add more from the meeting controls.`,
          );
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(getErrorMessage(e));
      });
    return () => controller.abort();
  }, [
    teamId,
    contextId,
    config?.enabled,
    config?.inviteBatch,
    getRequestToken,
    currentUser.id,
  ]);
  const loadTeams = useCallback(
    async (after?: string, signal?: AbortSignal) => {
      if (!contextId || contextId === "company") {
        setTeams([]);
        return;
      }
      const r = await apiRequest<{
        teams: { id: string; name: string }[];
        pageInfo: { nextCursor: string | null };
      }>(
        `/workspaces/${encodeURIComponent(contextId)}/teams?${new URLSearchParams({ status: "ACTIVE", limit: "50", ...(after ? { cursor: after } : {}) })}`,
        { accessToken: getRequestToken(), signal },
      );
      if (!signal?.aborted) {
        setTeams((old) => (after ? [...old, ...r.data.teams] : r.data.teams));
        setTeamCursor(r.data.pageInfo.nextCursor);
      }
    },
    [contextId, getRequestToken],
  );
  useEffect(() => {
    const controller = new AbortController();
    void loadTeams(undefined, controller.signal).catch((e: unknown) => {
      if (!controller.signal.aborted) setError(getErrorMessage(e));
    });
    return () => controller.abort();
  }, [loadTeams]);
  useEffect(() => {
    const controller = new AbortController();
    void listWorkspaces(getRequestToken(), controller.signal)
      .then((r) => {
        if (!controller.signal.aborted) {
          setWorkspaces(r.workspaces);
          setWorkspaceAfter(r.nextCursor);
          setContextId(
            (old) =>
              old || r.workspaces[0]?.id || (config?.company ? "company" : ""),
          );
        }
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setError(getErrorMessage(e));
      });
    return () => controller.abort();
  }, [getRequestToken, config?.company]);
  async function create(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!title.trim()) {
      setError("Enter a meeting title.");
      return;
    }
    if (kind === "GROUP" && !selected.length) {
      setError("Choose at least one other participant.");
      return;
    }
    if (kind === "MEETING" && scheduling && !startsAt) {
      setError("Choose a start time for the meeting.");
      return;
    }
    if (
      kind === "MEETING" &&
      startsAt &&
      (Date.parse(startsAt) < Date.now() ||
        !Number.isFinite(Date.parse(startsAt)))
    ) {
      setError("Choose a future meeting start time.");
      return;
    }
    if (
      kind === "MEETING" &&
      endsAt &&
      Date.parse(endsAt) <= (scheduling ? Date.parse(startsAt) : Date.now())
    ) {
      setError("The planned end must follow the start.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const input: CreateSession = {
        requestKey: "",
        context,
        kind,
        title: title.trim(),
        recipients:
          kind === "MEETING" && companyAudience
            ? []
            : selected.map((u) => u.id),
        admission: kind === "MEETING" ? admission : "INVITE_ONLY",
        ...(kind === "MEETING" && scheduling && startsAt
          ? {
              startsAt: new Date(startsAt).toISOString(),
            }
          : {}),
        ...(kind === "MEETING" && endsAt
          ? { endsAt: new Date(endsAt).toISOString() }
          : {}),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        audience:
          kind === "MEETING" && companyAudience && contextId === "company"
            ? "COMPANY"
            : "SELECTED",
      };
      if (
        !pending.current ||
        JSON.stringify({ ...pending.current, requestKey: "" }) !==
          JSON.stringify(input)
      )
        pending.current = { ...input, requestKey: crypto.randomUUID() };
      const result = await createSession(getRequestToken(), pending.current);
      pending.current = null;
      refresh();
      onClose();
      router.push(`/dashboard/meetings/${result.id}`);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  if (!config?.enabled)
    return (
      <Dialog label="Create meeting" onClose={onClose}>
        <section className="workspace-panel p-6">
          <p>Meetings are unavailable.</p>
          <Button onClick={onClose}>Close</Button>
        </section>
      </Dialog>
    );
  const admissionLabel =
    admission === "INVITE_ONLY"
      ? "Invited members only"
      : admission === "REQUEST_TO_JOIN"
        ? "Request to join"
        : "Open within audience";
  const scopeLabel =
    contextId === "company"
      ? config.company?.name
      : workspaces.find((w) => w.id === contextId)?.name;
  const format =
    kind === "GROUP"
      ? "Group call"
      : scheduling
        ? "Scheduled meeting"
        : "Instant meeting";
  return (
    <Dialog
      label={step === "choice" ? "New meeting" : format}
      onClose={onClose}
      dismissible={!busy}
    >
      <section className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-ui border border-border bg-surface shadow-2xl">
        <header className="flex shrink-0 items-start gap-4 border-b border-border bg-primary-soft/40 p-5 sm:p-6">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-ui bg-primary text-white">
            <Video className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Meetings
            </p>
            <h2 className="mt-1 text-xl font-semibold">
              {step === "choice" ? "Bring people together" : format}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {step === "choice"
                ? "Choose how you want to connect."
                : "Confirm the audience, invite your people and you are ready."}
            </p>
          </div>
          <IconButton
            label="Close meeting form"
            onClick={onClose}
            disabled={busy}
          >
            <X className="size-4" />
          </IconButton>
        </header>
        {step === "choice" ? (
          <>
            <div className="overflow-y-auto p-5 sm:p-6">
              {options.context && (
                <p className="mb-5 rounded-ui border border-border bg-surface-muted p-3 text-sm">
                  For <strong>{scopeLabel || "your selected workspace"}</strong>
                  {teamId ? " · Team audience" : ""}
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-3">
                {(
                  [
                    {
                      id: "instant",
                      title: "Instant meeting",
                      description:
                        "Open a hosted meeting now. Invite people and manage admission.",
                      icon: Zap,
                    },
                    {
                      id: "scheduled",
                      title: "Schedule meeting",
                      description:
                        "Set a future time and prepare invitations in advance.",
                      icon: CalendarDays,
                    },
                    {
                      id: "group",
                      title: "Group call",
                      description:
                        "Start a quick call with selected people. Everyone can present.",
                      icon: UsersRound,
                    },
                  ] as const
                ).map((choice) => (
                  <button
                    type="button"
                    key={choice.id}
                    className="group flex min-h-52 flex-col items-start rounded-ui border border-border bg-surface p-5 text-left transition hover:border-primary hover:bg-primary-soft/40 focus-visible:outline-primary"
                    onClick={() => {
                      setScheduling(choice.id === "scheduled");
                      setKind(choice.id === "group" ? "GROUP" : "MEETING");
                      setStartsAt("");
                      setEndsAt("");
                      setError(null);
                      setStep("details");
                    }}
                  >
                    <choice.icon className="mb-5 size-7 text-primary" />
                    <span className="font-semibold">{choice.title}</span>
                    <span className="mt-2 text-sm leading-6 text-muted">
                      {choice.description}
                    </span>
                    <span className="mt-auto pt-4 text-sm font-semibold text-primary">
                      Continue →
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <footer className="flex shrink-0 justify-end border-t border-border p-4 sm:px-6">
              <Button onClick={onClose}>Cancel</Button>
            </footer>
          </>
        ) : (
          <form
            onSubmit={(e) => void create(e)}
            className="flex min-h-0 flex-1 flex-col"
            aria-busy={busy}
          >
            <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
              {error && (
                <p
                  role="alert"
                  className="mb-4 rounded-ui bg-danger-surface p-3 text-sm text-danger"
                >
                  {error}
                </p>
              )}
              <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_15rem]">
                <fieldset disabled={busy} className="min-w-0 space-y-5">
                  <label className="block text-sm font-medium">
                    Title
                    <input
                      required
                      maxLength={180}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className={field}
                      placeholder="What are we meeting about?"
                    />
                  </label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Select
                      label="Audience"
                      required
                      value={contextId}
                      options={[
                        { value: "", label: "Choose a workspace" },
                        ...workspaces.map((w) => ({
                          value: w.id,
                          label: w.name,
                        })),
                        ...(config.company
                          ? [
                              {
                                value: "company",
                                label: "Company · " + config.company.name,
                              },
                            ]
                          : []),
                      ]}
                      onChange={(value) => {
                        setContextId(value);
                        setTeamId("");
                        setSelected([]);
                        setCompanyAudience(false);
                      }}
                    />
                    {contextId && contextId !== "company" && (
                      <Select
                        label="Team (optional)"
                        value={teamId}
                        options={[
                          { value: "", label: "Entire workspace audience" },
                          ...teams.map((t) => ({ value: t.id, label: t.name })),
                        ]}
                        onChange={(value) => {
                          setTeamId(value);
                          setSelected([]);
                        }}
                      />
                    )}
                  </div>
                  {((contextId !== "company" && teamCursor) ||
                    workspaceAfter) && (
                    <div className="flex flex-wrap gap-2">
                      {contextId !== "company" && teamCursor && (
                        <Button
                          onClick={() =>
                            void loadTeams(teamCursor).catch((e: unknown) =>
                              setError(getErrorMessage(e)),
                            )
                          }
                        >
                          More teams
                        </Button>
                      )}
                      {workspaceAfter && (
                        <Button
                          onClick={() =>
                            void listWorkspaces(
                              getRequestToken(),
                              new AbortController().signal,
                              workspaceAfter,
                            )
                              .then((r) => {
                                setWorkspaces((old) => [
                                  ...old,
                                  ...r.workspaces,
                                ]);
                                setWorkspaceAfter(r.nextCursor);
                              })
                              .catch((e: unknown) =>
                                setError(getErrorMessage(e)),
                              )
                          }
                        >
                          More workspaces
                        </Button>
                      )}
                    </div>
                  )}
                  {kind === "MEETING" && (
                    <>
                      <Select
                        label="Admission"
                        value={admission}
                        onChange={(v) => setAdmission(v as Admission)}
                        options={[
                          {
                            value: "INVITE_ONLY",
                            label: "Invited members only",
                          },
                          {
                            value: "REQUEST_TO_JOIN",
                            label: "Eligible members request to join",
                          },
                          {
                            value: "OPEN_WITHIN_SCOPE",
                            label: "Any eligible audience member",
                          },
                        ]}
                      />
                      <div className="grid gap-4 sm:grid-cols-2">
                        {scheduling && (
                          <label className="block text-sm font-medium">
                            Meeting start
                            <input
                              type="datetime-local"
                              min={minStart}
                              required
                              value={startsAt}
                              onChange={(e) => {
                                setStartsAt(e.target.value);
                                setEndsAt("");
                              }}
                              className={field}
                            />
                          </label>
                        )}
                        <label className="block text-sm font-medium">
                          Planned end (optional)
                          <input
                            type="datetime-local"
                            value={endsAt}
                            onChange={(e) => setEndsAt(e.target.value)}
                            className={field}
                            min={
                              scheduling && startsAt
                                ? localDateTimeInput(
                                    new Date(
                                      Math.max(
                                        Date.parse(startsAt) + 60000,
                                        Math.ceil(clock / 60000) * 60000,
                                      ),
                                    ),
                                  )
                                : minStart
                            }
                            disabled={scheduling && !startsAt}
                          />
                        </label>
                      </div>
                      {contextId === "company" &&
                        config.company?.canBulkInvite && (
                          <label className="flex items-start gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={companyAudience}
                              onChange={(e) =>
                                setCompanyAudience(e.target.checked)
                              }
                            />
                            Invite the company (up to {config.inviteBatch} other
                            people)
                          </label>
                        )}
                    </>
                  )}
                  {selectionNotice && teamId && (
                    <p className="text-xs leading-5 text-muted">
                      {selectionNotice}
                    </p>
                  )}
                  {contextId && !companyAudience && (
                    <MemberPicker
                      key={contextId + kind + teamId}
                      context={context}
                      selected={selected}
                      onChange={setSelected}
                      limit={config.inviteBatch}
                    />
                  )}
                </fieldset>
                <aside
                  className="space-y-5 rounded-ui border border-border bg-surface-muted/60 p-4 lg:sticky lg:top-0"
                  aria-label="Meeting summary"
                >
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      At a glance
                    </p>
                    <h3 className="mt-2 font-semibold">
                      {title.trim() || "Your next conversation"}
                    </h3>
                  </div>
                  <dl className="space-y-4 text-sm">
                    <div>
                      <dt className="text-xs text-muted">Format</dt>
                      <dd className="mt-1 font-medium">{format}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Audience</dt>
                      <dd className="mt-1 break-words">
                        {scopeLabel || "Choose an audience"}
                        {teamId ? " · Team" : ""}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Invitees</dt>
                      <dd className="mt-1">
                        {companyAudience
                          ? "Company audience"
                          : selected.length + " selected"}{" "}
                        · You are the organizer
                      </dd>
                    </div>
                  </dl>
                  <p className="flex gap-2 text-xs leading-5 text-muted">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                    {kind === "GROUP" ? "Invited members only" : admissionLabel}
                  </p>
                  <p className="flex gap-2 text-xs leading-5 text-muted">
                    <Clock3 className="mt-0.5 size-4 shrink-0" />
                    {Intl.DateTimeFormat().resolvedOptions().timeZone}. A
                    planned end does not disconnect the meeting.
                  </p>
                  <p className="text-xs leading-5 text-muted">
                    Up to {config.capacity} people connected. Microphone and
                    camera remain off until you choose to enable them.
                  </p>
                </aside>
              </div>
            </div>
            <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-5 py-4 sm:px-6">
              <Button
                disabled={busy}
                onClick={() => {
                  setStep("choice");
                  setError(null);
                }}
              >
                <ArrowLeft className="size-4" />
                Change format
              </Button>
              <div className="flex gap-2">
                <Button disabled={busy} onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={busy || !contextId}
                >
                  {busy
                    ? "Creating…"
                    : kind === "GROUP"
                      ? "Continue to call setup"
                      : scheduling
                        ? "Schedule meeting"
                        : "Create meeting"}
                </Button>
              </div>
            </footer>
          </form>
        )}
      </section>
    </Dialog>
  );
}
