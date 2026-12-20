"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/providers/session-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { getSession, sessionAction } from "../api/communication.api";
import { useCommunication } from "../providers/communication-provider";
import type {
  SessionAction,
  SessionSnapshot,
} from "../types/communication.type";
import { SessionHostPanel } from "./session-host-panel";
import { SessionMedia } from "./session-media";
import { MeetingChatPanel } from "./meeting-chat-panel";
import { SessionPrejoin } from "./session-prejoin";

export function SessionPage({
  id,
  preferredMedia,
}: {
  id: string;
  preferredMedia?: "audio" | "video";
}) {
  const { getRequestToken, currentUser } = useSession();
  const { active, version, refresh, minimized, restore } = useCommunication();
  const [snapshot, setSnapshot] = useState<SessionSnapshot | null>(null);
  const [after, setAfter] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const actionLock = useRef(false);
  const pendingAction = useRef<{ fingerprint: string; key: string } | null>(
    null,
  );
  const load = useCallback(
    async (signal?: AbortSignal) => {
      const s = await getSession(getRequestToken(), id, signal, after);
      if (!signal?.aborted) {
        setSnapshot(s);
        setError(null);
      }
    },
    [getRequestToken, id, after],
  );
  useEffect(() => {
    const controller = new AbortController();
    let loading = false;
    const update = async () => {
      if (loading) return;
      loading = true;
      try {
        await load(controller.signal);
      } catch (e) {
        if (!controller.signal.aborted) setError(getErrorMessage(e));
      } finally {
        loading = false;
      }
    };
    void update();
    const timer = window.setInterval(() => void update(), 5_000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [load, version]);
  useEffect(() => {
    if (
      active?.id === id &&
      (snapshot?.endedAt || snapshot?.self?.status === "KICKED")
    )
      void active.room.disconnect();
  }, [active, id, snapshot?.endedAt, snapshot?.self?.status]);
  async function act(action: SessionAction) {
    if (actionLock.current) return;
    actionLock.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const fingerprint = JSON.stringify(action);
      if (pendingAction.current?.fingerprint !== fingerprint)
        pendingAction.current = { fingerprint, key: crypto.randomUUID() };
      const result = await sessionAction(
        getRequestToken(),
        id,
        action,
        pendingAction.current.key,
      );
      pendingAction.current = null;
      setNotice(
        result.enforcementPending
          ? "Saved. Media enforcement is pending; controls may take a moment to update."
          : "Session updated.",
      );
      refresh();
      await load();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }
  const host =
    snapshot?.self?.status !== "KICKED" &&
    (snapshot?.self?.role === "ORGANIZER" ||
      snapshot?.self?.role === "CO_ORGANIZER");
  return (
    <div className="space-y-5">
      <Link
        href="/dashboard/meetings"
        className="text-sm font-semibold text-primary"
      >
        ← Meetings
      </Link>
      {error && (
        <p
          role="alert"
          className="rounded-ui bg-danger-surface p-3 text-danger"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-ui border border-border p-3 text-sm"
        >
          {notice}
        </p>
      )}
      {!snapshot ? (
        <Button
          onClick={() =>
            void load().catch((e: unknown) => setError(getErrorMessage(e)))
          }
        >
          Retry loading
        </Button>
      ) : (
        <>
          <header className="space-y-2">
            <h1 className="text-2xl font-semibold">{snapshot.title}</h1>
            <p className="text-sm text-muted">
              Organized by {snapshot.organizer?.name || "Member"} ·{" "}
              {snapshot.kind.toLowerCase()} · {snapshot.status.toLowerCase()}
            </p>
            {snapshot.schedule && (
              <p className="text-sm text-muted">
                {new Date(snapshot.schedule.startsAt).toLocaleString()} ·{" "}
                {snapshot.schedule.timezone}
                {snapshot.schedule.endsAt
                  ? ` · Planned end ${new Date(snapshot.schedule.endsAt).toLocaleTimeString()}`
                  : ""}
              </p>
            )}
            {!snapshot.endedAt && (
              <Button
                onClick={() =>
                  void navigator.clipboard
                    .writeText(window.location.href)
                    .then(() =>
                      setNotice(
                        "Meeting link copied. Joining still requires audience eligibility and admission.",
                      ),
                    )
                    .catch(() =>
                      setNotice(
                        "Copy the address from your browser to share this call or meeting.",
                      ),
                    )
                }
              >
                Copy meeting link
              </Button>
            )}
          </header>
          {snapshot.enforcementPending && !snapshot.endedAt && (
            <p role="status" className="text-sm text-muted">
              Media permissions are synchronizing.
            </p>
          )}
          {snapshot.endedAt ? (
            <section className="workspace-panel p-5">
              <h2 className="font-semibold">Session ended</h2>
              <p className="mt-2 text-sm text-muted">
                {snapshot.endReason?.replaceAll("_", " ")} ·{" "}
                {new Date(snapshot.endedAt).toLocaleString()}
              </p>
              {snapshot.participants
                .filter((p) => p.userId === currentUser.id)
                .map((p) => (
                  <p key={p.userId} className="mt-2 text-sm">
                    Your attendance:{" "}
                    {p.joinedAt
                      ? new Date(p.joinedAt).toLocaleString()
                      : "Not joined"}
                    {p.leftAt
                      ? ` — ${new Date(p.leftAt).toLocaleString()}`
                      : ""}
                  </p>
                ))}
            </section>
          ) : snapshot.self?.status === "KICKED" ? (
            <p className="workspace-panel p-5">
              You have been removed. A host must readmit you before you can join
              again.
            </p>
          ) : (
            <>
              {!snapshot.openedAt && snapshot.kind === "MEETING" && (
                <p role="status" className="workspace-panel p-5 text-sm">
                  Waiting for a host to start. Scheduled meetings can start 15
                  minutes before the scheduled time.
                </p>
              )}
              {!snapshot.self?.admitted && (
                <div className="flex flex-wrap gap-2">
                  {snapshot.invited && (
                    <>
                      <Button
                        disabled={busy}
                        onClick={() => void act({ action: "accept" })}
                      >
                        Accept invitation
                      </Button>
                      <Button
                        disabled={busy}
                        onClick={() => void act({ action: "decline" })}
                      >
                        Decline
                      </Button>
                    </>
                  )}
                  {!snapshot.invited &&
                    snapshot.admission === "REQUEST_TO_JOIN" &&
                    snapshot.openedAt && (
                      <Button
                        disabled={
                          busy ||
                          snapshot.participants.some(
                            (p) => p.userId === currentUser.id && p.lobby,
                          )
                        }
                        onClick={() => void act({ action: "request" })}
                      >
                        {snapshot.participants.some(
                          (p) => p.userId === currentUser.id && p.lobby,
                        )
                          ? "Waiting in lobby"
                          : "Request to join"}
                      </Button>
                    )}
                </div>
              )}
              <div
                className={
                  active?.id === id && !minimized
                    ? "grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]"
                    : "space-y-5"
                }
              >
                {active?.id === id ? (
                  minimized ? (
                    <Button onClick={restore}>Restore active call</Button>
                  ) : (
                    <SessionMedia snapshot={snapshot} />
                  )
                ) : (
                  <SessionPrejoin
                    snapshot={snapshot}
                    preferredMedia={preferredMedia}
                  />
                )}
                <MeetingChatPanel key={snapshot.id} snapshot={snapshot} />
              </div>
              {!host && snapshot.self?.status === "JOINED" && (
                <section className="workspace-panel p-5">
                  <h2 className="font-semibold">Participants</h2>
                  <ul className="mt-2 space-y-1 text-sm">
                    {snapshot.participants.map((p) => (
                      <li key={p.userId}>
                        {p.name} · {p.role.toLowerCase().replaceAll("_", " ")}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
          {!!snapshot.endedAt && (
            <MeetingChatPanel key={snapshot.id} snapshot={snapshot} />
          )}
          {host && snapshot.kind !== "DIRECT" && (
            <SessionHostPanel
              snapshot={snapshot}
              act={act}
              busy={busy}
              after={after}
              onPage={setAfter}
            />
          )}
        </>
      )}
    </div>
  );
}
