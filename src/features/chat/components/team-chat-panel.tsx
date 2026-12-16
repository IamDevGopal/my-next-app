"use client";

import { ConversationPanel } from "./conversation-panel";

export function TeamChatPanel({
  accessToken,
  teamId,
  currentUserId,
  teamName,
  expanded,
  onToggleExpanded,
}: {
  accessToken: string;
  teamId: string;
  currentUserId: string;
  teamName: string;
  expanded?: boolean;
  onToggleExpanded?: () => void;
}) {
  return (
    <ConversationPanel
      key={currentUserId + ":" + teamId}
      kind="team"
      id={teamId}
      accessToken={accessToken}
      currentUserId={currentUserId}
      name={teamName}
      expanded={expanded}
      onToggleExpanded={onToggleExpanded}
    />
  );
}
