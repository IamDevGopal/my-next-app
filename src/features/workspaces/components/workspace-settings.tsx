"use client";

import Link from "next/link";
import { Mail, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorkspaceTabs } from "@/components/ui/workspace-tabs";
import { useSession } from "@/features/auth/providers/session-provider";
import { CompanyWorkspaceMembers } from "@/features/companies/components/company-workspace-members";
import { useCompanyAdministration } from "@/features/companies/providers/company-administration-provider";
import { useWorkspaceLocation } from "@/lib/navigation/use-workspace-location";
import {
  useRefreshWorkspace,
  useWorkspace,
} from "../providers/workspace-provider";
import { WorkspacePeople } from "./workspace-people";
import { WorkspaceInvitationManagement } from "./workspace-invitation-management";

export function WorkspaceSettings() {
  const workspace = useWorkspace();
  const refreshWorkspace = useRefreshWorkspace();
  const { sessionVersion } = useSession();
  const location = useWorkspaceLocation();
  const section =
    location.params?.get("section") === "invitations"
      ? "invitations"
      : "members";
  const { admission, refresh } = useCompanyAdministration();
  const profile = admission.status === "allowed" ? admission.profile : null;
  const canManageCompany =
    workspace.kind === "COMPANY" &&
    profile !== null &&
    profile.company.id === workspace.company?.id;
  const scope = JSON.stringify([
    sessionVersion,
    workspace.id,
    workspace.role,
    profile?.company.id,
    profile?.role,
  ]);

  return (
    <div className="space-y-5">
      <WorkspaceTabs
        label="Workspace settings sections"
        active={section}
        items={[
          {
            value: "members",
            label: "Members",
            href: location.href({ section: "members" }),
            icon: UsersRound,
          },
          {
            value: "invitations",
            label: "Invitations & access",
            href: location.href({ section: "invitations" }),
            icon: Mail,
          },
        ]}
      />
      {workspace.kind === "COMPANY" && admission.status === "loading" && (
        <p role="status" className="text-sm text-muted">
          Checking company management access…
        </p>
      )}
      {workspace.kind === "COMPANY" && admission.status === "error" && (
        <div role="alert" className="workspace-panel space-y-3 p-4">
          <p className="text-sm text-danger">
            Management access could not be checked. {admission.message}
          </p>
          <Button onClick={refresh}>Retry management access</Button>
        </div>
      )}
      <div key={scope}>
        {section === "members" ? (
          canManageCompany ? (
            <div className="workspace-panel p-4 sm:p-5">
              <CompanyWorkspaceMembers
                workspace={workspace}
                archived={false}
                onChanged={(accessChanged) => {
                  if (accessChanged) {
                    refresh();
                    refreshWorkspace();
                  }
                }}
              />
            </div>
          ) : (
            <WorkspacePeople />
          )
        ) : (
          <WorkspaceInvitationManagement canManageCompany={canManageCompany} />
        )}
      </div>
      {canManageCompany && (
        <p className="text-sm leading-6 text-muted">
          Company-wide employees, other workspaces and archived workspace access
          remain in{" "}
          <Link
            href="/dashboard/company?section=workspaces"
            className="font-semibold text-primary hover:underline"
          >
            Company administration
          </Link>
          .
        </p>
      )}
    </div>
  );
}
