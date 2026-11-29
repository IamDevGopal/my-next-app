"use client";

import { FileIcon, Trash2, Eye } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";
import type { FileRecord } from "../types/files.type";
import { getFileColor } from "../types/files.type";
import { formatFileSize } from "@/lib/format-file-size";
import { IconButton } from "@/components/ui/icon-button";
import { fileGlyph } from "../helpers/file-glyph.helper";
import { isUncertainWrite } from "@/lib/http/request-deadline";
import { deleteFile } from "../api/files.api";
import { FilePreview } from "./file-preview";

interface FileBrowserProps {
  files: FileRecord[];
  accessToken: string;
  onFileDeleted?: (fileId: string) => void | Promise<void>;
  onRefresh?: () => Promise<void>;
  loading?: boolean;
}

export function FileBrowser({
  files,
  accessToken,
  onFileDeleted,
  onRefresh,
  loading = false,
}: FileBrowserProps) {
  const deleteLock = useRef(false);
  const live = useRef(false);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  const [previewFile, setPreviewFile] = useState<FileRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleDelete(fileId: string) {
    if (
      deleteLock.current ||
      !window.confirm("Remove this attachment? This change cannot be undone.")
    )
      return;
    deleteLock.current = true;
    setDeletingId(fileId);
    setDeleteError(null);
    try {
      await deleteFile(accessToken, fileId);
      if (live.current && previewFile?.id === fileId) setPreviewFile(null);
      await onFileDeleted?.(fileId);
    } catch (error) {
      if (isUncertainWrite(error)) await onRefresh?.();
      if (live.current) setDeleteError(getErrorMessage(error));
    } finally {
      deleteLock.current = false;
      if (live.current) setDeletingId(null);
    }
  }

  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-16 animate-pulse rounded-xl bg-neutral-100"
          />
        ))}
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-neutral-500">
        <FileIcon className="mb-3 size-12 opacity-30" />
        <p className="text-sm font-medium">No files to display on this page</p><p className="mt-1 text-xs">Try another page or clear the search to see more attachments.</p>
      </div>
    );
  }

  return (
    <>
      {deleteError ? (
        <div
          className="mb-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          role="alert"
        >
          {deleteError}
        </div>
      ) : null}
<div className="mb-2 hidden grid-cols-[minmax(0,1fr)_7rem_7rem_5rem] gap-4 border-b border-border px-4 pb-3 text-[10px] font-semibold uppercase tracking-wider text-muted md:grid"><span>File name & context</span><span>Size</span><span>Added</span><span className="text-right">Actions</span></div>
      <div className="space-y-2">
        {files.map((file) => { const Glyph = fileGlyph(file.mimeType); return (
          <div
            key={file.id}
            className="group flex items-center gap-4 rounded-xl border border-border bg-surface p-4 transition hover:border-emerald-200 hover:bg-surface-muted/40 md:grid md:grid-cols-[minmax(0,1fr)_7rem_7rem_5rem]"
          >

            <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setPreviewFile(file)} type="button"><span className={"flex size-11 shrink-0 items-center justify-center rounded-xl " + getFileColor(file.mimeType)}><Glyph aria-hidden="true" className="size-5" /></span><span className="min-w-0"><span className="block truncate text-sm font-semibold text-foreground">{file.originalName}</span><span className="mt-1 block truncate text-xs text-muted">{file.source ? ({ task: "Task attachment", comment: "Task comment", direct_message: "Direct conversation", team_message: "Team conversation" }[file.source.type]) + (file.source.parentTitle ? " · " + file.source.parentTitle : "") : "Attachment"}<span className="md:hidden"> · {formatFileSize(file.sizeBytes)}</span></span></span></button>
            <span className="hidden text-xs tabular-nums text-muted md:block">{formatFileSize(file.sizeBytes)}</span><time dateTime={file.createdAt} className="hidden text-xs text-muted md:block">{new Date(file.createdAt).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}</time><div className="ml-auto flex shrink-0 items-center justify-end"><IconButton label={"Preview " + file.originalName} onClick={() => setPreviewFile(file)}><Eye className="size-4" /></IconButton>
            {/* Actions */}
            {!file.source ||
            file.source.type === "direct_message" ||
            file.source.type === "team_message" ? (
              <button
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-danger-surface hover:text-danger disabled:opacity-30"
                disabled={deletingId !== null}
                onClick={() => handleDelete(file.id)}
                aria-label={`Remove ${file.originalName}`}
                title="Remove attachment"
                type="button"
              >
                {deletingId === file.id ? (
                  <svg
                    className="size-4 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      fill="currentColor"
                    />
                  </svg>
                ) : (
                  <Trash2 className="size-4" />
                )}
              </button>
            ) : null}
          </div></div>
        ); })}
      </div>

      {previewFile && (
        <FilePreview
          file={previewFile}
          accessToken={accessToken}
          onClose={() => setPreviewFile(null)}
        />
      )}
    </>
  );
}
