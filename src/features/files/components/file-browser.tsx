"use client";
import { useConfirm } from "@/components/ui/confirmation-provider";

import { FileIcon, Trash2, Eye } from "lucide-react";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";
import type { FileRecord } from "../types/files.type";
import { getFileColor } from "../types/files.type";
import { formatFileSize } from "@/lib/format-file-size";
import { IconButton } from "@/components/ui/icon-button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";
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
  filtered?: boolean;
  sort?: ComponentProps<typeof DataTable>["sort"];
}

export function FileBrowser({
  files,
  accessToken,
  onFileDeleted,
  onRefresh,
  loading = false,
  filtered = false,
  sort,
}: FileBrowserProps) {
  const confirm = useConfirm();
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
      !(await confirm("Remove this attachment? This change cannot be undone."))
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
            className="h-16 animate-pulse rounded-ui bg-surface-muted"
          />
        ))}
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <EmptyState
        icon={<FileIcon />}
        title={filtered ? "No matching files" : "No attachments yet"}
        description={
          filtered
            ? "Change or clear your search and filters to see more attachments."
            : "Files attached to tasks, comments and conversations will appear here."
        }
      />
    );
  }

  return (
    <>
      {deleteError ? (
        <div
          className="mb-3 rounded-ui border border-danger/20 bg-danger-surface px-4 py-3 text-sm font-medium text-danger"
          role="alert"
        >
          {deleteError}
        </div>
      ) : null}
      <DataTable
        label="Your attachments"
        sort={sort}
        columns={["File name & context", "Size", "Added", "Actions"]}
      >
        {files.map((file) => {
          const Glyph = fileGlyph(file.mimeType);
          return (
            <DataTableRow key={file.id}>
              <DataTableCell label="File name & context" primary>
                <button
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  onClick={() => setPreviewFile(file)}
                  type="button"
                >
                  <span
                    className={
                      "flex size-11 shrink-0 items-center justify-center rounded-ui " +
                      getFileColor(file.mimeType)
                    }
                  >
                    <Glyph aria-hidden="true" className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      {file.originalName}
                    </span>
                    <span className="mt-1 block truncate text-xs text-muted">
                      {file.source
                        ? {
                            task: "Task attachment",
                            comment: "Task comment",
                            direct_message: "Direct conversation",
                            team_message: "Team conversation",
                          }[file.source.type] +
                          (file.source.parentTitle
                            ? " · " + file.source.parentTitle
                            : "")
                        : "Attachment"}
                    </span>
                  </span>
                </button>
              </DataTableCell>
              <DataTableCell label="Size">
                <span className="text-xs tabular-nums text-muted">
                  {formatFileSize(file.sizeBytes)}
                </span>
              </DataTableCell>
              <DataTableCell label="Added">
                <time dateTime={file.createdAt} className="text-xs text-muted">
                  {new Date(file.createdAt).toLocaleDateString([], {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </time>
              </DataTableCell>
              <DataTableCell label="Actions" wide>
                <div className="flex flex-wrap items-center gap-1">
                  <IconButton
                    label={"Preview " + file.originalName}
                    onClick={() => setPreviewFile(file)}
                  >
                    <Eye className="size-4" />
                  </IconButton>
                  {!file.source ||
                  file.source.type === "direct_message" ||
                  file.source.type === "team_message" ? (
                    <button
                      className="inline-flex size-10 shrink-0 items-center justify-center rounded-ui bg-danger-surface text-danger transition hover:bg-danger/10 disabled:opacity-30"
                      disabled={deletingId !== null}
                      onClick={() => handleDelete(file.id)}
                      aria-label={`Remove ${file.originalName}`}
                      data-tooltip="Remove attachment"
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
                </div>
              </DataTableCell>
            </DataTableRow>
          );
        })}
      </DataTable>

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
