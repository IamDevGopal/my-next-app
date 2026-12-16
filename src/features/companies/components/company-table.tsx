import { OwnerLabel } from "@/components/ui/owner-label";
import { EmptyState } from "@/components/ui/empty-state";
import type { ComponentProps, ReactNode } from "react";
import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";
import { companyLabel } from "../helpers/company-display.helper";

export { DataTableCell as CompanyCell, DataTableRow as CompanyRow };

export function CompanyTable({
  label,
  columns,
  children,
  sort,
}: {
  label: string;
  columns: string[];
  children: ReactNode;
  sort?: ComponentProps<typeof DataTable>["sort"];
}) {
  return (
    <DataTable
      label={label}
      columns={columns}
      sort={sort}
      className="company-records"
    >
      {children}
    </DataTable>
  );
}
export function CompanyBadge({
  value,
  label,
}: {
  value: string;
  label?: string;
}) {
  const isOwner = value === "COMPANY_OWNER" || value === "WORKSPACE_OWNER";
  const tone =
    value === "ACTIVE" || value === "VERIFIED"
      ? "border-success/20 bg-success-surface text-success"
      : value === "PENDING" || value === "SUSPENDED"
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-border bg-surface-muted text-muted";
  return (
    <span
      className={
        "inline-flex rounded-ui border px-2.5 py-1 text-xs font-medium " + tone
      }
    >
      {isOwner ? (
        <OwnerLabel>{label ?? companyLabel(value)}</OwnerLabel>
      ) : (
        (label ?? companyLabel(value))
      )}
    </span>
  );
}
export function CompanyIdentity({
  name,
  email,
  isOwner = false,
}: {
  name: string;
  email?: string;
  isOwner?: boolean;
}) {
  return (
    <div className="min-w-40">
      <p className="break-words font-semibold leading-5">
        {isOwner ? <OwnerLabel>{name}</OwnerLabel> : name}
      </p>
      {email && (
        <p className="mt-1 break-words text-xs leading-5 text-muted [overflow-wrap:anywhere]">
          {email}
        </p>
      )}
    </div>
  );
}
export function CompanyEmpty({
  children,
  filtered = false,
}: {
  children: ReactNode;
  filtered?: boolean;
}) {
  return (
    <EmptyState
      filtered={filtered}
      title={typeof children === "string" ? children : "No records to display"}
      description={typeof children === "string" ? undefined : children}
    />
  );
}
