"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Download, FileText, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/providers/session-provider";
import { requestApiBlob, downloadApiBlob } from "@/lib/http/api-blob-client";
import { getErrorMessage } from "@/lib/http/get-error-message";
import type { MeetingAttachment } from "../types/meeting-chat.type";

export function MeetingMessageAttachment({
  sessionId,
  messageId,
  file,
}: {
  sessionId: string;
  messageId: string;
  file: MeetingAttachment;
}) {
  const { getRequestToken } = useSession();
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const urls = useRef(new Set<string>());
  const path = `/communication/sessions/${encodeURIComponent(sessionId)}/messages/${encodeURIComponent(messageId)}/attachment`;
  useEffect(() => {
    const request = new AbortController();
    controller.current = request;
    const owned = urls.current;
    setUrl(null);
    setError(null);
    return () => {
      request.abort();
      for (const address of owned) URL.revokeObjectURL(address);
      owned.clear();
    };
  }, [path, file.id, getRequestToken]);
  async function download() {
    const request = controller.current;
    if (busy || !request || request.signal.aborted) return;
    setBusy(true);
    try {
      await downloadApiBlob(path, getRequestToken(), file.name);
      if (!request.signal.aborted) setError(null);
    } catch (e) {
      if (!request.signal.aborted) setError(getErrorMessage(e));
    } finally {
      if (!request.signal.aborted) setBusy(false);
    }
  }
  async function preview() {
    const request = controller.current;
    if (busy || !request || request.signal.aborted) return;
    if (url) {
      URL.revokeObjectURL(url);
      urls.current.delete(url);
      setUrl(null);
      return;
    }
    setBusy(true);
    try {
      const blob = await requestApiBlob(
        path,
        getRequestToken(),
        60000,
        request.signal,
      );
      if (request.signal.aborted) return;
      const next = URL.createObjectURL(blob);
      urls.current.add(next);
      setUrl(next);
      setError(null);
    } catch (e) {
      if (!request.signal.aborted) setError(getErrorMessage(e));
    } finally {
      if (!request.signal.aborted) setBusy(false);
    }
  }
  return (
    <div className="mt-2 space-y-2 rounded-ui border border-border bg-surface p-3">
      {url && (
        <Image
          src={url}
          alt={file.name}
          width={640}
          height={480}
          unoptimized
          className="max-h-56 w-full rounded-ui object-contain"
        />
      )}
      <p className="flex items-center gap-2 break-all text-xs">
        <FileText className="size-4 shrink-0 text-primary" />
        {file.name}
        <span className="shrink-0 text-muted">
          {Math.max(1, Math.ceil(file.sizeBytes / 1024))} KB
        </span>
      </p>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {file.mimeType.startsWith("image/") && (
          <Button disabled={busy} onClick={() => void preview()}>
            <ImageIcon className="size-4" />
            {url ? "Hide preview" : "Preview image"}
          </Button>
        )}
        <Button disabled={busy} onClick={() => void download()}>
          <Download className="size-4" />
          {busy ? "Loading…" : "Download"}
        </Button>
      </div>
    </div>
  );
}
