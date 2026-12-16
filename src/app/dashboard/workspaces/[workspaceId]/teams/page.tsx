"use client";
import { useSession } from "@/features/auth/providers/session-provider";
import { TeamsWorkspace } from "@/features/teams/components/teams-workspace";
import { useUserPresence } from "@/features/presence/providers/presence-provider";
export default function WorkspaceTeamsPage() {
  const { accessToken, currentUser, sessionVersion } = useSession();
  const isUserOnline = useUserPresence();
  return (
    <TeamsWorkspace
      accessToken={accessToken}
      currentUserId={currentUser.id}
      sessionVersion={sessionVersion}
      isUserOnline={isUserOnline}
    />
  );
}
