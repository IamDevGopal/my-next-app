import type { ComponentPropsWithoutRef, ReactNode } from "react";

export function DataTable({
  label,
  columns,
  children,
  className = "",
}: {
  label: string;
  columns: readonly string[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`data-table-container ${className}`}>
      <table className="data-table" role="table">
        <caption className="sr-only">{label}</caption>
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((column) => (
              <th key={column} scope="col" role="columnheader">
                {column}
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
