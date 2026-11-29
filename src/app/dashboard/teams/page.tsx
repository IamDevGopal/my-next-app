"use client";

import { useSession } from "@/features/auth/providers/session-provider";
import { useUserPresence } from "@/features/presence/providers/presence-provider";
import { TeamsWorkspace } from "@/features/teams/components/teams-workspace";

export default function TeamsWorkspacePage() {
  const { accessToken, currentUser } = useSession();
  const isUserOnline = useUserPresence();
  return (
    <TeamsWorkspace
      accessToken={accessToken}
      currentUserId={currentUser.id}
      isUserOnline={isUserOnline}
    />
  );
}
