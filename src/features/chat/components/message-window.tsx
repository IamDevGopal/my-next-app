"use client";

import { ConversationPanel } from "./conversation-panel";

interface MessageWindowProps {
  accessToken: string;
  chatId: string;
  currentUserId: string;
  participantName: string;
  participantAvatar: string | null;
  participantId: string;
  isUserOnline: (userId: string) => boolean;
  onBack: () => void;
  canSend?: boolean;
  onActivity?: () => void;
  onError: (error: string | null) => void;
  expanded?: boolean;
  onToggleExpanded?: () => void;
}

export function MessageWindow(props: MessageWindowProps) {
  return (
    <ConversationPanel
      key={props.currentUserId + ":" + props.chatId}
      kind="direct"
      id={props.chatId}
      accessToken={props.accessToken}
      currentUserId={props.currentUserId}
      name={props.participantName}
      participantId={props.participantId}
      avatar={props.participantAvatar}
      online={props.isUserOnline(props.participantId)}
      onBack={props.onBack}
      canSend={props.canSend}
      onActivity={props.onActivity}
      expanded={props.expanded}
      onToggleExpanded={props.onToggleExpanded}
    />
  );
}
