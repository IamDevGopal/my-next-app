"use client";
import { Crown, Pencil } from "lucide-react";
import {
  hasTableFilters,
  defaultTableQuery,
  TableToolbar,
  TablePagination,
} from "@/components/ui/table-controls";

import { OwnerLabel } from "@/components/ui/owner-label";

import { useState } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { Select } from "@/components/ui/select";
import { useSession } from "@/features/auth/providers/session-provider";
import { mutateCompany } from "../api/company.api";
import { useCompanyEmployees } from "../hooks/use-company-employees";
import type { CompanyEmployee } from "../types/company.type";
import { CompanyActionDialog } from "./company-action-dialog";
import {
  CompanyBadge,
  CompanyCell,
  CompanyEmpty,
  CompanyIdentity,
  CompanyRow,
  CompanyTable,
} from "./company-table";

export function CompanyAuthority({
  onChanged,
}: {
  onChanged: (message: string) => void;
}) {
  const { getRequestToken, currentUser } = useSession();
  const [query, setQuery] = useState(defaultTableQuery);
  const [attempt, setAttempt] = useState(0);
  const [action, setAction] = useState<{
    kind: "role" | "transfer";
    employee: CompanyEmployee;
  } | null>(null);
  const [role, setRole] = useState("COMPANY_MEMBER");
  const directory = useCompanyEmployees(query, attempt);
  return (
    <section className="space-y-4">
      <header>
        <h2 className="workspace-title">Ownership & roles</h2>
        <p className="workspace-description">
          Company roles control company administration: the owner manages
          authority, administrators manage company operations, and employees
          collaborate through assigned workspaces. Workspace roles remain
          separate.
        </p>
      </header>
      <TableToolbar
        refreshing={directory.busy}
        onRefresh={() => setAttempt((value) => value + 1)}
        label="Employees"
        value={query}
        onChange={setQuery}
        sorts={[
          { value: "createdAt", label: "Joined" },
          { value: "name", label: "Name" },
        ]}
        filters={[
          {
            key: "role",
            label: "Company role",
            options: [
              { value: "COMPANY_OWNER", label: "Owner" },
              { value: "COMPANY_ADMIN", label: "Administrator" },
              { value: "COMPANY_MEMBER", label: "Employee" },
            ],
          },
          {
            key: "status",
            label: "Account status",
            options: [
              { value: "ACTIVE", label: "Active" },
              { value: "PENDING", label: "Pending" },
              { value: "SUSPENDED", label: "Suspended" },
              { value: "DISABLED", label: "Disabled" },
            ],
          },
        ]}
      />

      {directory.error && (
        <p role="alert" className="text-sm text-danger">
          {directory.error}
        </p>
      )}
      {directory.busy && (
        <p role="status" className="text-sm text-muted">
          Loading company roles…
        </p>
      )}
      {!!directory.employees.length && (
        <CompanyTable
          sort={{
            key: query.sortBy,
            direction: query.sortOrder,
            columns: { Employee: "name" },
            onChange: (sortBy, sortOrder) =>
              setQuery((value) => ({ ...value, sortBy, sortOrder })),
          }}
          label="Company ownership and roles"
          columns={["Employee", "Company role", "Account status", "Actions"]}
        >
          {directory.employees.map((employee) => (
            <CompanyRow key={employee.id}>
              <CompanyCell label="Employee" primary>
                <CompanyIdentity name={employee.name} email={employee.email} />
              </CompanyCell>
              <CompanyCell label="Company role">
                <CompanyBadge value={employee.companyRole} />
              </CompanyCell>
              <CompanyCell label="Account status">
                <CompanyBadge value={employee.status} />
              </CompanyCell>
              <CompanyCell label="Actions">
                {employee.companyRole === "COMPANY_OWNER" ? (
                  <span className="text-xs text-muted">
                    <OwnerLabel>Current company owner</OwnerLabel>
                  </span>
                ) : (
                  <div className="company-row-actions">
                    <IconButton
                      label={"Edit company role for " + employee.name}
                      onClick={() => {
                        setRole(employee.companyRole);
                        setAction({ kind: "role", employee });
                      }}
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                    </IconButton>
                    <IconButton
                      label={"Transfer company ownership to " + employee.name}
                      disabled={
                        employee.id === currentUser.id ||
                        employee.status !== "ACTIVE" ||
                        !employee.isEmailVerified
                      }
                      onClick={() => setAction({ kind: "transfer", employee })}
                    >
                      <Crown aria-hidden="true" className="size-4" />
                    </IconButton>
                  </div>
                )}
              </CompanyCell>
            </CompanyRow>
          ))}
        </CompanyTable>
      )}
      {!directory.busy && !directory.error && !directory.employees.length && (
        <CompanyEmpty filtered={hasTableFilters(query)}>
          No employees to display.
        </CompanyEmpty>
      )}
      <TablePagination
        count={directory.employees.length}
        hasMore={Boolean(directory.nextCursor)}
        loading={directory.busy}
        onRetry={() => void directory.reload()}
        onLoadMore={() => void directory.more()}
        error={directory.error}
      />
      {action && (
        <CompanyActionDialog
          key={action.kind + action.employee.id}
          title={
            action.kind === "role"
              ? "Change company role"
              : "Transfer company ownership"
          }
          description={
            action.employee.name +
            " · " +
            action.employee.email +
            (action.kind === "transfer"
              ? ". This employee becomes the company owner. Your company role changes to administrator; workspace roles remain unchanged."
              : ". Company administration and workspace content access remain separate.")
          }
          submitLabel={
            action.kind === "role" ? "Save company role" : "Transfer ownership"
          }
          sensitive
          danger={action.kind === "transfer"}
          onClose={() => setAction(null)}
          onCompleted={(message) => {
            setAttempt((value) => value + 1);
            onChanged(message);
          }}
          submit={(data, signal) =>
            mutateCompany(
              getRequestToken(),
              signal,
              action.kind === "transfer"
                ? "/ownership"
                : "/employees/" + action.employee.id + "/role",
              action.kind === "transfer" ? "POST" : "PATCH",
              {
                currentPassword: String(data.get("currentPassword")),
                ...(action.kind === "transfer"
                  ? { userId: action.employee.id }
                  : { role }),
              },
            )
          }
        >
          {action.kind === "role" && (
            <Select
              label="Company role"
              value={role}
              onChange={setRole}
              options={[
                { value: "COMPANY_MEMBER", label: "Employee" },
                { value: "COMPANY_ADMIN", label: "Company administrator" },
              ]}
            />
          )}
        </CompanyActionDialog>
      )}
    </section>
  );
}
