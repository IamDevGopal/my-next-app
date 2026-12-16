"use client";
import {
  hasTableFilters,
  defaultTableQuery,
  TableToolbar,
  TablePagination,
} from "@/components/ui/table-controls";

import { useCursorList } from "@/lib/hooks/use-cursor-list";
import { useState } from "react";
import { Pencil, Plus, UserMinus, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Select } from "@/components/ui/select";
import { useSession } from "@/features/auth/providers/session-provider";
import { ApiError } from "@/lib/http/api-error";
import { getCompanyMembers, mutateCompany } from "../api/company.api";
import type { CompanyEmployee, CompanyWorkspace } from "../types/company.type";
import { CompanyEmployeePicker } from "./company-employee-picker";
import { CompanyActionDialog } from "./company-action-dialog";
import {
  CompanyBadge,
  CompanyCell,
  CompanyEmpty,
  CompanyIdentity,
  CompanyRow,
  CompanyTable,
} from "./company-table";

type Member = Awaited<ReturnType<typeof getCompanyMembers>>["members"][number];
type Action =
  | { kind: "add" | "transfer" }
  | { kind: "edit" | "remove" | "restore"; member: Member };
export function CompanyWorkspaceMembers({
  workspace,
  archived,
  onBack,
  onChanged,
}: {
  workspace: Pick<CompanyWorkspace, "id" | "name">;
  archived: boolean;
  onBack?: () => void;
  onChanged: (accessChanged: boolean) => void;
}) {
  const { getRequestToken, sessionVersion, currentUser } = useSession();
  const [query, setQuery] = useState(defaultTableQuery);
  const [notice, setNotice] = useState<string | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [candidate, setCandidate] = useState<CompanyEmployee | null>(null);
  const [role, setRole] = useState("WORKSPACE_MEMBER");
  const list = useCursorList(
    JSON.stringify([sessionVersion, workspace.id, query]),
    async (after, signal) => {
      const page = await getCompanyMembers(
        getRequestToken(),
        signal,
        workspace.id,
        after,
        query,
      );
      return { items: page.members, nextCursor: page.nextCursor };
    },
    (member) => member.userId,
  );
  const page = { members: list.items, nextCursor: list.nextCursor };
  const busy = list.loading;
  const error = list.error;
  function open(next: Action) {
    setCandidate(null);
    setRole(next.kind === "edit" ? next.member.role : "WORKSPACE_MEMBER");
    setAction(next);
  }
  function completed(message: string) {
    setNotice(message);
    void list.reload();
    const affectedUserId =
      action && "member" in action ? action.member.userId : candidate?.id;
    onChanged(action?.kind === "transfer" || affectedUserId === currentUser.id);
  }
  return (
    <section className="space-y-4">
      {onBack && <Button onClick={onBack}>Back to workspaces</Button>}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="workspace-title">{workspace.name}</h2>
          <p className="workspace-description">
            Manage employees who can enter this workspace.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={archived || busy || Boolean(error)}
            onClick={() => open({ kind: "transfer" })}
          >
            Transfer ownership
          </Button>
          <Button
            variant="primary"
            disabled={archived || busy || Boolean(error)}
            onClick={() => open({ kind: "add" })}
          >
            <Plus aria-hidden="true" className="size-4" />
            Assign employee access
          </Button>
        </div>
      </header>
      <TableToolbar
        refreshing={busy}
        onRefresh={() => void list.reload()}
        label="Workspace members"
        value={query}
        onChange={setQuery}
        sorts={[
          { value: "createdAt", label: "Joined" },
          { value: "role", label: "Role" },
        ]}
        filters={[
          {
            key: "role",
            label: "Role",
            options: [
              { value: "WORKSPACE_OWNER", label: "Owner" },
              { value: "WORKSPACE_ADMIN", label: "Administrator" },
              { value: "WORKSPACE_MEMBER", label: "Member" },
              { value: "WORKSPACE_VIEWER", label: "Viewer" },
            ],
          },
          {
            key: "status",
            label: "Membership",
            options: [
              { value: "ACTIVE", label: "Active" },
              { value: "REMOVED", label: "Removed" },
            ],
          },
        ]}
      />
      {archived && (
        <p className="company-notice">
          Restore this workspace before changing its membership.
        </p>
      )}
      {notice && (
        <p role="status" className="company-notice">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {busy && (
        <p role="status" className="text-sm text-muted">
          Loading workspace members…
        </p>
      )}
      {!!page.members.length && (
        <CompanyTable
          sort={{
            key: query.sortBy,
            direction: query.sortOrder,
            columns: { "Workspace role": "role" },
            onChange: (sortBy, sortOrder) =>
              setQuery((value) => ({ ...value, sortBy, sortOrder })),
          }}
          label={workspace.name + " members"}
          columns={[
            "Employee",
            "Workspace role",
            "Membership",
            "Employee account",
            "Actions",
          ]}
        >
          {page.members.map((member) => (
            <CompanyRow key={member.userId}>
              <CompanyCell label="Employee" primary>
                <CompanyIdentity
                  name={member.user?.name ?? "Employee unavailable"}
                  email={member.user?.email}
                />
              </CompanyCell>
              <CompanyCell label="Workspace role">
                <CompanyBadge value={member.role} />
              </CompanyCell>
              <CompanyCell label="Membership">
                <CompanyBadge value={member.status} />
              </CompanyCell>
              <CompanyCell label="Employee account">
                {member.user ? (
                  <CompanyBadge value={member.user.status} />
                ) : (
                  "Unavailable"
                )}
              </CompanyCell>
              <CompanyCell label="Actions">
                {member.role === "WORKSPACE_OWNER" ? (
                  <span className="text-xs leading-5 text-muted">
                    Use ownership transfer to replace this owner.
                  </span>
                ) : (
                  <div className="company-row-actions">
                    <IconButton
                      label={
                        "Edit workspace role for " +
                        (member.user?.name ?? "employee")
                      }
                      disabled={archived || !member.user}
                      onClick={() => open({ kind: "edit", member })}
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                    </IconButton>
                    <IconButton
                      danger={member.status === "ACTIVE"}
                      label={
                        (member.status === "ACTIVE"
                          ? "Remove access for "
                          : "Restore access for ") +
                        (member.user?.name ?? "employee")
                      }
                      disabled={
                        archived ||
                        !member.user ||
                        (member.status === "REMOVED" &&
                          (member.user.status !== "ACTIVE" ||
                            !member.user.isEmailVerified))
                      }
                      onClick={() =>
                        open({
                          kind:
                            member.status === "ACTIVE" ? "remove" : "restore",
                          member,
                        })
                      }
                    >
                      {member.status === "ACTIVE" ? (
                        <UserMinus aria-hidden="true" className="size-4" />
                      ) : (
                        <UserPlus aria-hidden="true" className="size-4" />
                      )}
                    </IconButton>
                  </div>
                )}
              </CompanyCell>
            </CompanyRow>
          ))}
        </CompanyTable>
      )}
      {!busy && !error && !page.members.length && (
        <CompanyEmpty filtered={hasTableFilters(query)}>
          No workspace memberships to display.
        </CompanyEmpty>
      )}
      <TablePagination
        count={list.items.length}
        hasMore={Boolean(list.nextCursor)}
        loading={busy}
        onRetry={() => void list.reload()}
        onLoadMore={() => void list.more()}
        error={error}
      />
      {action && !archived && (
        <CompanyActionDialog
          key={action.kind + ("member" in action ? action.member.userId : "")}
          title={
            action.kind === "add"
              ? "Assign employee workspace access"
              : action.kind === "transfer"
                ? "Transfer workspace ownership"
                : action.kind === "edit"
                  ? "Edit workspace role"
                  : action.kind === "remove"
                    ? "Remove workspace access"
                    : "Restore workspace access"
          }
          description={
            action.kind === "transfer"
              ? workspace.name +
                ": the previous owner becomes a workspace administrator. Choose an active, verified employee."
              : "member" in action
                ? (action.member.user?.name ?? "Employee") +
                  " · " +
                  (action.member.user?.email ?? "") +
                  " — " +
                  workspace.name
                : "Assign access to " +
                  workspace.name +
                  ". If the employee already has membership, this replaces their role and restores access. Workspace owners must use ownership transfer."
          }
          submitLabel={
            action.kind === "transfer"
              ? "Transfer ownership"
              : action.kind === "remove"
                ? "Remove access"
                : "Save membership"
          }
          sensitive={action.kind === "transfer"}
          danger={action.kind === "transfer" || action.kind === "remove"}
          onClose={() => setAction(null)}
          onCompleted={completed}
          submit={async (data, signal) => {
            if (archived)
              throw new Error(
                "Restore this workspace before changing its membership.",
              );
            const member = "member" in action ? action.member : null;
            const userId = member?.userId ?? candidate?.id;
            if (!userId) throw new Error("Choose an employee first.");
            try {
              if (action.kind === "transfer")
                return await mutateCompany(
                  getRequestToken(),
                  signal,
                  "/workspaces/" + workspace.id + "/ownership",
                  "POST",
                  {
                    userId,
                    currentPassword: String(data.get("currentPassword")),
                  },
                );
              const nextRole =
                action.kind === "edit" || action.kind === "add"
                  ? role
                  : member?.role;
              if (!nextRole)
                throw new Error(
                  "Reload this employee's membership before continuing.",
                );
              const active =
                action.kind === "edit"
                  ? member?.status === "ACTIVE"
                  : action.kind !== "remove";
              return await mutateCompany(
                getRequestToken(),
                signal,
                "/workspaces/" + workspace.id + "/members",
                "PUT",
                { userId, role: nextRole, active },
              );
            } catch (failure) {
              if (
                !signal.aborted &&
                failure instanceof ApiError &&
                [401, 403, 404].includes(failure.statusCode)
              )
                onChanged(true);
              throw failure;
            }
          }}
        >
          {(action.kind === "add" || action.kind === "transfer") && (
            <CompanyEmployeePicker
              value={candidate}
              onChange={setCandidate}
              activeOnly
            />
          )}
          {action.kind === "add" && candidate && (
            <p className="text-sm leading-6 text-muted">
              You are assigning {candidate.name} ({candidate.email}) the
              selected role in {workspace.name}, including any existing
              membership.
            </p>
          )}
          {action.kind === "edit" && action.member.status === "REMOVED" && (
            <p className="text-sm leading-6 text-muted">
              This changes the saved role only. Membership stays removed until
              you explicitly restore access.
            </p>
          )}
          {(action.kind === "add" || action.kind === "edit") && (
            <Select
              label="Workspace role"
              value={role}
              onChange={setRole}
              options={[
                {
                  value: "WORKSPACE_MEMBER",
                  label: "Member — collaborate on work",
                },
                {
                  value: "WORKSPACE_VIEWER",
                  label: "Viewer — read-only access",
                },
                { value: "WORKSPACE_ADMIN", label: "Administrator" },
              ]}
            />
          )}
        </CompanyActionDialog>
      )}
    </section>
  );
}
