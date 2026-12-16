"use client";
import { IconButton } from "@/components/ui/icon-button";
import { Monitor } from "lucide-react";
import {
  hasTableFilters,
  TableToolbar,
  TablePagination,
  defaultTableQuery,
} from "@/components/ui/table-controls";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/providers/session-provider";
import { useCursorList } from "@/lib/hooks/use-cursor-list";

import { employeeSessions, mutateCompany } from "../api/company.api";
import { companyDate } from "../helpers/company-display.helper";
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

export function CompanyEmployeeSessions({
  initialEmployee,
  role,
}: {
  initialEmployee?: CompanyEmployee;
  role: CompanyAdminRole;
}) {
  const { getRequestToken, sessionVersion, currentUser } = useSession();
  const [employee, setEmployee] = useState<CompanyEmployee | null>(
    initialEmployee ?? null,
  );
  const [employeeQuery, setEmployeeQuery] = useState(defaultTableQuery);
  const [finding, setFinding] = useState(!initialEmployee);
  const [query, setQuery] = useState(defaultTableQuery);
  const [revoking, setRevoking] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const directory = useCompanyEmployees(employeeQuery, attempt);
  const list = useCursorList(
    JSON.stringify([sessionVersion, employee?.id, query, attempt]),
    async (cursor, signal) => {
      if (!employee) return { items: [], nextCursor: null };
      const page = await employeeSessions(
        getRequestToken(),
        signal,
        employee.id,
        cursor,
        query.q,
        query.limit,
        query.sortBy,
        query.sortOrder,
      );
      return { items: page.sessions, nextCursor: page.nextCursor };
    },
    (item) => item.id,
  );
  const selectedCurrent =
    directory.employees.find((row) => row.id === employee?.id) ?? employee;
  const canRevoke =
    selectedCurrent &&
    (selectedCurrent.id === currentUser.id ||
      (selectedCurrent.companyRole !== "COMPANY_OWNER" &&
        (role === "COMPANY_OWNER" ||
          selectedCurrent.companyRole === "COMPANY_MEMBER")));
  function choose(next: CompanyEmployee) {
    setEmployee(next);
    setQuery(defaultTableQuery);
    setRevoking(false);
    setNotice(null);
    setFinding(false);
  }
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="workspace-title">Employee sessions</h2>
          <p className="workspace-description">
            Select an employee and review their active devices. Load more to
            review additional active devices.
          </p>
        </div>
      </header>
      <TableToolbar
        refreshing={directory.busy}
        onRefresh={() => setAttempt((value) => value + 1)}
        label="Employees"
        value={employeeQuery}
        onChange={(value) => {
          setEmployeeQuery(value);
          setFinding(true);
        }}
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
        ]}
      />
      {finding && (
        <div className="space-y-3">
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
                key: employeeQuery.sortBy,
                direction: employeeQuery.sortOrder,
                columns: { Employee: "name" },
                onChange: (sortBy, sortOrder) =>
                  setEmployeeQuery((value) => ({
                    ...value,
                    sortBy,
                    sortOrder,
                  })),
              }}
              label="Choose employee for sessions"
              columns={["Employee", "Company role", "Status", "Actions"]}
            >
              {directory.employees.map((row) => (
                <CompanyRow key={row.id}>
                  <CompanyCell label="Employee" primary>
                    <CompanyIdentity name={row.name} email={row.email} />
                  </CompanyCell>
                  <CompanyCell label="Company role">
                    <CompanyBadge value={row.companyRole} />
                  </CompanyCell>
                  <CompanyCell label="Status">
                    <CompanyBadge value={row.status} />
                  </CompanyCell>
                  <CompanyCell label="Actions">
                    <IconButton
                      label={"View sessions for " + row.name}
                      onClick={() => choose(row)}
                    >
                      <Monitor aria-hidden="true" className="size-4" />
                    </IconButton>
                  </CompanyCell>
                </CompanyRow>
              ))}
            </CompanyTable>
          )}
          {!directory.busy &&
            !directory.error &&
            !directory.employees.length && (
              <CompanyEmpty filtered={hasTableFilters(employeeQuery)}>
                No employees to display.
              </CompanyEmpty>
            )}
          <div className="flex gap-2">
            <TablePagination
              count={directory.employees.length}
              hasMore={!!directory.nextCursor}
              loading={directory.busy}
              error={directory.error}
              onRetry={() => void directory.reload()}
              onLoadMore={() => void directory.more()}
            />
            {employee && (
              <Button onClick={() => setFinding(false)}>
                Close employee results
              </Button>
            )}
          </div>
        </div>
      )}
      {notice && (
        <p role="status" className="company-notice">
          {notice}
        </p>
      )}
      {employee ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-ui border border-border bg-surface p-4">
            <CompanyIdentity name={employee.name} email={employee.email} />
            {canRevoke && (
              <Button
                variant="danger"
                disabled={list.loading || !!list.error || revoking}
                onClick={() => setRevoking(true)}
              >
                Sign out all devices
              </Button>
            )}
          </div>
          <TableToolbar
            onRefresh={() => void list.reload()}
            refreshing={list.loading || revoking}
            key={employee.id}
            label="Sessions"
            value={query}
            onChange={setQuery}
            sorts={[
              { value: "createdAt", label: "Signed in" },
              { value: "deviceName", label: "Device" },
              { value: "expiresAt", label: "Expires" },
            ]}
          />
          {list.error && (
            <p role="alert" className="text-sm text-danger">
              {list.error}
            </p>
          )}
          {list.loading && (
            <p role="status" className="text-sm text-muted">
              Loading active sessions…
            </p>
          )}
          {!!list.items.length && (
            <CompanyTable
              sort={{
                key: query.sortBy,
                direction: query.sortOrder,
                columns: {
                  Device: "deviceName",
                  "Signed in": "createdAt",
                  Expires: "expiresAt",
                },
                onChange: (sortBy, sortOrder) =>
                  setQuery((value) => ({ ...value, sortBy, sortOrder })),
              }}
              label={employee.name + " active sessions"}
              columns={["Device", "Network address", "Signed in", "Expires"]}
            >
              {list.items.map((device) => (
                <CompanyRow key={device.id}>
                  <CompanyCell label="Device" primary>
                    <span className="font-semibold">
                      {device.deviceName ?? "Unrecognized device"}
                    </span>
                  </CompanyCell>
                  <CompanyCell label="Network address">
                    {device.ipAddress ?? "Not available"}
                  </CompanyCell>
                  <CompanyCell label="Signed in">
                    <time dateTime={device.createdAt}>
                      {companyDate(device.createdAt)}
                    </time>
                  </CompanyCell>
                  <CompanyCell label="Expires">
                    <time dateTime={device.expiresAt}>
                      {companyDate(device.expiresAt)}
                    </time>
                  </CompanyCell>
                </CompanyRow>
              ))}
            </CompanyTable>
          )}
          {!list.loading && !list.error && !list.items.length && (
            <CompanyEmpty>
              {query.q
                ? "No active sessions match these filters."
                : "This employee has no active sessions."}
            </CompanyEmpty>
          )}
          <TablePagination
            count={list.items.length}
            hasMore={!!list.nextCursor}
            loading={list.loading}
            error={list.error}
            onRetry={() => void list.reload()}
            onLoadMore={() => void list.more()}
          />
        </>
      ) : (
        !finding && (
          <CompanyEmpty>
            Search for an employee to review their active sessions.
          </CompanyEmpty>
        )
      )}
      {revoking && employee && (
        <CompanyActionDialog
          title="Sign out all devices"
          description={
            employee.name +
            " · " +
            employee.email +
            ". All existing sessions and recovery links will be revoked, including devices outside the current filter."
          }
          submitLabel="Sign out devices"
          sensitive
          danger
          onClose={() => setRevoking(false)}
          onCompleted={(message) => {
            setNotice(message);
            setAttempt((value) => value + 1);
          }}
          submit={(data, signal) =>
            mutateCompany(
              getRequestToken(),
              signal,
              "/employees/" + employee.id + "/sessions/revoke",
              "POST",
              { currentPassword: String(data.get("currentPassword")) },
            )
          }
        />
      )}
    </section>
  );
}
