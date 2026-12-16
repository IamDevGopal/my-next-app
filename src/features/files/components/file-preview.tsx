"use client";

import { Dialog } from "@headlessui/react";
import { Download, Paperclip, X } from "lucide-react";
import { useEffect, useState } from "react";
import { workspaceApiBlob as requestApiBlob } from "@/features/workspaces/api/workspace-request";
import { getErrorMessage } from "@/lib/http/get-error-message";
import type { FileRecord } from "../types/files.type";
import { formatFileSize } from "@/lib/format-file-size";

interface FilePreviewProps {
  file: FileRecord;
  accessToken: string;
  onClose: () => void;
}

export function FilePreview({ file, accessToken, onClose }: FilePreviewProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isCurrent = true;
    let objectUrl: string | null = null;
    const controller = new AbortController();

    async function loadPreview() {
      try {
        const blob = await requestApiBlob(
          `/files/${file.id}/download`,
          accessToken,
          60_000,
          controller.signal,
        );
        if (!isCurrent) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      } catch (cause) {
        if (isCurrent) setError(getErrorMessage(cause));
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    }

    setPreviewUrl(null);
    setError(null);
    setIsLoading(true);
    void loadPreview();

    return () => {
      isCurrent = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.id, accessToken]);

  const isImage = file.mimeType.startsWith("image/");
  const isPdf = file.mimeType === "application/pdf";
  const isText = file.mimeType.startsWith("text/");

  return (
    <Dialog as="div" className="relative z-50" onClose={onClose} open>
      <div className="fixed inset-0 bg-foreground/60 backdrop-blur-sm" />

      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel className="relative flex max-h-[90vh] w-full max-w-3xl flex-col rounded-ui bg-surface shadow-2xl">
          <div className="flex items-center gap-3 border-b border-border px-6 py-4">
            <div className="min-w-0 flex-1">
              <Dialog.Title className="truncate text-base font-semibold text-foreground">
                {file.originalName}
              </Dialog.Title>
              <p className="text-xs text-muted">
                {formatFileSize(file.sizeBytes)} &middot; {file.mimeType}
              </p>
            </div>
            <a
              aria-disabled={!previewUrl}
              className="inline-flex h-9 items-center rounded-ui bg-primary px-4 text-xs font-semibold text-on-primary transition hover:bg-primary-hover aria-disabled:pointer-events-none aria-disabled:opacity-60"
              download={file.originalName}
              href={previewUrl ?? undefined}
            >
              <Download aria-hidden="true" className="mr-2 size-4" />
              {isLoading ? "Loading" : "Download"}
            </a>
            <button
              className="inline-flex h-9 w-9 items-center justify-center rounded-ui text-muted transition hover:bg-surface-muted hover:text-foreground"
              aria-label="Close file preview"
              data-tooltip="Close preview"
              onClick={onClose}
              type="button"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="flex-1 overflow-auto p-6">
            {error ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted">
                <p className="text-sm font-medium">{error}</p>
              </div>
            ) : previewUrl && isImage ? (
              /* Authenticated blob previews use their natural dimensions. */
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                alt={file.originalName}
                className="mx-auto max-h-[65vh] rounded-ui object-contain"
                src={previewUrl}
              />
            ) : previewUrl && isPdf ? (
              <iframe
                className="h-[65vh] w-full rounded-ui"
                src={previewUrl}
                title={file.originalName}
              />
            ) : previewUrl && isText ? (
              <iframe
                className="h-[65vh] w-full rounded-ui bg-background"
                src={previewUrl}
                title={file.originalName}
              />
            ) : isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 text-sm text-muted">
                Loading preview…
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-muted">
                <div className="mb-3 flex size-16 items-center justify-center rounded-ui bg-surface-muted text-3xl">
                  <Paperclip aria-hidden="true" className="size-7" />
                </div>
                <p className="text-sm font-medium">Preview not available</p>
                <p className="mt-1 text-xs text-muted">
                  Download the file to view it
                </p>
              </div>
            )}
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
}
