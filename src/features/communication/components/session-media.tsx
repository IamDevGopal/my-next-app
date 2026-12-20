"use client";

import { useEffect, useRef, useState } from "react";
import { Room, RoomEvent, Track, type Participant } from "livekit-client";
import { IconButton } from "@/components/ui/icon-button";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ScreenShare,
  ScreenShareOff,
  PhoneOff,
  Minimize2,
  Scan,
} from "lucide-react";
import { useSession } from "@/features/auth/providers/session-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { sessionAction } from "../api/communication.api";
import type { SessionSnapshot } from "../types/communication.type";
import { useCommunication } from "../providers/communication-provider";

function useRoomUpdates(room: Room) {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const update = () => setVersion((v) => v + 1);
    const events = [
      RoomEvent.ParticipantConnected,
      RoomEvent.ParticipantDisconnected,
      RoomEvent.TrackSubscribed,
      RoomEvent.TrackUnsubscribed,
      RoomEvent.TrackMuted,
      RoomEvent.TrackUnmuted,
      RoomEvent.LocalTrackPublished,
      RoomEvent.LocalTrackUnpublished,
      RoomEvent.ActiveSpeakersChanged,
      RoomEvent.ConnectionStateChanged,
      RoomEvent.ConnectionQualityChanged,
      RoomEvent.ParticipantPermissionsChanged,
    ];
    for (const event of events) room.on(event, update);
    return () => {
      for (const event of events) room.off(event, update);
    };
  }, [room]);
  return version;
}
function TrackElement({
  track,
  local = false,
}: {
  track: Track;
  local?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = track.attach();
    element.autoplay = true;
    if (element instanceof HTMLVideoElement) element.playsInline = true;
    if (local) element.muted = true;
    element.className = "h-full w-full rounded-ui object-contain";
    container.current?.append(element);
    return () => {
      track.detach(element);
      element.remove();
    };
  }, [local, track]);
  return <div className="h-full w-full" ref={container} />;
}
function ParticipantTile({
  participant,
  local,
}: {
  participant: Participant;
  local: boolean;
}) {
  const camera = participant.getTrackPublication(Track.Source.Camera);
  return (
    <article
      className={`relative flex aspect-video items-center justify-center overflow-hidden rounded-ui border-2 bg-surface-muted ${participant.isSpeaking ? "border-primary" : "border-border"}`}
    >
      {camera?.track && !camera.isMuted ? (
        <TrackElement track={camera.track} local={local} />
      ) : (
        <span className="text-3xl font-semibold text-muted">
          {participant.name?.slice(0, 1) || "M"}
        </span>
      )}
      <p className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-1 text-xs text-white">
        {participant.name || "Member"}
        {local ? " (you)" : ""} ·{" "}
        {participant.isMicrophoneEnabled ? "Mic on" : "Muted"} ·{" "}
        {participant.connectionQuality}
      </p>
    </article>
  );
}
export function SessionMedia({
  snapshot,
  compact = false,
}: {
  snapshot: SessionSnapshot;
  compact?: boolean;
}) {
  const { active, leave, refresh, minimize } = useCommunication();
  const { getRequestToken, currentUser } = useSession();
  if (!active || active.id !== snapshot.id) return null;
  return (
    <ConnectedMedia
      room={active.room}
      snapshot={snapshot}
      token={getRequestToken}
      selfId={currentUser.id}
      leave={leave}
      refresh={refresh}
      compact={compact}
      minimize={minimize}
    />
  );
}
function ConnectedMedia({
  room,
  snapshot,
  token,
  selfId,
  leave,
  refresh,
  compact,
  minimize,
}: {
  room: Room;
  snapshot: SessionSnapshot;
  token: () => string;
  selfId: string;
  leave: () => Promise<void>;
  refresh: () => void;
  compact: boolean;
  minimize: () => void;
}) {
  useRoomUpdates(room);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  useEffect(() => {
    const sync = () =>
      setFullscreen(document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const local = room.localParticipant;
  useEffect(() => {
    if (!snapshot.self?.microphoneAllowed)
      void room.localParticipant
        .setMicrophoneEnabled(false)
        .catch((e: unknown) => setError(getErrorMessage(e)));
    if (!snapshot.self?.cameraAllowed)
      void room.localParticipant
        .setCameraEnabled(false)
        .catch((e: unknown) => setError(getErrorMessage(e)));
    if (snapshot.screenUserId !== selfId)
      void room.localParticipant
        .setScreenShareEnabled(false)
        .catch((e: unknown) => setError(getErrorMessage(e)));
  }, [
    room,
    selfId,
    snapshot.screenUserId,
    snapshot.self?.microphoneAllowed,
    snapshot.self?.cameraAllowed,
  ]);
  const participants = [local, ...room.remoteParticipants.values()];
  const screen = participants.flatMap((p) => {
    const publication = p.getTrackPublication(Track.Source.ScreenShare);
    return publication?.track && !publication.isMuted
      ? [{ participant: p, track: publication.track }]
      : [];
  })[0];
  const ready = Boolean(local.permissions?.canSubscribe);
  async function control(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action();
      refresh();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function share() {
    if (local.isScreenShareEnabled) {
      await local.setScreenShareEnabled(false);
      await sessionAction(token(), snapshot.id, {
        action: "screen",
        enabled: false,
      });
      return;
    }
    try {
      const result = await sessionAction(token(), snapshot.id, {
        action: "screen",
        enabled: true,
      });
      if (result.enforcementPending)
        throw new Error("Screen sharing permission is pending. Retry shortly.");
      await local.setScreenShareEnabled(true, { audio: true });
    } catch (e) {
      try {
        await sessionAction(token(), snapshot.id, {
          action: "screen",
          enabled: false,
        });
      } catch {
        /* The server expires an unpublished reservation if release cannot be delivered. */
      }
      throw e;
    }
  }
  return (
    <section
      ref={stage}
      className={`space-y-3 ${fullscreen ? "overflow-auto bg-background p-5" : ""}`}
    >
      {!compact && (
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{snapshot.title || "Live call"}</h2>
          <div className="flex gap-2">
            <IconButton label="Minimize call" onClick={minimize}>
              <Minimize2 className="size-4" />
            </IconButton>
            <IconButton
              label={fullscreen ? "Exit full screen" : "Full screen"}
              onClick={() =>
                void control(async () => {
                  if (document.fullscreenElement)
                    await document.exitFullscreen();
                  else await stage.current?.requestFullscreen();
                })
              }
            >
              <Scan className="size-4" />
            </IconButton>
          </div>
        </header>
      )}
      <p role="status" className="text-sm text-muted">
        Connection: {room.state}
        {!ready ? " · Verifying session permissions…" : ""}
      </p>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {screen && (
        <div className="space-y-2">
          <p className="text-sm font-semibold">
            {screen.participant.name} is sharing
          </p>
          <div className="aspect-video overflow-hidden rounded-ui bg-black">
            <TrackElement
              track={screen.track}
              local={screen.participant === local}
            />
          </div>
        </div>
      )}
      <div
        className={
          compact
            ? "grid grid-cols-2 gap-2"
            : participants.length <= 2
              ? "grid gap-3 sm:grid-cols-2"
              : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        }
      >
        {participants.slice(0, compact ? 2 : participants.length).map((p) => (
          <ParticipantTile
            key={p.identity}
            participant={p}
            local={p === local}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-2 rounded-ui border border-border bg-surface p-3">
        <IconButton
          label={
            local.isMicrophoneEnabled ? "Mute microphone" : "Unmute microphone"
          }
          disabled={busy || !ready || !snapshot.self?.microphoneAllowed}
          onClick={() =>
            void control(() =>
              local.setMicrophoneEnabled(!local.isMicrophoneEnabled),
            )
          }
        >
          {local.isMicrophoneEnabled ? (
            <Mic className="size-4" />
          ) : (
            <MicOff className="size-4" />
          )}
        </IconButton>
        <IconButton
          label={local.isCameraEnabled ? "Camera off" : "Camera on"}
          disabled={busy || !ready || !snapshot.self?.cameraAllowed}
          onClick={() =>
            void control(() => local.setCameraEnabled(!local.isCameraEnabled))
          }
        >
          {local.isCameraEnabled ? (
            <Video className="size-4" />
          ) : (
            <VideoOff className="size-4" />
          )}
        </IconButton>
        <IconButton
          label={local.isScreenShareEnabled ? "Stop sharing" : "Share screen"}
          disabled={
            busy ||
            !ready ||
            (snapshot.kind !== "DIRECT" &&
              snapshot.self?.role === "ATTENDEE") ||
            Boolean(snapshot.screenUserId && snapshot.screenUserId !== selfId)
          }
          onClick={() => void control(share)}
        >
          {local.isScreenShareEnabled ? (
            <ScreenShareOff className="size-4" />
          ) : (
            <ScreenShare className="size-4" />
          )}
        </IconButton>
        <IconButton
          danger
          label="Leave call"
          disabled={busy}
          onClick={() => void control(leave)}
        >
          <PhoneOff className="size-4" />
        </IconButton>
      </div>
    </section>
  );
}
