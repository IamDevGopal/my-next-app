"use client";

import { ConversationPanel } from "./conversation-panel";

export function TeamChatPanel({
  accessToken,
  teamId,
  currentUserId,
  teamName,
}: {
  accessToken: string;
  teamId: string;
  currentUserId: string;
  teamName: string;
}) {
  return (
    <ConversationPanel
      key={currentUserId + ":" + teamId}
      kind="team"
      id={teamId}
      accessToken={accessToken}
      currentUserId={currentUserId}
      name={teamName}
    />
  );
}
