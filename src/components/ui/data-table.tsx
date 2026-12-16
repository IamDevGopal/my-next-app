"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

export function DataTable({
  label,
  columns,
  children,
  className = "",
  sort,
}: {
  label: string;
  columns: readonly string[];
  children: ReactNode;
  className?: string;
  sort?: {
    key: string;
    direction: "asc" | "desc";
    columns: Record<string, string>;
    onChange: (key: string, direction: "asc" | "desc") => void;
  };
}) {
  return (
    <div
      className={`data-table-container ${className}`}
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <table className="data-table" role="table">
        <caption className="sr-only">{label}</caption>
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((column) => (
              <th
                key={column}
                scope="col"
                role="columnheader"
                aria-sort={
                  sort?.columns[column] === sort?.key && sort
                    ? sort.direction === "asc"
                      ? "ascending"
                      : "descending"
                    : undefined
                }
              >
                {sort?.columns[column] ? (
                  <button
                    type="button"
                    className="inline-flex min-h-8 items-center gap-2 text-left  uppercase"
                    onClick={() =>
                      sort.onChange(
                        sort.columns[column],
                        sort.key === sort.columns[column] &&
                          sort.direction === "asc"
                          ? "desc"
                          : "asc",
                      )
                    }
                  >
                    {column}
                    {sort.key !== sort.columns[column] ? (
                      <ArrowUpDown aria-hidden="true" className="size-3.5" />
                    ) : sort.direction === "asc" ? (
                      <ArrowUp aria-hidden="true" className="size-3.5" />
                    ) : (
                      <ArrowDown aria-hidden="true" className="size-3.5" />
                    )}
                  </button>
                ) : (
                  column
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">{children}</tbody>
      </table>
    </div>
  );
}

export function DataTableRow({
  className = "",
  ...props
}: ComponentPropsWithoutRef<"tr">) {
  return <tr role="row" className={`data-table-row ${className}`} {...props} />;
}

export function DataTableCell({
  label,
  primary = false,
  wide = false,
  children,
  className = "",
}: {
  label: string;
  primary?: boolean;
  wide?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const Cell = primary ? "th" : "td";
  return (
    <Cell
      role={primary ? "rowheader" : "cell"}
      scope={primary ? "row" : undefined}
      className={`data-table-cell ${primary ? "data-table-primary" : ""} ${wide ? "data-table-wide" : ""} ${className}`}
    >
      <span aria-hidden="true" className="data-table-cell-label">
        {label}
      </span>
      <div className="min-w-0 [overflow-wrap:anywhere]">{children}</div>
    </Cell>
  );
}
