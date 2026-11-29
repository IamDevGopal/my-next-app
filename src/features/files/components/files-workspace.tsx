"use client";

import { FileText, FolderOpen, RefreshCcw, Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { listFiles } from "../api/files.api";
import type { FileRecord } from "../types/files.type";
import { FileBrowser } from "./file-browser";

interface FilesWorkspaceProps {
  accessToken: string;
}

type LoadStatus = "loading" | "ready" | "error";
const FILES_PAGE_SIZE = 20;

export function FilesWorkspace({ accessToken }: FilesWorkspaceProps) {
  const [query, setQuery] = useState("");
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(FILES_PAGE_SIZE);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadedForToken, setLoadedForToken] = useState<string | null>(null);
  const requestId = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  const latestWorkspace = useRef<{
    page: number;
    files: FileRecord[];
    loadFiles: () => Promise<void>;
  } | null>(null);

  const loadFiles = useCallback(async () => {
    const currentRequest = ++requestId.current;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setError(null);
    setStatus("loading");
    try {
      const response = await listFiles(
        accessToken,
        { page, limit: FILES_PAGE_SIZE },
        controller.signal,
      );
      if (currentRequest !== requestId.current) return;
      setFiles(response.data.files);
      setTotal(response.data.total);
      setPage(response.data.page);
      setLimit(response.data.limit);
      setLoadedForToken(accessToken);
      setStatus("ready");
    } catch (err) {
      if (currentRequest !== requestId.current) return;
      setError(getErrorMessage(err));
      setStatus("error");
    }
  }, [accessToken, page]);

  useEffect(() => {
    latestWorkspace.current = { page, files, loadFiles };
    return () => {
      latestWorkspace.current = null;
    };
  }, [page, files, loadFiles]);

  useEffect(() => {
    void loadFiles();
    return () => {
      requestId.current += 1;
      controllerRef.current?.abort();
    };
  }, [loadFiles]);

  async function handleRefresh() {
    setIsRefreshing(true);
    try {
      await loadFiles();
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleFileDeleted(fileId: string) {
    const current = latestWorkspace.current;
    if (!current) return;
    requestId.current += 1;
    controllerRef.current?.abort();
    setFiles((previous) => previous.filter((file) => file.id !== fileId));
    setTotal((previous) => Math.max(0, previous - 1));
    if (
      current.files.length === 1 &&
      current.files[0].id === fileId &&
      current.page > 1
    )
      setPage(current.page - 1);
    else await current.loadFiles();
  }

  const visibleFiles = files.filter((file) =>
    file.originalName.toLowerCase().includes(query.trim().toLowerCase()),
  );
  useEffect(() => {
    setQuery("");
  }, [page]);

  return (
    <section className="workspace-panel min-w-0 overflow-hidden">
      <div className="border-b border-border px-3 py-3 sm:px-5 sm:py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-primary">
              <FileText className="size-4" />
              Files
            </div>
            <h2 className="mt-1 text-xl font-semibold text-foreground">
              My files
            </h2>
            <p className="mt-1 text-sm text-muted">
              Browse files you have attached to tasks, comments, and chat
              messages.
            </p>
          </div>
          <button
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-300 bg-surface px-4 text-sm font-semibold text-slate-700 transition hover:bg-surface-muted disabled:opacity-60"
            disabled={isRefreshing || status === "loading"}
            onClick={handleRefresh}
            type="button"
          >
            <RefreshCcw
              className={`size-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Error */}
      {error ? (
        <div className="px-3 py-3 sm:px-5">
          <div
            role="alert"
            className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
          >
            {error}
          </div>
        </div>
      ) : null}

      <div className="px-3 py-4 sm:px-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          <FolderOpen className="size-3" />
          Attachment library · {total} files
        </div>
        <label className="relative mt-5 block max-w-md">
          <span className="sr-only">Search files on this page</span>
          <Search
            aria-hidden="true"
            className="absolute left-3.5 top-3.5 size-4 text-slate-400"
          />
          <input
            className="workspace-field pl-10"
            type="search"
            placeholder="Search files on this page…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="mt-5">
          {status === "error" ? (
            <div className="flex flex-col items-center gap-3 py-10 text-sm text-muted">
              <p>Files could not be loaded.</p>
              <button
                className="rounded-md border border-slate-300 px-3 py-2 font-medium hover:bg-surface-muted"
                onClick={handleRefresh}
                type="button"
              >
                Try again
              </button>
            </div>
          ) : (
            <FileBrowser
              key={page}
              accessToken={accessToken}
              files={loadedForToken === accessToken ? visibleFiles : []}
              loading={status === "loading" || loadedForToken !== accessToken}
              onFileDeleted={handleFileDeleted}
              onRefresh={async () => {
                await latestWorkspace.current?.loadFiles();
              }}
            />
          )}
        </div>
        {total > limit ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
            <span>
              Page {page} of {Math.ceil(total / limit)}
            </span>
            <div className="flex gap-2">
              <button
                className="rounded-md border border-slate-300 px-3 py-2 font-medium disabled:opacity-50"
                disabled={page <= 1 || status === "loading"}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                type="button"
              >
                Previous
              </button>
              <button
                className="rounded-md border border-slate-300 px-3 py-2 font-medium disabled:opacity-50"
                disabled={
                  page >= Math.ceil(total / limit) || status === "loading"
                }
                onClick={() => setPage((current) => current + 1)}
                type="button"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
