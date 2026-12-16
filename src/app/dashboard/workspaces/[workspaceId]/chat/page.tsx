"use client";

import { useSession } from "@/features/auth/providers/session-provider";
import { ChatWorkspace } from "@/features/chat/components/chat-workspace";
import { useUserPresence } from "@/features/presence/providers/presence-provider";

export default function WorkspaceChatPage() {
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
