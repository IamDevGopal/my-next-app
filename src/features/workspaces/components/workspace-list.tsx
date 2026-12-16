"use client";
import { EmptyState } from "@/components/ui/empty-state";

import { OwnerLabel } from "@/components/ui/owner-label";

import Link from "next/link";
import { Building2, Layers3, ShieldCheck } from "lucide-react";
import { WorkspaceArtwork } from "@/components/ui/workspace-artwork";
import { useEffect, useRef, useState } from "react";
import { useSession } from "@/features/auth/providers/session-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { Button } from "@/components/ui/button";
import { listWorkspaces } from "../api/workspaces.api";
import { WorkspaceInvitations } from "./workspace-invitations";
import type { WorkspaceData } from "../schemas/workspace.schema";

export function WorkspaceList() {
  const { getRequestToken, sessionVersion, currentUser } = useSession();
  const [rows, setRows] = useState<WorkspaceData[]>([]);
  const [after, setAfter] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const request = useRef(0);
  const loading = useRef(false);
  const activeController = useRef<AbortController | null>(null);

  useEffect(() => {
    const sequence = ++request.current;
    const controller = new AbortController();
    activeController.current = controller;
    loading.current = true;
    setBusy(true);
    setError(null);
    setRows([]);
    setAfter(null);
    void Promise.resolve()
      .then(() => listWorkspaces(getRequestToken(), controller.signal))
      .then((data) => {
        if (sequence !== request.current || controller.signal.aborted) return;
        setRows(data.workspaces);
        setAfter(data.nextCursor);
      })
      .catch((failure: unknown) => {
        if (sequence === request.current && !controller.signal.aborted)
          setError(getErrorMessage(failure));
      })
      .finally(() => {
        if (sequence === request.current) {
          loading.current = false;
          setBusy(false);
        }
      });
    return () => {
      controller.abort();
      activeController.current?.abort();
    };
  }, [getRequestToken, sessionVersion, attempt]);

  async function more() {
    if (!after || loading.current) return;
    loading.current = true;
    setBusy(true);
    setError(null);
    const sequence = request.current;
    const controller = new AbortController();
    activeController.current = controller;
    try {
      const data = await listWorkspaces(
        getRequestToken(),
        controller.signal,
        after,
      );
      if (sequence !== request.current || controller.signal.aborted) return;
      setRows((previous) => [
        ...previous,
        ...data.workspaces.filter(
          (row) => !previous.some((item) => item.id === row.id),
        ),
      ]);
      setAfter(data.nextCursor);
    } catch (failure) {
      if (sequence === request.current && !controller.signal.aborted)
        setError(getErrorMessage(failure));
    } finally {
      if (sequence === request.current) {
        loading.current = false;
        setBusy(false);
      }
    }
  }

  return (
    <section aria-busy={busy} className="space-y-6">
      <div className="relative overflow-hidden rounded-ui border border-emerald-100 bg-gradient-to-br from-surface via-emerald-50/60 to-emerald-100/50 p-6 sm:p-8">
        <WorkspaceArtwork className="pointer-events-none absolute inset-y-0 right-0 h-full w-2/3 text-primary opacity-10 [mask-image:linear-gradient(to_right,transparent,black)]" />
        <div className="relative max-w-xl">
          <p className="workspace-eyebrow">
            A clear home for every kind of work
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
            Welcome back, {currentUser.name.split(" ")[0]}.
          </h2>
          <p className="mt-3 text-sm leading-7 text-muted">
            Choose where you want to work. Each environment brings its own
            people, tasks, files and conversations together.
          </p>
        </div>
      </div>
      <WorkspaceInvitations onAccepted={() => setAttempt((n) => n + 1)} />
      {error && (
        <div
          role="alert"
          className="mt-5 rounded-ui border border-border bg-surface p-4"
        >
          <p>{error}</p>
          <Button
            className="mt-3"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Reload workspaces
          </Button>
        </div>
      )}
      <ul aria-label="Available workspaces" className="workspace-choice-grid">
        {rows.map((workspace) => (
          <li key={workspace.id}>
            <Link
              href={`/dashboard/workspaces/${workspace.id}`}
              className="workspace-panel group flex h-full min-w-0 flex-col p-6 transition hover:border-emerald-200 hover:shadow-md focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span className="mb-5 flex size-12 items-center justify-center rounded-ui bg-primary-soft text-primary">
                {workspace.kind === "COMPANY" ? (
                  <Building2 aria-hidden="true" className="size-6" />
                ) : (
                  <Layers3 aria-hidden="true" className="size-6" />
                )}
              </span>
              <span className="break-words text-sm font-medium leading-6 text-primary [overflow-wrap:anywhere]">
                {workspace.company?.name ?? "Personal workspace"}
              </span>
              <h2 className="mt-2 break-words text-xl font-semibold leading-7 tracking-tight [overflow-wrap:anywhere]">
                {workspace.name}
              </h2>
              <p className="mb-6 mt-3 flex-1 text-sm leading-6 text-muted">
                {workspace.kind === "COMPANY"
                  ? "Company work, with access assigned to the right people."
                  : "Independent work and collaboration by invitation."}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs capitalize text-muted">
                  {workspace.role === "WORKSPACE_OWNER" ? (
                    <OwnerLabel>Owner access</OwnerLabel>
                  ) : (
                    <>
                      <ShieldCheck aria-hidden="true" className="size-3.5" />
                      {workspace.role === "WORKSPACE_VIEWER"
                        ? "Read-only access"
                        : workspace.role
                            .replace("WORKSPACE_", "")
                            .toLowerCase() + " access"}
                    </>
                  )}
                </span>
                <span className="text-sm font-semibold text-primary group-hover:underline">
                  Open workspace
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {!busy && !error && rows.length === 0 && (
        <EmptyState
          title="No active workspace assigned"
          description="Company members can contact their company administrator for workspace access."
        />
      )}
      {busy && (
        <p role="status" className="mt-5 text-sm text-muted">
          Loading workspaces…
        </p>
      )}
      {after && (
        <Button className="mt-5" onClick={() => void more()} disabled={busy}>
          Load more
        </Button>
      )}
    </section>
  );
}
