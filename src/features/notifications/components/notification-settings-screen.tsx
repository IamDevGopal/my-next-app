"use client";

import { useSession } from "@/features/auth/providers/session-provider";
import { NotificationSettings } from "./notification-settings";
import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";

export function NotificationSettingsScreen() {
  const { accessToken, sessionVersion } = useSession();
  const workspace = useWorkspace();
  return (
    <div className="workspace-panel max-w-4xl">
      <NotificationSettings
        key={`${sessionVersion}:${workspace.id}`}
        accessToken={accessToken}
      />
    </div>
  );
}
