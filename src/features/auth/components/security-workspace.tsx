"use client";

import { KeyRound, Laptop, ShieldCheck } from "lucide-react";
import { WorkspaceIntro } from "@/components/ui/workspace-intro";
import { WorkspaceTabs } from "@/components/ui/workspace-tabs";
import { useWorkspaceLocation } from "@/lib/navigation/use-workspace-location";
import { SecurityActionsPanel } from "./security-actions-panel";
import { ActiveSessionsPanel } from "./active-sessions-panel";

export function SecurityWorkspace() {
  const location = useWorkspaceLocation();
  const section =
    location.params?.get("view") === "sessions" ? "sessions" : "password";
  return (
    <div className="min-w-0 space-y-6">
      <WorkspaceIntro
        artwork="security"
        eyebrow="Personal account"
        title="Your account security"
        description="Manage your password, review signed-in devices and stay in control of account access."
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3 py-2 text-xs font-medium text-primary">
          <ShieldCheck aria-hidden="true" className="size-5" />
          Account access
        </span>
      </WorkspaceIntro>
      <section className="workspace-panel overflow-hidden">
        <WorkspaceTabs
          label="Account security sections"
          active={section}
          items={[
            {
              value: "password",
              label: "Password & access",
              icon: KeyRound,
              href: location.href({ view: null }),
            },
            {
              value: "sessions",
              label: "Signed-in devices",
              icon: Laptop,
              href: location.href({ view: "sessions" }),
            },
          ]}
        />
        <div className="mx-auto max-w-3xl p-4 sm:p-7">
          {section === "sessions" ? (
            <ActiveSessionsPanel />
          ) : (
            <SecurityActionsPanel />
          )}
        </div>
      </section>
    </div>
  );
}
