"use client";
import { Select } from "@/components/ui/select";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/providers/session-provider";
import { communicationRequest } from "../api/communication.api";
import type {
  Admission,
  DirectoryMember,
  SessionAction,
  SessionRole,
  SessionSnapshot,
} from "../types/communication.type";
import { MemberPicker } from "./member-picker";
import { useCommunication } from "../providers/communication-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { localDateTimeInput } from "../helpers/meeting-schedule.helper";

export function SessionHostPanel({
  snapshot,
  act,
  busy,
  after: rosterAfter,
  onPage,
}: {
  snapshot: SessionSnapshot;
  act: (action: SessionAction) => Promise<void>;
  busy: boolean;
  after?: string;
  onPage: (cursor?: string) => void;
}) {
  const { currentUser, getRequestToken } = useSession();
  const { config } = useCommunication();
  const [selected, setSelected] = useState<DirectoryMember[]>([]);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [events, setEvents] = useState<
    { id: string; actorId: string | null; type: string; createdAt: string }[]
  >([]);
  const [after, setAfter] = useState<string>();
  const [reportError, setReportError] = useState<string | null>(null);
  const organizer = snapshot.self?.role === "ORGANIZER";
  const minStart = localDateTimeInput(
    new Date(Math.ceil(Date.now() / 60000) * 60000),
  );
  function reschedule() {
    const start = Date.parse(startsAt);
    const end = endsAt ? Date.parse(endsAt) : undefined;
    if (
      !Number.isFinite(start) ||
      start <= Date.now() ||
      (end !== undefined && (!Number.isFinite(end) || end <= start))
    ) {
      setReportError("Choose a future start and a planned end after it.");
      return;
    }
    setReportError(null);
    void act({
      action: "reschedule",
      startsAt: new Date(start).toISOString(),
      ...(end !== undefined ? { endsAt: new Date(end).toISOString() } : {}),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  }
  async function attendance() {
    try {
      const result = await communicationRequest<{ events: typeof events }>(
        getRequestToken(),
        `/sessions/${snapshot.id}/attendance${after ? `?after=${after}` : ""}`,
      );
      setEvents((old) => [
        ...old,
        ...result.events.filter((r) => !old.some((p) => p.id === r.id)),
      ]);
      setAfter(
        result.events.length === 100 ? result.events.at(-1)?.id : undefined,
      );
      setReportError(null);
    } catch (e) {
      setReportError(getErrorMessage(e));
    }
  }
  return (
    <section className="workspace-panel space-y-4 p-5">
      <h2 className="text-lg font-semibold">Host controls</h2>
      {!snapshot.endedAt && (
        <>
          <div className="flex flex-wrap gap-2">
            {!snapshot.openedAt && (
              <Button
                disabled={busy}
                variant="primary"
                onClick={() => void act({ action: "start" })}
              >
                {snapshot.kind === "MEETING" ? "Start meeting" : "Start call"}
              </Button>
            )}
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    snapshot.openedAt
                      ? "End this session for everyone?"
                      : "Cancel this session?",
                  )
                )
                  void act({ action: "end" });
              }}
            >
              {snapshot.openedAt ? "End for everyone" : "Cancel session"}
            </Button>
          </div>
          {organizer && snapshot.kind === "MEETING" && (
            <Select
              label="Admission"
              value={snapshot.admission}
              disabled={busy}
              onChange={(value) =>
                void act({ action: "settings", admission: value as Admission })
              }
              options={[
                { value: "INVITE_ONLY", label: "Invited members only" },
                { value: "REQUEST_TO_JOIN", label: "Request to join" },
                { value: "OPEN_WITHIN_SCOPE", label: "Open within audience" },
              ]}
            />
          )}
          {organizer && !snapshot.openedAt && snapshot.schedule && (
            <details>
              <summary className="cursor-pointer text-sm font-semibold">
                Reschedule
              </summary>
              <div className="mt-3 flex flex-wrap gap-2">
                <label className="text-sm">
                  New start
                  <input
                    className="block rounded-ui border border-border bg-surface p-2"
                    type="datetime-local"
                    min={minStart}
                    value={startsAt}
                    onChange={(e) => {
                      setStartsAt(e.target.value);
                      setEndsAt("");
                    }}
                  />
                </label>
                <label className="text-sm">
                  Planned end
                  <input
                    className="block rounded-ui border border-border bg-surface p-2"
                    type="datetime-local"
                    min={
                      startsAt
                        ? localDateTimeInput(
                            new Date(
                              Math.max(
                                Date.parse(startsAt) + 60000,
                                Math.ceil(Date.now() / 60000) * 60000,
                              ),
                            ),
                          )
                        : minStart
                    }
                    disabled={!startsAt}
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                  />
                </label>
                <Button disabled={busy || !startsAt} onClick={reschedule}>
                  Save schedule
                </Button>
              </div>
            </details>
          )}
          {snapshot.kind !== "DIRECT" && (
            <details>
              <summary className="cursor-pointer text-sm font-semibold">
                Invite members
              </summary>
              <div className="mt-3 space-y-3">
                <MemberPicker
                  limit={config?.inviteBatch}
                  context={snapshot.context}
                  selected={selected}
                  onChange={setSelected}
                />
                <Button
                  disabled={busy || !selected.length}
                  onClick={() =>
                    void act({
                      action: "invite",
                      recipients: selected.map((u) => u.id),
                    })
                  }
                >
                  Send invitations
                </Button>
              </div>
            </details>
          )}
        </>
      )}
      <ul className="space-y-3">
        {snapshot.participants.map((p) => {
          const canModerate =
            !snapshot.endedAt &&
            snapshot.kind !== "DIRECT" &&
            p.userId !== currentUser.id &&
            p.role !== "ORGANIZER" &&
            (organizer || p.role !== "CO_ORGANIZER");
          return (
            <li key={p.userId} className="rounded-ui border border-border p-3">
              <p className="font-semibold">
                {p.name}{" "}
                <span className="text-xs font-normal text-muted">
                  {p.role.toLowerCase().replaceAll("_", " ")} ·{" "}
                  {p.lobby ? "Waiting in lobby" : p.status.toLowerCase()}
                </span>
              </p>
              {canModerate && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {(p.lobby || p.status === "KICKED") && (
                    <Button
                      disabled={busy}
                      onClick={() =>
                        void act({ action: "admit", userId: p.userId })
                      }
                    >
                      {p.status === "KICKED" ? "Readmit" : "Admit"}
                    </Button>
                  )}
                  <Select
                    label={"Role for " + p.name}
                    value={p.role}
                    disabled={busy || p.status === "KICKED"}
                    onChange={(value) =>
                      void act({
                        action: "role",
                        userId: p.userId,
                        role: value as Exclude<SessionRole, "ORGANIZER">,
                      })
                    }
                    options={[
                      { value: "ATTENDEE", label: "Attendee" },
                      { value: "PRESENTER", label: "Presenter" },
                      ...(organizer
                        ? [{ value: "CO_ORGANIZER", label: "Co-organizer" }]
                        : []),
                    ]}
                  />
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void act({ action: "mute", userId: p.userId })
                    }
                  >
                    Mute
                  </Button>
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void act({
                        action: "media",
                        userId: p.userId,
                        microphoneAllowed: !p.microphoneAllowed,
                        cameraAllowed: p.cameraAllowed,
                      })
                    }
                  >
                    {p.microphoneAllowed ? "Restrict mic" : "Allow mic"}
                  </Button>
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void act({
                        action: "media",
                        userId: p.userId,
                        microphoneAllowed: p.microphoneAllowed,
                        cameraAllowed: !p.cameraAllowed,
                      })
                    }
                  >
                    {p.cameraAllowed ? "Restrict camera" : "Allow camera"}
                  </Button>
                  {snapshot.screenUserId === p.userId && (
                    <Button
                      disabled={busy}
                      onClick={() =>
                        void act({
                          action: "screen",
                          enabled: false,
                          userId: p.userId,
                        })
                      }
                    >
                      Stop sharing
                    </Button>
                  )}
                  {p.status !== "KICKED" && (
                    <Button
                      disabled={busy}
                      variant="danger"
                      onClick={() => {
                        if (
                          window.confirm(`Remove ${p.name} from this session?`)
                        )
                          void act({ action: "remove", userId: p.userId });
                      }}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {(rosterAfter || snapshot.nextParticipantCursor) && (
        <nav aria-label="Participant pages" className="flex gap-2">
          {rosterAfter && (
            <Button disabled={busy} onClick={() => onPage()}>
              First participants
            </Button>
          )}
          {snapshot.nextParticipantCursor && (
            <Button
              disabled={busy}
              onClick={() =>
                onPage(snapshot.nextParticipantCursor ?? undefined)
              }
            >
              Next participants
            </Button>
          )}
        </nav>
      )}
      {snapshot.invitations && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold">
            Invitation status for this page
          </summary>
          <ul className="mt-2 space-y-1 text-sm">
            {snapshot.invitations.map((i) => (
              <li key={i.userId}>
                {snapshot.participants.find((p) => p.userId === i.userId)
                  ?.name || "Member"}{" "}
                · {i.status.toLowerCase()}
              </li>
            ))}
          </ul>
        </details>
      )}
      <details>
        <summary className="cursor-pointer text-sm font-semibold">
          Attendance report
        </summary>
        <Button className="mt-3" onClick={() => void attendance()}>
          {after ? "Load next attendance page" : "Load attendance"}
        </Button>
        {reportError && (
          <p role="alert" className="text-sm text-danger">
            {reportError}
          </p>
        )}
        <ul className="mt-3 space-y-1 text-sm">
          {events.map((e) => (
            <li key={e.id}>
              {snapshot.participants.find((p) => p.userId === e.actorId)
                ?.name || "Member"}{" "}
              · {e.type.toLowerCase()} ·{" "}
              {new Date(e.createdAt).toLocaleString()}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
