"use client";
import { Select } from "@/components/ui/select";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { useCommunication } from "../providers/communication-provider";
import { sessionAction } from "../api/communication.api";
import { useSession } from "@/features/auth/providers/session-provider";
import type { SessionSnapshot } from "../types/communication.type";

export function SessionPrejoin({
  snapshot,
  preferredMedia,
}: {
  snapshot: SessionSnapshot;
  preferredMedia?: "audio" | "video";
}) {
  const { join, error: connectionError } = useCommunication();
  const { getRequestToken } = useSession();
  const startKey = useRef<string | null>(null);
  const [microphone, setMicrophone] = useState(false);
  const [camera, setCamera] = useState(false);
  const [switchDevice, setSwitchDevice] = useState(false);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevice, setAudioDevice] = useState("");
  const [videoDevice, setVideoDevice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const disposed = useRef(false);
  const stop = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    setPreviewing(false);
  };
  useEffect(() => {
    disposed.current = false;
    return () => {
      disposed.current = true;
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  async function preview() {
    if (busy) return;
    setBusy(true);
    setError(null);
    stop();
    try {
      if (!navigator.mediaDevices)
        throw new Error("Use HTTPS or localhost in a supported browser.");
      if (!microphone && !camera) {
        setDevices(await navigator.mediaDevices.enumerateDevices());
        return;
      }
      const next = await navigator.mediaDevices.getUserMedia({
        audio: microphone
          ? { ...(audioDevice ? { deviceId: { exact: audioDevice } } : {}) }
          : false,
        video: camera
          ? { ...(videoDevice ? { deviceId: { exact: videoDevice } } : {}) }
          : false,
      });
      if (disposed.current) {
        next.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = next;
      if (video.current) video.current.srcObject = next;
      setDevices(await navigator.mediaDevices.enumerateDevices());
      setPreviewing(true);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function connect() {
    if (busy) return;
    setBusy(true);
    setError(null);
    stop();
    try {
      if (snapshot.kind !== "MEETING" && !snapshot.openedAt) {
        startKey.current ??= crypto.randomUUID();
        await sessionAction(
          getRequestToken(),
          snapshot.id,
          { action: "start" },
          startKey.current,
        );
      }
      await join(
        snapshot.id,
        switchDevice,
        microphone,
        camera,
        audioDevice || undefined,
        videoDevice || undefined,
      );
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="workspace-panel space-y-4 p-5">
      <h2 className="text-lg font-semibold">
        {preferredMedia === "video"
          ? "Video call setup"
          : preferredMedia === "audio"
            ? "Audio call setup"
            : "Before you join"}
      </h2>
      <p className="text-sm text-muted">
        Your microphone and camera start off. Choose what to enable when
        joining.
      </p>
      <video
        ref={video}
        autoPlay
        muted
        playsInline
        className={`${previewing && camera ? "block" : "hidden"} aspect-video max-h-60 w-full rounded-ui bg-black`}
      />
      <div className="flex flex-wrap gap-4">
        <label className="flex gap-2 text-sm">
          <input
            type="checkbox"
            checked={microphone}
            onChange={(e) => {
              stop();
              setMicrophone(e.target.checked);
            }}
          />
          Microphone on
        </label>
        <label className="flex gap-2 text-sm">
          <input
            type="checkbox"
            checked={camera}
            onChange={(e) => {
              stop();
              setCamera(e.target.checked);
            }}
          />
          Camera on
        </label>
      </div>
      {(["audioinput", "videoinput"] as const).map((kind) => (
        <Select
          key={kind}
          label={kind === "audioinput" ? "Microphone" : "Camera"}
          value={kind === "audioinput" ? audioDevice : videoDevice}
          onChange={(value) => {
            stop();
            if (kind === "audioinput") setAudioDevice(value);
            else setVideoDevice(value);
          }}
          options={[
            { value: "", label: "Default device" },
            ...devices
              .filter((d) => d.kind === kind && d.deviceId)
              .map((d, index) => ({
                value: d.deviceId,
                label: d.label || "Device " + (index + 1),
              })),
          ]}
        />
      ))}
      <div className="flex gap-2">
        <Button disabled={busy} onClick={() => void preview()}>
          Check selected devices
        </Button>
        {previewing && <Button onClick={stop}>Stop preview</Button>}
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={switchDevice}
          onChange={(e) => setSwitchDevice(e.target.checked)}
        />
        Switch here if this session is connected on another device. The previous
        connection will be removed.
      </label>
      {(error || connectionError) && (
        <p role="alert" className="text-sm text-danger">
          {error || connectionError}
        </p>
      )}
      <Button
        variant="primary"
        disabled={
          busy ||
          (!snapshot.openedAt &&
            !(
              snapshot.kind !== "MEETING" && snapshot.self?.role === "ORGANIZER"
            )) ||
          snapshot.self?.status === "KICKED"
        }
        onClick={() => void connect()}
      >
        {busy
          ? "Connecting…"
          : snapshot.kind !== "MEETING" && !snapshot.openedAt
            ? "Start call"
            : snapshot.kind === "MEETING"
              ? "Join meeting"
              : "Join call"}
      </Button>
    </section>
  );
}
