"use client";
import {
  hasTableFilters,
  defaultTableQuery,
  TableToolbar,
  TablePagination,
} from "@/components/ui/table-controls";
import { EmptyState } from "@/components/ui/empty-state";

import { OwnerLabel } from "@/components/ui/owner-label";

import { useCursorList } from "@/lib/hooks/use-cursor-list";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Pencil, UserMinus, X } from "lucide-react";
import { useSession } from "@/features/auth/providers/session-provider";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Dialog } from "@/components/ui/dialog";
import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { ApiError } from "@/lib/http/api-error";
import {
  useRefreshWorkspace,
  useWorkspace,
} from "../providers/workspace-provider";
import {
  workspaceMembers,
  removePersonalCollaborator,
  updatePersonalCollaboratorRole,
} from "../api/workspace-collaboration.api";

type Member = Awaited<ReturnType<typeof workspaceMembers>>["members"][number];
type Action = { kind: "role" | "remove"; member: Member };
const roles = {
  WORKSPACE_OWNER: "Owner",
  WORKSPACE_ADMIN: "Administrator",
  WORKSPACE_MEMBER: "Member",
  WORKSPACE_VIEWER: "Viewer",
};

export function WorkspacePeople() {
  const workspace = useWorkspace();
  const { getRequestToken, sessionVersion, currentUser } = useSession();
  const [query, setQuery] = useState<
    import("@/components/ui/table-controls").TableQuery
  >({ ...defaultTableQuery, sortBy: "name", sortOrder: "asc" });
  const [attempt, setAttempt] = useState(0);
  const [action, setAction] = useState<Action | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const scope = JSON.stringify([sessionVersion, workspace.id, query, attempt]);
  const [summary, setSummary] = useState<{
    scope: string;
    membersCount: number;
    myTeamsCount: number;
  } | null>(null);
  const list = useCursorList(
    scope,
    async (after, signal) => {
      const page = await workspaceMembers(
        getRequestToken(),
        signal,
        query.q,
        after,
        query,
      );
      if (!signal.aborted)
        setSummary({
          scope,
          membersCount: page.membersCount,
          myTeamsCount: page.myTeamsCount,
        });
      return { items: page.members, nextCursor: page.nextCursor };
    },
    (member) => member.userId,
  );
  const current = !list.loading;
  const canManage =
    workspace.kind === "PERSONAL" && workspace.role === "WORKSPACE_OWNER";
  const page = {
    members: list.items,
    membersCount: summary?.scope === scope ? summary.membersCount : undefined,
    myTeamsCount: summary?.scope === scope ? summary.myTeamsCount : undefined,
  };
  const base = "/dashboard/workspaces/" + workspace.id;
  function completed(message: string) {
    setNotice(message);
    setAttempt((value) => value + 1);
  }
  return (
    <div className="space-y-5">
      <section className="workspace-panel space-y-4 p-4 sm:p-5">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="workspace-title">Workspace members</h2>
            <p className="workspace-description">
              People with active access to {workspace.name}. Workspace roles and
              team roles are managed separately.
            </p>
          </div>
        </header>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-ui border border-border p-3">
            <p className="text-xs text-muted">Active workspace members</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {page?.membersCount ?? "—"}
            </p>
          </div>
          <Link
            href={base + "/teams"}
            className="rounded-ui border border-border p-3 hover:bg-primary-soft"
          >
            <p className="text-xs text-muted">Your active teams</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {page?.myTeamsCount ?? "—"}
            </p>
            <span className="text-xs font-medium text-primary">
              View teams and their members
            </span>
          </Link>
          <div className="rounded-ui border border-border p-3">
            <p className="text-xs text-muted">Your workspace role</p>
            <p className="mt-1 font-semibold">
              {workspace.role === "WORKSPACE_OWNER" ? (
                <OwnerLabel>{roles[workspace.role]}</OwnerLabel>
              ) : (
                roles[workspace.role]
              )}
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">
              {workspace.role === "WORKSPACE_VIEWER"
                ? "Read-only workspace access"
                : "Team and resource permissions still apply"}
            </p>
          </div>
        </div>
        {workspace.kind === "COMPANY" && (
          <p className="rounded-ui bg-surface-muted p-3 text-sm leading-6 text-muted">
            Company administrators manage workspace access. This directory shows
            active members and the teams you have in common. Being an employee
            does not grant access to every workspace.
          </p>
        )}
        <TableToolbar
          refreshing={!current}
          onRefresh={() => setAttempt((value) => value + 1)}
          label="Workspace members"
          value={query}
          onChange={(next) => setQuery(next)}
          sorts={[
            { value: "name", label: "Name" },
            { value: "createdAt", label: "Account created" },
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
          ]}
        />
        {notice && (
          <p
            role="status"
            className="rounded-ui bg-primary-soft p-3 text-sm text-primary"
          >
            {notice}
          </p>
        )}
        {!current && (
          <p role="status" className="text-sm text-muted">
            Loading workspace members…
          </p>
        )}
        {list.error && (
          <p role="alert" className="text-sm text-danger">
            {list.error}
          </p>
        )}
        {page && (
          <>
            <DataTable
              sort={{
                key: query.sortBy,
                direction: query.sortOrder,
                columns: { Member: "name" },
                onChange: (sortBy, sortOrder) =>
                  setQuery((value) => ({ ...value, sortBy, sortOrder })),
              }}
              label="Workspace members"
              columns={[
                "Member",
                "Workspace role",
                "Teams in common",
                "Joined",
                "Actions",
              ]}
              className="workspace-records"
            >
              {page.members.map((member) => (
                <DataTableRow key={member.userId}>
                  <DataTableCell label="Member" primary>
                    <p className="font-semibold">
                      {member.user.name}
                      {member.userId === currentUser.id && (
                        <span className="ml-1 text-xs font-normal text-muted">
                          (you)
                        </span>
                      )}
                    </p>
                    {member.user.username && (
                      <p className="mt-1 text-xs text-muted">
                        @{member.user.username}
                      </p>
                    )}
                  </DataTableCell>
                  <DataTableCell label="Workspace role">
                    <span className="inline-flex rounded-ui bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary">
                      {member.role === "WORKSPACE_OWNER" ? (
                        <OwnerLabel>{roles[member.role]}</OwnerLabel>
                      ) : (
                        roles[member.role]
                      )}
                    </span>
                  </DataTableCell>
                  <DataTableCell label="Teams in common">
                    <span className="tabular-nums">
                      {member.sharedTeamsCount}
                    </span>
                  </DataTableCell>
                  <DataTableCell label="Joined">
                    <time dateTime={member.createdAt}>
                      {new Date(member.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                  </DataTableCell>
                  <DataTableCell label="Actions">
                    {canManage &&
                    member.userId !== currentUser.id &&
                    member.role !== "WORKSPACE_OWNER" ? (
                      <div className="flex items-center gap-1">
                        <IconButton
                          label={"Edit workspace role for " + member.user.name}
                          onClick={() => setAction({ kind: "role", member })}
                        >
                          <Pencil aria-hidden="true" className="size-4" />
                        </IconButton>
                        <IconButton
                          danger
                          label={
                            "Remove workspace access for " + member.user.name
                          }
                          onClick={() => setAction({ kind: "remove", member })}
                        >
                          <UserMinus aria-hidden="true" className="size-4" />
                        </IconButton>
                      </div>
                    ) : (
                      <span className="text-xs text-muted">
                        {member.role === "WORKSPACE_OWNER" ? (
                          <OwnerLabel>Workspace owner</OwnerLabel>
                        ) : workspace.kind === "COMPANY" ? (
                          "Company-managed access"
                        ) : (
                          "No available actions"
                        )}
                      </span>
                    )}
                  </DataTableCell>
                </DataTableRow>
              ))}
            </DataTable>
            {!list.loading && !list.error && !page.members.length && (
              <EmptyState
                filtered={hasTableFilters(query)}
                title="No workspace members to display"
                description="People with workspace access appear here."
              />
            )}
            <p className="text-xs leading-5 text-muted">
              Team counts include teams you belong to. Private memberships in
              other teams remain private.
            </p>
            <TablePagination
              count={list.items.length}
              hasMore={Boolean(list.nextCursor)}
              loading={list.loading}
              onRetry={() => void list.reload()}
              onLoadMore={() => void list.more()}
              error={list.error}
            />
          </>
        )}
      </section>
      {canManage && (
        <Link
          href={base + "/settings?section=invitations"}
          className="inline-flex min-h-10 items-center text-sm font-semibold text-primary hover:underline"
        >
          Send, renew or cancel invitations
        </Link>
      )}
      {action && canManage && (
        <MemberActionDialog
          key={action.kind + action.member.userId}
          action={action}
          onClose={() => setAction(null)}
          onCompleted={completed}
        />
      )}
    </div>
  );
}

function MemberActionDialog({
  action,
  onClose,
  onCompleted,
}: {
  action: Action;
  onClose: () => void;
  onCompleted: (message: string) => void;
}) {
  const { getRequestToken } = useSession();
  const refreshWorkspace = useRefreshWorkspace();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = useRef<AbortController | null>(null);
  const lock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    active.current = controller;
    return () => controller.abort();
  }, []);
  const title =
    action.kind === "role" ? "Edit workspace role" : "Remove workspace access";
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const controller = active.current;
    if (!controller || controller.signal.aborted || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    const data = new FormData(event.currentTarget);
    try {
      const message =
        action.kind === "role"
          ? await updatePersonalCollaboratorRole(
              getRequestToken(),
              controller.signal,
              action.member.userId,
              String(data.get("role")),
            )
          : await removePersonalCollaborator(
              getRequestToken(),
              controller.signal,
              action.member.userId,
            );
      if (!controller.signal.aborted) {
        onCompleted(message);
        onClose();
      }
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(getErrorMessage(failure));
        if (
          failure instanceof ApiError &&
          [401, 403].includes(failure.statusCode)
        )
          refreshWorkspace();
      }
    } finally {
      lock.current = false;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return (
    <Dialog label={title} onClose={onClose} dismissible={!busy}>
      <section className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-ui bg-surface p-5 shadow-xl sm:p-6">
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted">{action.member.user.name}</p>
          </div>
          <IconButton label="Close dialog" disabled={busy} onClick={onClose}>
            <X aria-hidden="true" className="size-4" />
          </IconButton>
        </header>
        <form onSubmit={(event) => void save(event)} aria-busy={busy}>
          <fieldset disabled={busy} className="space-y-4">
            {action.kind === "role" && (
              <label className="block text-sm font-medium">
                Workspace role
                <select
                  name="role"
                  defaultValue={action.member.role}
                  className="workspace-field mt-1"
                >
                  <option value="WORKSPACE_MEMBER">
                    Member — collaborate on work
                  </option>
                  <option value="WORKSPACE_VIEWER">
                    Viewer — read-only access
                  </option>
                </select>
              </label>
            )}
            {action.kind === "remove" && (
              <p className="text-sm leading-6 text-muted">
                This person will lose access to this workspace, including its
                teams, tasks and conversations. Their own personal workspace
                remains available.
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button disabled={busy} onClick={onClose}>
                Cancel
              </Button>
              <Button
                disabled={busy}
                type="submit"
                variant={action.kind === "remove" ? "danger" : "primary"}
              >
                {busy
                  ? "Saving…"
                  : action.kind === "role"
                    ? "Save role"
                    : "Remove access"}
              </Button>
            </div>
          </fieldset>
        </form>
      </section>
    </Dialog>
  );
}
