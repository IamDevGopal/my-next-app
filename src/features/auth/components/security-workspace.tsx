"use client";

import { KeyRound, Laptop } from "lucide-react";
import { WorkspaceTabs } from "@/components/ui/workspace-tabs";
import { useWorkspaceLocation } from "@/lib/navigation/use-workspace-location";
import { SecurityActionsPanel } from "./security-actions-panel";
import { ActiveSessionsPanel } from "./active-sessions-panel";

export function SecurityWorkspace() {
  const location = useWorkspaceLocation();
  const section = location.params?.get("view") === "sessions" ? "sessions" : "password";
  return <section className="workspace-panel overflow-hidden"><WorkspaceTabs label="Account security sections" active={section} items={[{ value: "password", label: "Password & access", icon: KeyRound, href: location.href({ view: null }) }, { value: "sessions", label: "Signed-in devices", icon: Laptop, href: location.href({ view: "sessions" }) }]} /><div className="mx-auto max-w-3xl p-4 sm:p-7">{section === "sessions" ? <ActiveSessionsPanel /> : <SecurityActionsPanel />}</div></section>;
}
