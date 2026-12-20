"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Phone, Video } from "lucide-react";
import { ScopeMeetings } from "./scope-meetings";
import { IconButton } from "@/components/ui/icon-button";
import { useSession } from "@/features/auth/providers/session-provider";
import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { createSession } from "../api/communication.api";
import { useCommunication } from "../providers/communication-provider";
import type { CreateSession } from "../types/communication.type";

export function ConversationCallButton({
  kind,
  id,
  name,
  participantId,
  disabled,
}: {
  kind: "direct" | "team";
  id: string;
  name: string;
  participantId?: string;
  disabled?: boolean;
}) {
  const { config } = useCommunication();
  const { getRequestToken } = useSession();
  const workspace = useWorkspace();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<CreateSession | null>(null);
  if (!config?.enabled || (kind === "direct" && !participantId)) return null;
  if (kind === "team")
    return (
      <ScopeMeetings
        compact
        key={id}
        context={{ workspaceId: workspace.id, teamId: id }}
        name={name}
        disabled={disabled}
      />
    );
  async function start(media: "audio" | "video") {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const input: CreateSession = {
        requestKey: "",
        kind: "DIRECT",
        context: { workspaceId: workspace.id },
        title: `Call with ${name}`.slice(0, 180),
        recipients: participantId ? [participantId] : [],
        directChatId: id,
      };
      if (
        !request.current ||
        JSON.stringify({ ...request.current, requestKey: "" }) !==
          JSON.stringify(input)
      )
        request.current = { ...input, requestKey: crypto.randomUUID() };
      const result = await createSession(getRequestToken(), request.current);
      request.current = null;
      router.push(`/dashboard/meetings/${result.id}?media=${media}`);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-1">
      <div className="flex gap-2">
        <IconButton
          disabled={disabled || busy}
          onClick={() => void start("audio")}
          label={busy ? "Preparing call" : `Audio call ${name}`}
        >
          <Phone className="size-4" />
        </IconButton>
        <IconButton
          disabled={disabled || busy}
          onClick={() => void start("video")}
          label={`Video call ${name}`}
        >
          <Video className="size-4" />
        </IconButton>
      </div>
      {error && (
        <p role="alert" className="max-w-48 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
