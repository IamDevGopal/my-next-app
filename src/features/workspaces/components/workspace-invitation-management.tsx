"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { useSession } from "@/features/auth/providers/session-provider";
import { ApiError } from "@/lib/http/api-error";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  invitePersonalCollaborator,
  revokeWorkspaceInvitation,
} from "../api/workspace-collaboration.api";
import {
  useRefreshWorkspace,
  useWorkspace,
} from "../providers/workspace-provider";

type Action = "invite" | "revoke";

export function WorkspaceInvitationManagement({
  canManageCompany,
}: {
  canManageCompany: boolean;
}) {
  const workspace = useWorkspace();
  const [action, setAction] = useState<Action | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const canInvite =
    workspace.kind === "PERSONAL" && workspace.role === "WORKSPACE_OWNER";

  if (workspace.kind === "COMPANY")
    return (
      <section className="workspace-panel space-y-4 p-4 sm:p-5">
        <h2 className="workspace-title">Company workspace access</h2>
        <p className="workspace-description">
          Company workspace access is assigned to active, verified employees by
          company administrators. It does not use personal workspace
          invitations.
        </p>
        {canManageCompany ? (
          <Link
            href={`/dashboard/workspaces/${workspace.id}/settings?section=members`}
            className="inline-flex min-h-10 items-center text-sm font-semibold text-primary hover:underline"
          >
            Manage employee access in Members
          </Link>
        ) : (
          <p className="text-sm text-muted">
            Contact your company administrator to request or change workspace
            access. You can view the active workspace members in Members.
          </p>
        )}
      </section>
    );

  return (
    <div className="space-y-5">
      <section className="workspace-panel space-y-4 p-4 sm:p-5">
        <h2 className="workspace-title">Invite collaborators</h2>
        <p className="workspace-description">
          The workspace owner can invite an existing, verified personal account.
          Access starts only after acceptance; team membership is managed
          separately.
        </p>
        {notice && (
          <p
            role="status"
            className="rounded-ui bg-primary-soft p-3 text-sm text-primary"
          >
            {notice}
          </p>
        )}
        {canInvite ? (
          <>
            <div className="flex flex-wrap gap-3">
              <Button variant="primary" onClick={() => setAction("invite")}>
                <UserPlus aria-hidden="true" className="size-4" />
                Send or renew invitation
              </Button>
              <Button onClick={() => setAction("revoke")}>
                Cancel pending invitation
              </Button>
            </div>
            <p className="text-sm leading-6 text-muted">
              Invitations expire after seven days. Sending again renews a
              pending invitation with the selected role. To protect account
              privacy, these actions do not reveal whether the email has an
              eligible account or a pending invitation.
            </p>
            <p className="text-sm leading-6 text-muted">
              Already accepted? Change their role or remove their access in
              Members. Cancelling an invitation does not remove an existing
              member.
            </p>
          </>
        ) : (
          <p className="text-sm text-muted">
            Only this workspace&apos;s owner can send, renew or cancel
            invitations.
          </p>
        )}
      </section>
      <section className="workspace-panel space-y-3 p-4 sm:p-5">
        <h2 className="workspace-title">Invitations sent to you</h2>
        <p className="workspace-description">
          Review and accept invitations addressed to your account from Your
          workspaces. You do not need to enter an invited workspace first.
        </p>
        <Link
          href="/dashboard/workspaces#workspace-invitations"
          className="inline-flex min-h-10 items-center text-sm font-semibold text-primary hover:underline"
        >
          Review your received invitations
        </Link>
      </section>
      {action && canInvite && (
        <InvitationDialog
          key={action}
          action={action}
          onClose={() => setAction(null)}
          onCompleted={setNotice}
        />
      )}
    </div>
  );
}

function InvitationDialog({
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
    action === "invite"
      ? "Send or renew workspace invitation"
      : "Cancel pending workspace invitation";

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const controller = active.current;
    if (!controller || controller.signal.aborted || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    const data = new FormData(event.currentTarget);
    try {
      const email = String(data.get("email")).trim();
      const message =
        action === "invite"
          ? await invitePersonalCollaborator(
              getRequestToken(),
              controller.signal,
              email,
              String(data.get("role")),
            )
          : await revokeWorkspaceInvitation(
              getRequestToken(),
              controller.signal,
              email,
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
          <h2 className="text-lg font-semibold">{title}</h2>
          <IconButton label="Close dialog" disabled={busy} onClick={onClose}>
            <X aria-hidden="true" className="size-4" />
          </IconButton>
        </header>
        <form onSubmit={(event) => void save(event)} aria-busy={busy}>
          <fieldset disabled={busy} className="space-y-4">
            <label className="block text-sm font-medium">
              Personal account email
              <input
                name="email"
                type="email"
                required
                maxLength={320}
                autoComplete="off"
                className="workspace-field mt-1"
              />
            </label>
            {action === "invite" ? (
              <>
                <label className="block text-sm font-medium">
                  Workspace role
                  <select
                    name="role"
                    defaultValue="WORKSPACE_MEMBER"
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
                <p className="text-sm leading-6 text-muted">
                  The recipient must accept before gaining access. Sending again
                  replaces the role and expiry of a pending invitation.
                </p>
              </>
            ) : (
              <p className="text-sm leading-6 text-muted">
                Cancel a pending invitation for this email. Existing workspace
                membership remains unchanged.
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
              <Button disabled={busy} type="submit" variant="primary">
                {busy
                  ? "Saving…"
                  : action === "invite"
                    ? "Send invitation"
                    : "Cancel invitation"}
              </Button>
            </div>
          </fieldset>
        </form>
      </section>
    </Dialog>
  );
}
