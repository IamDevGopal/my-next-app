"use client";
import { Select } from "@/components/ui/select";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { Video, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DataTable,
  DataTableCell,
  DataTableRow,
} from "@/components/ui/data-table";
import {
  TableToolbar,
  TablePagination,
  defaultTableQuery,
  type TableQuery,
} from "@/components/ui/table-controls";
import { useCursorList } from "@/lib/hooks/use-cursor-list";
import { useSession } from "@/features/auth/providers/session-provider";
import { listWorkspaces } from "@/features/workspaces/api/workspaces.api";
import { listSessions } from "../api/communication.api";
import { useCommunication } from "../providers/communication-provider";
import { useMeetingCreation } from "../providers/meeting-creation-provider";
import { CompanyMeetingDelegation } from "./company-meeting-delegation";
import type {
  MeetingListFilters,
  CommunicationContext,
} from "../types/communication.type";

export function MeetingsHub({
  initialWorkspaceId = "",
  initialTeamId = "",
  initialCompanyId = "",
  initialTitle = "",
  scheduling = false,
}: {
  initialWorkspaceId?: string;
  initialTeamId?: string;
  initialCompanyId?: string;
  initialTitle?: string;
  scheduling?: boolean;
}) {
  const { getRequestToken, currentUser } = useSession();
  const { config, version } = useCommunication();
  const open = useMeetingCreation();
  const opened = useRef(false);
  const [scope, setScope] = useState(
    initialCompanyId ? "company" : initialWorkspaceId,
  );
  const [view, setView] =
    useState<NonNullable<MeetingListFilters["view"]>>("MINE");
  const [query, setQuery] = useState<TableQuery>({
    ...defaultTableQuery,
    limit: 20,
  });
  const [range, setRange] = useState({ from: "", to: "" });
  const workspaces = useCursorList(
    getRequestToken(),
    async (cursor, signal) => {
      const r = await listWorkspaces(getRequestToken(), signal, cursor);
      return { items: r.workspaces, nextCursor: r.nextCursor };
    },
    (w) => w.id,
  );
  const context: CommunicationContext | undefined =
    scope === "company" && config?.company
      ? { companyId: config.company.id }
      : scope
        ? {
            workspaceId: scope,
            ...(scope === initialWorkspaceId && initialTeamId
              ? { teamId: initialTeamId }
              : {}),
          }
        : undefined;
  const list = useCursorList(
    JSON.stringify([
      getRequestToken(),
      config?.enabled,
      context,
      view,
      query,
      range,
      version,
    ]),
    async (cursor, signal) => {
      if (!config?.enabled) return { items: [], nextCursor: null };
      if (range.from && range.to && range.from > range.to)
        throw new Error("Choose a valid date range.");
      const r = await listSessions(
        getRequestToken(),
        view === "HISTORY",
        cursor,
        signal,
        context,
        {
          view,
          limit: query.limit,
          q: query.q,
          mode: (query.filters.mode as MeetingListFilters["mode"]) || undefined,
          state:
            (query.filters.state as MeetingListFilters["state"]) || undefined,
          sortBy: query.sortBy as "createdAt" | "title",
          sortOrder: query.sortOrder,
          ...(range.from
            ? { from: new Date(range.from + "T00:00:00").toISOString() }
            : {}),
          ...(range.to
            ? { to: new Date(range.to + "T23:59:59.999").toISOString() }
            : {}),
        },
      );
      return { items: r.sessions, nextCursor: r.nextCursor };
    },
    (m) => m.id,
  );
  useEffect(() => {
    if (!opened.current && config?.enabled && (scheduling || initialTitle)) {
      opened.current = true;
      open({
        context: initialCompanyId
          ? { companyId: initialCompanyId }
          : initialWorkspaceId
            ? {
                workspaceId: initialWorkspaceId,
                ...(initialTeamId ? { teamId: initialTeamId } : {}),
              }
            : undefined,
        title: initialTitle,
        mode: scheduling ? "scheduled" : "instant",
      });
    }
  }, [
    config?.enabled,
    open,
    initialCompanyId,
    initialWorkspaceId,
    initialTeamId,
    initialTitle,
    scheduling,
  ]);
  if (!config) return <p role="status">Loading meetings…</p>;
  if (!config.enabled) return <p>Meetings are unavailable.</p>;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          onClick={() => open({ context, mode: "instant" })}
        >
          <Video className="size-4" />
          Instant meeting
        </Button>
        <Button onClick={() => open({ context, mode: "scheduled" })}>
          <CalendarDays className="size-4" />
          Schedule meeting
        </Button>
      </div>
      <section className="workspace-panel space-y-4 p-4 sm:p-6">
        <div
          role="group"
          aria-label="Meeting lists"
          className="flex flex-wrap gap-2"
        >
          {(
            [
              ["MINE", "My meetings"],
              ["INVITATIONS", "Invitations"],
              ["HISTORY", "History"],
              ["DISCOVER", "Discover open meetings"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              aria-pressed={view === value}
              disabled={value === "DISCOVER" && !context}
              variant={view === value ? "primary" : "ghost"}
              onClick={() => setView(value)}
            >
              {label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Select
            label="Scope"
            value={scope}
            onChange={(value) => {
              setScope(value);
              if (!value && view === "DISCOVER") setView("MINE");
            }}
            options={[
              { value: "", label: "All my meetings" },
              ...workspaces.items.map((w) => ({ value: w.id, label: w.name })),
              ...(config.company
                ? [
                    {
                      value: "company",
                      label: "Company · " + config.company.name,
                    },
                  ]
                : []),
            ]}
          />
          {workspaces.nextCursor && (
            <Button
              disabled={workspaces.loading}
              onClick={() => void workspaces.more()}
            >
              More workspaces
            </Button>
          )}
          <label className="text-sm">
            From
            <input
              type="date"
              className="workspace-field mt-1 block"
              value={range.from}
              onChange={(e) =>
                setRange((old) => ({ ...old, from: e.target.value }))
              }
            />
          </label>
          <label className="text-sm">
            To
            <input
              type="date"
              className="workspace-field mt-1 block"
              min={range.from || undefined}
              value={range.to}
              onChange={(e) =>
                setRange((old) => ({ ...old, to: e.target.value }))
              }
            />
          </label>
        </div>
        {view === "DISCOVER" && (
          <p className="text-sm text-muted">
            Open meetings in this scope. Private meetings appear through your
            own invitations.
          </p>
        )}
        <TableToolbar
          label="Meetings"
          value={query}
          onChange={setQuery}
          refreshing={list.loading}
          onRefresh={() => void list.reload()}
          sorts={[
            { value: "createdAt", label: "Created" },
            { value: "title", label: "Title" },
          ]}
          filters={[
            {
              key: "mode",
              label: "Type",
              options: [
                { value: "INSTANT", label: "Instant" },
                { value: "SCHEDULED", label: "Scheduled" },
                { value: "DIRECT", label: "Direct call" },
                { value: "GROUP", label: "Group call" },
              ],
            },
            {
              key: "state",
              label: "Status",
              options: [
                { value: "UPCOMING", label: "Upcoming" },
                { value: "LIVE", label: "Live" },
                { value: "ENDED", label: "Ended" },
                { value: "CANCELLED", label: "Cancelled" },
                { value: "MISSED", label: "Missed" },
              ],
            },
          ]}
        />
        {(list.error || workspaces.error) && (
          <p role="alert" className="text-sm text-danger">
            {list.error || workspaces.error}
          </p>
        )}
        {list.loading && (
          <p role="status" className="text-sm text-muted">
            Updating meetings…
          </p>
        )}
        <DataTable
          label="Meetings"
          columns={[
            "Meeting",
            "Organizer",
            "Scope",
            "Type",
            "Start",
            "Planned end",
            "Status",
            "Action",
          ]}
        >
          {!list.items.length && (
            <tr>
              <td colSpan={8} className="p-5 text-sm text-muted">
                {list.loading
                  ? "Loading meetings…"
                  : list.error
                    ? "Meetings could not be loaded."
                    : "No meetings match this view."}
              </td>
            </tr>
          )}
          {list.items.map((m) => (
            <DataTableRow key={m.id}>
              <DataTableCell label="Meeting" primary>
                {m.title || "Untitled meeting"}
              </DataTableCell>
              <DataTableCell label="Organizer">
                {m.organizerId === currentUser.id
                  ? "You"
                  : m.organizerName || "Organizer"}
              </DataTableCell>
              <DataTableCell label="Scope">
                {m.context.companyId
                  ? "Company"
                  : m.context.teamId
                    ? "Team"
                    : "Workspace"}
              </DataTableCell>
              <DataTableCell label="Type">
                {m.kind === "MEETING"
                  ? m.isScheduled
                    ? "Scheduled"
                    : "Instant"
                  : m.kind === "DIRECT"
                    ? "Direct call"
                    : "Group call"}
              </DataTableCell>
              <DataTableCell label="Start">
                {new Date(
                  m.schedule?.startsAt || m.openedAt || m.createdAt,
                ).toLocaleString()}
              </DataTableCell>
              <DataTableCell label="Planned end">
                {m.schedule?.endsAt
                  ? new Date(m.schedule.endsAt).toLocaleString()
                  : "—"}
              </DataTableCell>
              <DataTableCell label="Status">
                {m.endedAt
                  ? m.status.toLowerCase()
                  : m.openedAt
                    ? m.status === "RINGING" && m.kind === "DIRECT"
                      ? "Ringing"
                      : "Live"
                    : m.isScheduled
                      ? "Upcoming"
                      : "Preparing"}
              </DataTableCell>
              <DataTableCell label="Action">
                <Link
                  className="font-semibold text-primary"
                  href={"/dashboard/meetings/" + m.id}
                >
                  {m.endedAt
                    ? "View details"
                    : m.openedAt
                      ? "Open / join"
                      : "Open"}
                </Link>
              </DataTableCell>
            </DataTableRow>
          ))}
        </DataTable>
        <TablePagination
          count={list.items.length}
          hasMore={!!list.nextCursor}
          loading={list.loading}
          onLoadMore={() => void list.more()}
        />
      </section>
      {config.company?.canDelegate && (
        <details className="workspace-panel p-5">
          <summary className="cursor-pointer font-semibold">
            Company-wide meeting invitations
          </summary>
          <div className="mt-4">
            <CompanyMeetingDelegation companyId={config.company.id} />
          </div>
        </details>
      )}
    </div>
  );
}
