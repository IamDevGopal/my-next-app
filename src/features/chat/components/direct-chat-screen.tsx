"use client";

import { useRouter } from "next/navigation";
import { useSession } from "@/features/auth/providers/session-provider";
import { ConversationPanel } from "./conversation-panel";

export function DirectChatScreen({ chatId }: { chatId: string }) {
  const { accessToken, currentUser } = useSession();
  const router = useRouter();
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <ConversationPanel
        key={currentUser.id + ":" + chatId}
        kind="direct"
        id={chatId}
        accessToken={accessToken}
        currentUserId={currentUser.id}
        name="Conversation"
        onBack={() => router.push("/dashboard/chat")}
      />
    </div>
  );
}
