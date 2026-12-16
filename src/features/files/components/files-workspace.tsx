"use client";

import { useState } from "react";
import {
  defaultTableQuery,
  hasTableFilters,
  TableToolbar,
  TablePagination,
} from "@/components/ui/table-controls";
import { useCursorList } from "@/lib/hooks/use-cursor-list";
import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";
import { listFiles } from "../api/files.api";
import { FileBrowser } from "./file-browser";

export function FilesWorkspace({ accessToken }: { accessToken: string }) {
  const workspace = useWorkspace();
  const [query, setQuery] = useState(defaultTableQuery);
  const scope = JSON.stringify([accessToken, workspace.id, query]);
  const list = useCursorList(
    scope,
    async (cursor, signal) => {
      const response = await listFiles(
        accessToken,
        {
          cursor,
          limit: query.limit,
          q: query.q,
          category: query.filters.category,
          sortBy: query.sortBy,
          sortOrder: query.sortOrder,
        },
        signal,
      );
      return {
        items: response.data.files,
        nextCursor: response.data.pageInfo.nextCursor,
      };
    },
    (file) => file.id,
  );
  return (
    <section className="workspace-panel min-w-0 space-y-4 p-4 sm:p-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="workspace-title">Files</h2>
          <p className="workspace-description">
            Browse files you have attached to tasks, comments and conversations.
          </p>
        </div>
      </header>
      <TableToolbar
        refreshing={list.loading}
        onRefresh={() => void list.reload()}
        label="Files"
        value={query}
        onChange={setQuery}
        sorts={[
          { value: "createdAt", label: "Added" },
          { value: "originalName", label: "Name" },
          { value: "sizeBytes", label: "Size" },
        ]}
        filters={[
          {
            key: "category",
            label: "File type",
            options: [
              { value: "image", label: "Images" },
              { value: "document", label: "Documents" },
              { value: "other", label: "Other" },
            ],
          },
        ]}
      />
      {list.error && (
        <div role="alert" className="text-sm text-danger">
          {list.error}
        </div>
      )}
      {!list.error || list.items.length > 0 ? (
        <FileBrowser
          filtered={hasTableFilters(query)}
          key={scope}
          accessToken={accessToken}
          files={list.items}
          loading={list.loading && !list.items.length}
          onFileDeleted={() => list.reload()}
          onRefresh={list.reload}
          sort={{
            key: query.sortBy,
            direction: query.sortOrder,
            columns: {
              "File name & context": "originalName",
              Size: "sizeBytes",
              Added: "createdAt",
            },
            onChange: (sortBy, sortOrder) =>
              setQuery((current) => ({ ...current, sortBy, sortOrder })),
          }}
        />
      ) : null}
      <TablePagination
        count={list.items.length}
        hasMore={Boolean(list.nextCursor)}
        loading={list.loading}
        onRetry={() => void list.reload()}
        onLoadMore={() => void list.more()}
        error={list.error}
      />
    </section>
  );
}
