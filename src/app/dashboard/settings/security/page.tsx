import { ActiveSessionsPanel } from "@/features/auth/components/active-sessions-panel";
import { SecurityActionsPanel } from "@/features/auth/components/security-actions-panel";

export default function SecuritySettingsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <SecurityActionsPanel />
      <ActiveSessionsPanel />
    </div>
  );
}
