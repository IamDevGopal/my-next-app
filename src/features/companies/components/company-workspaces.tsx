"use client";
import {
  hasTableFilters,
  defaultTableQuery,
  TableToolbar,
  TablePagination,
} from "@/components/ui/table-controls";

import { useCursorList } from "@/lib/hooks/use-cursor-list";
import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Pencil,
  Plus,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { useSession } from "@/features/auth/providers/session-provider";
import { getCompanyWorkspaces, mutateCompany } from "../api/company.api";
import type { CompanyWorkspace } from "../types/company.type";
import { useCompanyAdministration } from "../providers/company-administration-provider";
import { companyDate } from "../helpers/company-display.helper";
import { CompanyActionDialog } from "./company-action-dialog";
import { CompanyWorkspaceMembers } from "./company-workspace-members";
import {
  CompanyBadge,
  CompanyCell,
  CompanyEmpty,
  CompanyIdentity,
  CompanyRow,
  CompanyTable,
} from "./company-table";

export function CompanyWorkspaces() {
  const { getRequestToken, sessionVersion } = useSession();
  const { admission, refresh } = useCompanyAdministration();
  const [query, setQuery] = useState(defaultTableQuery);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<CompanyWorkspace | null>(null);
  const [action, setAction] = useState<
    | { kind: "create" }
    | { kind: "rename" | "archive" | "restore"; workspace: CompanyWorkspace }
    | null
  >(null);
  const list = useCursorList(
    JSON.stringify([sessionVersion, query]),
    async (after, signal) => {
      const page = await getCompanyWorkspaces(
        getRequestToken(),
        signal,
        after,
        query,
      );
      return { items: page.workspaces, nextCursor: page.nextCursor };
    },
    (workspace) => workspace.id,
  );
  const page = { workspaces: list.items, nextCursor: list.nextCursor };
  const busy = list.loading;
  const error = list.error;
  function completed(message: string) {
    setNotice(message);
    void list.reload();
  }
  if (admission.status !== "allowed")
    return (
      <section className="space-y-3">
        {admission.status === "loading" ? (
          <p role="status" className="text-sm text-muted">
            Checking company management access…
          </p>
        ) : (
          <>
            <p role="alert" className="text-sm text-muted">
              {admission.status === "error"
                ? admission.message
                : "Company administrator access is required."}
            </p>
            <Button onClick={refresh}>Retry management access</Button>
          </>
        )}
      </section>
    );
  if (selected)
    return (
      <CompanyWorkspaceMembers
        key={`${sessionVersion}:${selected.id}:${selected.status}:${admission.profile.role}`}
        workspace={selected}
        archived={selected.status !== "ACTIVE"}
        onBack={() => setSelected(null)}
        onChanged={(accessChanged) => {
          void list.reload();
          if (accessChanged) {
            setSelected(null);
            refresh();
          }
        }}
      />
    );
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="workspace-title">Workspaces</h2>
          <p className="workspace-description">
            Company-owned environments and their active memberships.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            onClick={() => setAction({ kind: "create" })}
          >
            <Plus className="size-4" />
            New workspace
          </Button>
        </div>
      </header>
      <TableToolbar
        refreshing={busy}
        onRefresh={() => void list.reload()}
        label="Workspaces"
        value={query}
        onChange={setQuery}
        sorts={[
          { value: "createdAt", label: "Created" },
          { value: "name", label: "Name" },
        ]}
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { value: "ACTIVE", label: "Active" },
              { value: "ARCHIVED", label: "Archived" },
            ],
          },
        ]}
      />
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
          Loading workspaces…
        </p>
      )}
      {!!page.workspaces.length && (
        <CompanyTable
          sort={{
            key: query.sortBy,
            direction: query.sortOrder,
            columns: { Workspace: "name", Created: "createdAt" },
            onChange: (sortBy, sortOrder) =>
              setQuery((value) => ({ ...value, sortBy, sortOrder })),
          }}
          label="Company workspaces"
          columns={[
            "Workspace",
            "Owner",
            "Active members",
            "Status",
            "Created",
            "Actions",
          ]}
        >
          {page.workspaces.map((workspace) => (
            <CompanyRow key={workspace.id}>
              <CompanyCell label="Workspace" primary>
                <button
                  type="button"
                  onClick={() => setSelected(workspace)}
                  className="min-h-9 text-left font-semibold text-primary hover:underline"
                >
                  {workspace.name}
                </button>
              </CompanyCell>
              <CompanyCell label="Owner">
                <CompanyIdentity
                  isOwner={Boolean(workspace.owner)}
                  name={workspace.owner?.name ?? "Owner unavailable"}
                  email={workspace.owner?.email}
                />
              </CompanyCell>
              <CompanyCell label="Active members">
                <span className="tabular-nums">{workspace.membersCount}</span>
              </CompanyCell>
              <CompanyCell label="Status">
                <CompanyBadge value={workspace.status} />
              </CompanyCell>
              <CompanyCell label="Created">
                <time dateTime={workspace.createdAt}>
                  {companyDate(workspace.createdAt)}
                </time>
              </CompanyCell>
              <CompanyCell label="Actions">
                <div className="company-row-actions">
                  <IconButton
                    label={"Manage members of " + workspace.name}
                    onClick={() => setSelected(workspace)}
                  >
                    <UsersRound aria-hidden="true" className="size-4" />
                  </IconButton>
                  <IconButton
                    label={"Rename " + workspace.name}
                    onClick={() => setAction({ kind: "rename", workspace })}
                  >
                    <Pencil aria-hidden="true" className="size-4" />
                  </IconButton>
                  <IconButton
                    danger={workspace.status === "ACTIVE"}
                    label={
                      (workspace.status === "ACTIVE"
                        ? "Archive "
                        : "Restore ") + workspace.name
                    }
                    onClick={() =>
                      setAction({
                        kind:
                          workspace.status === "ACTIVE" ? "archive" : "restore",
                        workspace,
                      })
                    }
                  >
                    {workspace.status === "ACTIVE" ? (
                      <Archive aria-hidden="true" className="size-4" />
                    ) : (
                      <ArchiveRestore aria-hidden="true" className="size-4" />
                    )}
                  </IconButton>
                </div>
              </CompanyCell>
            </CompanyRow>
          ))}
        </CompanyTable>
      )}
      {!busy && !error && !page.workspaces.length && (
        <CompanyEmpty filtered={hasTableFilters(query)}>
          No company workspaces yet.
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
      {action && (
        <CompanyActionDialog
          key={action.kind}
          title={
            action.kind === "create"
              ? "Create workspace"
              : action.kind === "rename"
                ? "Rename workspace"
                : action.kind === "archive"
                  ? "Archive workspace"
                  : "Restore workspace"
          }
          description={
            action.kind === "create"
              ? "Create a company-owned workspace. You become its initial workspace owner."
              : action.workspace.name +
                (action.kind === "archive"
                  ? ". Members will lose access until this workspace is restored. Existing work is retained."
                  : ". Update this workspace's settings.")
          }
          submitLabel={
            action.kind === "create"
              ? "Create workspace"
              : action.kind === "rename"
                ? "Save name"
                : action.kind === "archive"
                  ? "Archive workspace"
                  : "Restore workspace"
          }
          danger={action.kind === "archive"}
          onClose={() => setAction(null)}
          onCompleted={completed}
          submit={(data, signal) =>
            action.kind === "create"
              ? mutateCompany(
                  getRequestToken(),
                  signal,
                  "/workspaces",
                  "POST",
                  { name: String(data.get("name")) },
                )
              : mutateCompany(
                  getRequestToken(),
                  signal,
                  "/workspaces/" +
                    action.workspace.id +
                    (action.kind === "rename" ? "" : "/status"),
                  "PATCH",
                  action.kind === "rename"
                    ? { name: String(data.get("name")) }
                    : {
                        status:
                          action.kind === "archive" ? "ARCHIVED" : "ACTIVE",
                      },
                )
          }
        >
          {(action.kind === "create" || action.kind === "rename") && (
            <label className="block text-sm font-medium">
              Workspace name
              <input
                name="name"
                required
                maxLength={160}
                defaultValue={
                  action.kind === "rename" ? action.workspace.name : ""
                }
                className="workspace-field mt-2"
              />
            </label>
          )}
        </CompanyActionDialog>
      )}
    </section>
  );
}
