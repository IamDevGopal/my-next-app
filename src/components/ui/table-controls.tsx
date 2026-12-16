"use client";

import {
  ArrowDown,
  ArrowUp,
  Loader2,
  RefreshCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useId, useState } from "react";
import { Button } from "./button";
import { IconButton } from "./icon-button";
import { Select } from "./select";
import { SearchButton } from "./search-button";

export interface TableQuery {
  q: string;
  sortBy: string;
  sortOrder: "asc" | "desc";
  limit: number;
  filters: Record<string, string>;
}

export const defaultTableQuery: TableQuery = {
  q: "",
  sortBy: "createdAt",
  sortOrder: "desc",
  limit: 20,
  filters: {},
};

export interface TableFilter {
  key: string;
  label: string;
  allLabel?: string;
  options: readonly { value: string; label: string }[];
}

export const hasTableFilters = (query: TableQuery) =>
  Boolean(query.q || Object.values(query.filters).some(Boolean));

export function TableToolbar({
  label,
  value,
  onChange,
  sorts,
  filters = [],
  search = true,
  paginated = true,
  onRefresh,
  refreshing = false,
}: {
  label: string;
  value: TableQuery;
  onChange: (value: TableQuery) => void;
  sorts: readonly { value: string; label: string }[];
  filters?: readonly TableFilter[];
  search?: boolean;
  paginated?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  const id = useId();
  const [draft, setDraft] = useState(value.q);
  const [appliedSearch, setAppliedSearch] = useState(value.q);
  const [expanded, setExpanded] = useState(false);
  /* External resets must also clear the pending search input. */
  if (appliedSearch !== value.q) {
    setAppliedSearch(value.q);
    setDraft(value.q);
  }
  return (
    <form
      aria-label={label + " controls"}
      className="table-toolbar"
      onSubmit={(event) => {
        event.preventDefault();
        onChange({ ...value, q: draft.trim() });
      }}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {search && (
          <div className="min-w-40 flex-1">
            <label htmlFor={id + "-search"} className="sr-only">
              Search {label.toLowerCase()}
            </label>
            <div className="flex gap-1">
              <input
                id={id + "-search"}
                type="search"
                maxLength={100}
                className="workspace-field search-field min-w-0 flex-1"
                placeholder={"Search " + label.toLowerCase()}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
              />
              <SearchButton label={"Search " + label.toLowerCase()} />
            </div>
          </div>
        )}
        {(filters.length > 0 || sorts.length > 0 || paginated) && (
          <IconButton
            label={
              expanded ? "Hide filters and sorting" : "Show filters and sorting"
            }
            className="relative"
            aria-expanded={expanded}
            aria-controls={id + "-options"}
            onClick={() => setExpanded(!expanded)}
          >
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            {Object.values(value.filters).filter(Boolean).length > 0 && (
              <span className="absolute -right-1 -top-1 rounded-full bg-primary px-1.5 text-[10px] leading-4 text-on-primary">
                {Object.values(value.filters).filter(Boolean).length}
              </span>
            )}
          </IconButton>
        )}
        {(hasTableFilters(value) || draft) && (
          <IconButton
            label="Clear search and filters"
            onClick={() => {
              setDraft("");
              onChange({ ...value, q: "", filters: {} });
            }}
          >
            <X aria-hidden="true" className="size-4" />
          </IconButton>
        )}
        {onRefresh && (
          <IconButton
            label={"Refresh " + label.toLowerCase()}
            disabled={refreshing}
            onClick={onRefresh}
          >
            <RefreshCcw
              aria-hidden="true"
              className={"size-4 " + (refreshing ? "animate-spin" : "")}
            />
          </IconButton>
        )}
      </div>
      <div id={id + "-options"} hidden={!expanded}>
        <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-border pt-3">
          {filters.map((filter) => (
            <Select
              key={filter.key}
              label={filter.label}
              size="compact"
              className="table-control"
              value={value.filters[filter.key] ?? ""}
              options={[
                { value: "", label: filter.allLabel ?? "All" },
                ...filter.options,
              ]}
              onChange={(selected) =>
                onChange({
                  ...value,
                  filters: { ...value.filters, [filter.key]: selected },
                })
              }
            />
          ))}
          {sorts.length > 0 && (
            <Select
              label="Sort by"
              size="compact"
              className="table-control"
              value={value.sortBy}
              options={sorts}
              onChange={(sortBy) => onChange({ ...value, sortBy })}
            />
          )}
          {sorts.length > 0 && (
            <IconButton
              label={
                value.sortOrder === "asc" ? "Sort descending" : "Sort ascending"
              }
              onClick={() =>
                onChange({
                  ...value,
                  sortOrder: value.sortOrder === "asc" ? "desc" : "asc",
                })
              }
            >
              {value.sortOrder === "asc" ? (
                <ArrowUp aria-hidden="true" className="size-4" />
              ) : (
                <ArrowDown aria-hidden="true" className="size-4" />
              )}
            </IconButton>
          )}
          {paginated && (
            <Select
              label="Batch size"
              size="compact"
              className="table-control"
              value={String(value.limit)}
              options={[10, 20, 50].map((limit) => ({
                value: String(limit),
                label: String(limit),
              }))}
              onChange={(limit) => onChange({ ...value, limit: Number(limit) })}
            />
          )}
        </div>
      </div>
      {(value.q || Object.values(value.filters).some(Boolean)) && (
        <p role="status" className="mt-2 break-words text-xs text-muted">
          Filtered results{value.q ? ` for “${value.q}”` : ""}
          {filters
            .filter((filter) => value.filters[filter.key])
            .map(
              (filter) =>
                ` · ${filter.label}: ${filter.options.find((option) => option.value === value.filters[filter.key])?.label ?? value.filters[filter.key]}`,
            )
            .join("")}
        </p>
      )}
    </form>
  );
}

export function TablePagination({
  count,
  hasMore,
  loading,
  onLoadMore,
  error,
  onRetry,
}: {
  count: number;
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void;
  error?: string | null;
  onRetry?: () => void;
}) {
  return (
    <div className="table-footer">
      <p role="status" className="text-xs text-muted">
        {count} record{count === 1 ? "" : "s"} loaded
        {!loading && !error && !hasMore && count > 0 ? " · End of results" : ""}
      </p>
      {error && !hasMore && onRetry && (
        <Button disabled={loading} onClick={onRetry}>
          Retry loading
        </Button>
      )}
      {hasMore && (
        <Button disabled={loading} onClick={onLoadMore}>
          {loading && (
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          )}
          {loading ? "Loading…" : error ? "Retry loading more" : "Load more"}
        </Button>
      )}
    </div>
  );
}
