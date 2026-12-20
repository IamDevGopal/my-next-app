"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Room, RoomEvent, Track } from "livekit-client";
import { io } from "socket.io-client";
import { useSession } from "@/features/auth/providers/session-provider";
import { bindAuthenticatedSocket } from "@/features/auth/realtime/bind-authenticated-socket";
import { env } from "@/config/env";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  getCommunicationConfig,
  joinSession,
  getIncomingSessions,
  sessionAction,
} from "../api/communication.api";
import type {
  CommunicationConfig,
  SessionSummary,
} from "../types/communication.type";
import { SessionAudio } from "../components/session-audio";
import { MiniCall } from "../components/mini-call";

interface Connection {
  id: string;
  room: Room;
  deviceId: string;
}
interface CommunicationState {
  config: CommunicationConfig | null;
  active: Connection | null;
  version: number;
  chatVersion: number;
  error: string | null;
  minimized: boolean;
  minimize: () => void;
  restore: () => void;
  join: (
    id: string,
    switchDevice: boolean,
    microphone: boolean,
    camera: boolean,
    audioDevice?: string,
    videoDevice?: string,
  ) => Promise<void>;
  leave: () => Promise<void>;
  refresh: () => void;
}
const CommunicationContext = createContext<CommunicationState | null>(null);
export function useCommunication() {
  const value = useContext(CommunicationContext);
  if (!value) throw new Error("Communication provider is required.");
  return value;
}

export function CommunicationProvider({ children }: { children: ReactNode }) {
  const { getRequestToken, sessionVersion } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [minimized, setMinimized] = useState(false);
  const [config, setConfig] = useState<CommunicationConfig | null>(null);
  const [active, setActive] = useState<Connection | null>(null);
  const connection = useRef<Connection | null>(null);
  const joining = useRef(false);
  const browserDevice = useRef<string | null>(null);
  const owner = useRef(sessionVersion);
  const [version, setVersion] = useState(0);
  const [chatVersion, setChatVersion] = useState(0);
  const [incoming, setIncoming] = useState<SessionSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    owner.current = sessionVersion;
    const controller = new AbortController();
    void getCommunicationConfig(getRequestToken(), controller.signal)
      .then(setConfig)
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setError(getErrorMessage(e));
      });
    return () => {
      owner.current = "";
      controller.abort();
      void connection.current?.room.disconnect();
      connection.current = null;
    };
  }, [getRequestToken, sessionVersion]);
  useEffect(() => {
    if (!config?.enabled) return;
    const socket = io(
      `${env.NEXT_PUBLIC_WS_URL.replace(/\/$/, "")}/communication`,
      {
        autoConnect: false,
        transports: ["websocket"],
        auth: { token: `Bearer ${getRequestToken()}` },
      },
    );
    const unbind = bindAuthenticatedSocket(socket, getRequestToken());
    socket.on("communication:changed", refresh);
    socket.on("communication:chat", () => setChatVersion((v) => v + 1));
    socket.on("connect", refresh);
    socket.connect();
    return () => {
      unbind();
      socket.disconnect();
    };
  }, [config?.enabled, getRequestToken, refresh]);
  useEffect(() => {
    if (!config?.enabled) return;
    const controller = new AbortController();
    let loading = false;
    const load = async () => {
      if (loading) return;
      loading = true;
      try {
        const sessions = new Map<string, SessionSummary>();
        const cursors = new Set<string>();
        let after: string | undefined;
        do {
          const page = await getIncomingSessions(
            getRequestToken(),
            controller.signal,
            after,
          );
          if (controller.signal.aborted) return;
          for (const session of page.sessions)
            sessions.set(session.id, session);
          after = page.nextCursor ?? undefined;
          if (after && cursors.has(after))
            throw new Error("Invitation pagination did not advance.");
          if (after) cursors.add(after);
        } while (after);
        if (!controller.signal.aborted)
          setIncoming(
            [...sessions.values()]
              .filter((s) => s.incoming || s.reminder)
              .sort(
                (a, b) =>
                  Number(a.kind === "MEETING") - Number(b.kind === "MEETING"),
              ),
          );
      } catch {
        /* The session page exposes fetch failures; a background inbox never discards an active call. */
      } finally {
        loading = false;
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 15_000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [config?.enabled, getRequestToken, version]);
  const join = useCallback(
    async (
      id: string,
      switchDevice: boolean,
      microphone: boolean,
      camera: boolean,
      audioDevice?: string,
      videoDevice?: string,
    ) => {
      if (joining.current) return;
      if (connection.current) {
        if (connection.current.id === id) return;
        throw new Error("Leave the active session first.");
      }
      joining.current = true;
      setError(null);
      const attemptOwner = owner.current;
      const deviceId = browserDevice.current ?? crypto.randomUUID();
      browserDevice.current = deviceId;
      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
        audioCaptureDefaults: { deviceId: audioDevice },
        videoCaptureDefaults: { deviceId: videoDevice },
      });
      try {
        const credentials = await joinSession(
          getRequestToken(),
          id,
          deviceId,
          switchDevice,
        );
        if (owner.current !== attemptOwner)
          throw new Error("Your account session changed.");
        const current = { id, room, deviceId };
        connection.current = current;
        let initialMediaApplied = false;
        const enableInitialMedia = () => {
          if (
            initialMediaApplied ||
            !room.localParticipant.permissions?.canSubscribe
          )
            return;
          initialMediaApplied = true;
          void Promise.all([
            room.localParticipant.setMicrophoneEnabled(microphone),
            room.localParticipant.setCameraEnabled(camera),
          ]).catch((e: unknown) => setError(getErrorMessage(e)));
        };
        room.on(RoomEvent.ParticipantPermissionsChanged, enableInitialMedia);
        room.on(RoomEvent.LocalTrackUnpublished, (publication) => {
          if (
            publication.source === Track.Source.ScreenShare &&
            owner.current === attemptOwner
          )
            void sessionAction(getRequestToken(), id, {
              action: "screen",
              enabled: false,
            })
              .then(refresh)
              .catch(() =>
                setError(
                  "Screen stopped locally; server synchronization is pending.",
                ),
              );
        });
        room.on(RoomEvent.Disconnected, () => {
          if (connection.current?.room === room) {
            connection.current = null;
            setActive(null);
            refresh();
          }
        });
        await room.connect(credentials.url, credentials.token);
        if (owner.current !== attemptOwner)
          throw new Error("Your account session changed.");
        setActive(current);
        setMinimized(false);
        enableInitialMedia();
        refresh();
      } catch (e) {
        await room.disconnect();
        if (connection.current?.room === room) connection.current = null;
        setError(getErrorMessage(e));
        throw e;
      } finally {
        joining.current = false;
      }
    },
    [getRequestToken, refresh],
  );
  const leave = useCallback(async () => {
    const current = connection.current;
    if (!current) return;
    await current.room.disconnect();
    connection.current = null;
    setActive(null);
    try {
      await sessionAction(getRequestToken(), current.id, {
        action: "leave",
        deviceId: current.deviceId,
      });
    } catch (e) {
      setError(getErrorMessage(e));
    }
    refresh();
  }, [getRequestToken, refresh]);
  const alerts = incoming.filter(
    (s) => s.id !== active?.id && pathname !== `/dashboard/meetings/${s.id}`,
  );
  const floating =
    !!active && (minimized || pathname !== `/dashboard/meetings/${active.id}`);
  const restore = () => {
    if (active) {
      setMinimized(false);
      router.push(`/dashboard/meetings/${active.id}`);
    }
  };
  return (
    <CommunicationContext.Provider
      value={{
        config,
        active,
        version,
        chatVersion,
        error,
        join,
        leave,
        refresh,
        minimized,
        minimize: () => setMinimized(true),
        restore,
      }}
    >
      {children}
      {active && <SessionAudio room={active.room} />}
      {(floating || alerts.length > 0) && (
        <aside
          aria-label="Calls and meetings"
          className="fixed bottom-4 right-4 z-40 max-h-[45vh] max-w-sm space-y-2 overflow-y-auto rounded-ui border border-border bg-surface p-4 shadow-lg"
        >
          {floating && active && (
            <MiniCall
              id={active.id}
              version={version}
              restore={restore}
              leave={leave}
            />
          )}
          {alerts.map((s) => (
            <div key={s.id} className="flex items-center gap-3">
              <Link
                className="text-sm font-semibold"
                href={`/dashboard/meetings/${s.id}`}
              >
                {s.title || "Incoming call"}
                {s.reminder && s.schedule && (
                  <span className="block text-xs font-normal" role="status">
                    {s.openedAt ? "Meeting started" : "Meeting reminder"} ·{" "}
                    {new Date(s.schedule.startsAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                )}
              </Link>
              {s.incoming && (
                <Button
                  onClick={() =>
                    void sessionAction(getRequestToken(), s.id, {
                      action: "decline",
                    })
                      .then(refresh)
                      .catch((e: unknown) => setError(getErrorMessage(e)))
                  }
                >
                  Decline
                </Button>
              )}
            </div>
          ))}
        </aside>
      )}
    </CommunicationContext.Provider>
  );
}
