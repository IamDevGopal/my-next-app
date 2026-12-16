"use client";
import {
  hasTableFilters,
  defaultTableQuery,
  TableToolbar,
  TablePagination,
} from "@/components/ui/table-controls";
import { IconButton } from "@/components/ui/icon-button";
import {
  Monitor,
  MailPlus,
  UserRoundX,
  UserRoundCheck,
  Plus,
} from "lucide-react";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/providers/session-provider";
import { mutateCompany } from "../api/company.api";
import { useCompanyEmployees } from "../hooks/use-company-employees";
import type { CompanyAdminRole, CompanyEmployee } from "../types/company.type";
import { CompanyActionDialog } from "./company-action-dialog";
import {
  CompanyBadge,
  CompanyCell,
  CompanyEmpty,
  CompanyIdentity,
  CompanyRow,
  CompanyTable,
} from "./company-table";

type EmployeeAction = {
  kind: "activation" | "suspend" | "reactivate";
  employee: CompanyEmployee;
};
export function CompanyEmployees({
  role,
  onSessions,
}: {
  role: CompanyAdminRole;
  onSessions: (employee: CompanyEmployee) => void;
}) {
  const { getRequestToken, currentUser } = useSession();
  const [query, setQuery] = useState(defaultTableQuery);
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState(false);
  const [action, setAction] = useState<EmployeeAction | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const directory = useCompanyEmployees(query, attempt);
  function completed(message: string) {
    setNotice(message);
    setAttempt((value) => value + 1);
  }
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="workspace-title">Employees</h2>
          <p className="workspace-description">
            Company accounts, activation progress and access controls.
          </p>
        </div>
        <Button variant="primary" onClick={() => setAdding(true)}>
          <Plus className="size-4" />
          Add employee
        </Button>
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

      {notice && (
        <p role="status" className="company-notice">
          {notice}
        </p>
      )}
      {directory.error && (
        <p role="alert" className="text-sm text-danger">
          {directory.error}
        </p>
      )}
      {directory.busy && (
        <p role="status" className="text-sm text-muted">
          Loading employees…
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
          label="Company employees"
          columns={[
            "Employee",
            "Company role",
            "Account status",
            "Email verification",
            "Actions",
          ]}
        >
          {directory.employees.map((employee) => {
            const editable =
              employee.id !== currentUser.id &&
              employee.companyRole !== "COMPANY_OWNER" &&
              (role === "COMPANY_OWNER" ||
                employee.companyRole === "COMPANY_MEMBER");
            return (
              <CompanyRow key={employee.id}>
                <CompanyCell label="Employee" primary>
                  <CompanyIdentity
                    name={employee.name}
                    email={employee.email}
                  />
                </CompanyCell>
                <CompanyCell label="Company role">
                  <CompanyBadge value={employee.companyRole} />
                </CompanyCell>
                <CompanyCell label="Account status">
                  <CompanyBadge value={employee.status} />
                </CompanyCell>
                <CompanyCell label="Email verification">
                  <CompanyBadge
                    value={employee.isEmailVerified ? "VERIFIED" : "PENDING"}
                    label={
                      employee.isEmailVerified ? "Verified" : "Not yet verified"
                    }
                  />
                </CompanyCell>
                <CompanyCell label="Actions">
                  <div className="company-row-actions">
                    <IconButton
                      label={"View sessions for " + employee.name}
                      onClick={() => onSessions(employee)}
                    >
                      <Monitor aria-hidden="true" className="size-4" />
                    </IconButton>
                    {employee.status === "PENDING" && (
                      <IconButton
                        label={"Resend invitation to " + employee.name}
                        onClick={() =>
                          setAction({ kind: "activation", employee })
                        }
                      >
                        <MailPlus aria-hidden="true" className="size-4" />
                      </IconButton>
                    )}
                    {editable &&
                      employee.isEmailVerified &&
                      employee.status === "ACTIVE" && (
                        <IconButton
                          danger
                          label={"Suspend " + employee.name}
                          onClick={() =>
                            setAction({ kind: "suspend", employee })
                          }
                        >
                          <UserRoundX aria-hidden="true" className="size-4" />
                        </IconButton>
                      )}
                    {editable &&
                      employee.isEmailVerified &&
                      employee.status === "SUSPENDED" && (
                        <IconButton
                          label={"Reactivate " + employee.name}
                          onClick={() =>
                            setAction({ kind: "reactivate", employee })
                          }
                        >
                          <UserRoundCheck
                            aria-hidden="true"
                            className="size-4"
                          />
                        </IconButton>
                      )}
                  </div>
                </CompanyCell>
              </CompanyRow>
            );
          })}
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
      {adding && (
        <CompanyActionDialog
          title="Add employee"
          description="Invite an employee using a verified company domain. They will choose their own password through the activation email."
          submitLabel="Send invitation"
          sensitive
          onClose={() => setAdding(false)}
          onCompleted={completed}
          submit={(data, signal) =>
            mutateCompany(getRequestToken(), signal, "/employees", "POST", {
              name: String(data.get("name")),
              email: String(data.get("email")),
              currentPassword: String(data.get("currentPassword")),
            })
          }
        >
          <label className="block text-sm font-medium">
            Full name
            <input
              name="name"
              required
              maxLength={120}
              autoComplete="off"
              className="workspace-field mt-2"
            />
          </label>
          <label className="block text-sm font-medium">
            Company email
            <input
              name="email"
              type="email"
              required
              maxLength={320}
              autoComplete="off"
              className="workspace-field mt-2"
            />
          </label>
        </CompanyActionDialog>
      )}
      {action && (
        <CompanyActionDialog
          key={action.kind + action.employee.id}
          title={
            action.kind === "activation"
              ? "Resend activation invitation"
              : action.kind === "suspend"
                ? "Suspend employee access"
                : "Reactivate employee"
          }
          description={
            action.employee.name +
            " · " +
            action.employee.email +
            (action.kind === "suspend"
              ? ". Existing sessions will be signed out. Transfer any sole workspace ownership before suspending."
              : ". Confirm the account action with your current password.")
          }
          submitLabel={
            action.kind === "activation"
              ? "Resend invitation"
              : action.kind === "suspend"
                ? "Suspend access"
                : "Reactivate access"
          }
          sensitive
          danger={action.kind === "suspend"}
          onClose={() => setAction(null)}
          onCompleted={completed}
          submit={(data, signal) =>
            mutateCompany(
              getRequestToken(),
              signal,
              "/employees/" +
                action.employee.id +
                (action.kind === "activation" ? "/activation" : "/status"),
              "POST",
              {
                currentPassword: String(data.get("currentPassword")),
                ...(action.kind === "activation"
                  ? {}
                  : {
                      status:
                        action.kind === "suspend" ? "SUSPENDED" : "ACTIVE",
                    }),
              },
            )
          }
        />
      )}
    </section>
  );
}
