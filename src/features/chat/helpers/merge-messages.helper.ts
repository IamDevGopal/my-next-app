import type { MessageData, TeamChatMessageData } from "../types/chat.type";

export type ConversationMessage = TeamChatMessageData &
  Partial<Pick<MessageData, "isRead" | "readAt">>;

/* A late HTTP snapshot must not undo a deletion or read receipt already observed. */
export function mergeMessages(
  ...groups: ConversationMessage[][]
): ConversationMessage[] {
  const records = new Map<string, ConversationMessage>();
  for (const group of groups)
    for (const row of group) {
      const prior = records.get(row.id);
      records.set(
        row.id,
        prior?.deletedAt
          ? prior
          : {
              ...row,
              ...(prior?.isRead ? { isRead: true, readAt: prior.readAt } : {}),
            },
      );
    }
  return [...records.values()].sort(
    (a, b) =>
      a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  );
}
