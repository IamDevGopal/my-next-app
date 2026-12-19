"use client";

import { ConversationPanel } from "./conversation-panel";

export function TeamChatPanel({
  accessToken,
  teamId,
  currentUserId,
  teamName,
  canModerate = false,
  expanded,
  onToggleExpanded,
}: {
  accessToken: string;
  teamId: string;
  currentUserId: string;
  teamName: string;
  canModerate?: boolean;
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
      canModerate={canModerate}
      expanded={expanded}
      onToggleExpanded={onToggleExpanded}
    />
  );
}
