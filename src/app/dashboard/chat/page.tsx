"use client";

import { useSession } from "@/features/auth/providers/session-provider";
import { useUserPresence } from "@/features/presence/providers/presence-provider";
import { ChatWorkspace } from "@/features/chat/components/chat-workspace";

export default function ChatWorkspacePage() {
  const { accessToken, currentUser } = useSession();
  const isUserOnline = useUserPresence();
  return (
    <ChatWorkspace
      accessToken={accessToken}
      currentUserId={currentUser.id}
      isUserOnline={isUserOnline}
    />
  );
}
