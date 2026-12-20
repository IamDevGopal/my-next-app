"use client";

import { useEffect, useRef, useState } from "react";
import { Room, RoomEvent } from "livekit-client";
import { Button } from "@/components/ui/button";

export function SessionAudio({ room }: { room: Room }) {
  const container = useRef<HTMLDivElement>(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const attached = new Map<
      string,
      { element: HTMLMediaElement; detach: () => void }
    >();
    const sync = () => {
      const current = new Set<string>();
      for (const participant of room.remoteParticipants.values())
        for (const publication of participant.audioTrackPublications.values()) {
          const track = publication.track;
          if (!track) continue;
          current.add(publication.trackSid);
          if (!attached.has(publication.trackSid)) {
            const element = track.attach();
            container.current?.append(element);
            attached.set(publication.trackSid, {
              element,
              detach: () => {
                track.detach(element);
                element.remove();
              },
            });
          }
        }
      for (const [id, entry] of attached)
        if (!current.has(id)) {
          entry.detach();
          attached.delete(id);
        }
      setBlocked(!room.canPlaybackAudio);
    };
    const events = [
      RoomEvent.TrackSubscribed,
      RoomEvent.TrackUnsubscribed,
      RoomEvent.ParticipantDisconnected,
      RoomEvent.AudioPlaybackStatusChanged,
    ];
    for (const event of events) room.on(event, sync);
    sync();
    return () => {
      for (const event of events) room.off(event, sync);
      for (const entry of attached.values()) entry.detach();
    };
  }, [room]);
  return (
    <>
      <div ref={container} className="hidden" />
      {blocked && (
        <Button
          className="fixed bottom-28 right-4 z-50"
          onClick={() => void room.startAudio().catch(() => setBlocked(true))}
        >
          Enable meeting audio
        </Button>
      )}
    </>
  );
}
