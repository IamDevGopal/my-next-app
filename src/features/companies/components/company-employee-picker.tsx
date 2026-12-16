"use client";

import { SearchButton } from "@/components/ui/search-button";
import { useId, useState } from "react";
import { TablePagination } from "@/components/ui/table-controls";
import { useCompanyEmployees } from "../hooks/use-company-employees";
import type { CompanyEmployee } from "../types/company.type";

export function CompanyEmployeePicker({
  value,
  onChange,
  activeOnly = false,
  excludeIds = [],
}: {
  value: CompanyEmployee | null;
  onChange: (employee: CompanyEmployee) => void;
  activeOnly?: boolean;
  excludeIds?: string[];
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const directory = useCompanyEmployees(query);
  const candidates = directory.employees.filter(
    (employee) =>
      !excludeIds.includes(employee.id) &&
      (!activeOnly ||
        (employee.status === "ACTIVE" && employee.isEmailVerified)),
  );
  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium" htmlFor={id}>
        Find an employee
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type="search"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={100}
          placeholder="Name or email"
          className="workspace-field search-field min-w-0 flex-1"
        />
        <SearchButton
          type="button"
          label="Search employees"
          onClick={() => setQuery(draft.trim())}
        />
      </div>
      {value && (
        <p className="rounded-ui bg-primary-soft p-3 text-sm leading-6 text-primary">
          Selected: <strong>{value.name}</strong>
          <span className="block break-words text-xs">{value.email}</span>
        </p>
      )}
      {directory.error && (
        <p role="alert" className="text-sm text-danger">
          {directory.error}
        </p>
      )}
      <div className="max-h-64 overflow-y-auto rounded-ui border border-border">
        {candidates.map((employee) => (
          <label
            key={employee.id}
            className="flex cursor-pointer items-center gap-3 border-b border-border p-3 last:border-0 hover:bg-surface-muted"
          >
            <input
              type="radio"
              name={id + "-employee"}
              checked={value?.id === employee.id}
              onChange={() => onChange(employee)}
              className="accent-primary"
            />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{employee.name}</span>
              <span className="block break-words text-xs leading-5 text-muted">
                {employee.email}
              </span>
            </span>
          </label>
        ))}
        {!directory.busy && !directory.error && !candidates.length && (
          <p className="p-4 text-sm text-muted">
            No eligible employees on this page. Refine the search or load more
            results.
          </p>
        )}
        {directory.busy && (
          <p role="status" className="p-4 text-sm text-muted">
            Loading employees…
          </p>
        )}
      </div>
      <TablePagination
        count={directory.employees.length}
        hasMore={!!directory.nextCursor}
        loading={directory.busy}
        error={directory.error}
        onLoadMore={() => void directory.more()}
        onRetry={() => void directory.reload()}
      />
    </div>
  );
}
