import type { MessageData, TeamChatMessageData } from "../types/chat.type";

export type ConversationMessage = TeamChatMessageData &
  Partial<Pick<MessageData, "isRead" | "readAt">>;

/* Late HTTP/socket snapshots cannot undo a deletion, newer edit or read receipt. */
export function mergeMessages(
  ...groups: ConversationMessage[][]
): ConversationMessage[] {
  const records = new Map<string, ConversationMessage>();
  for (const group of groups)
    for (const row of group) {
      const prior = records.get(row.id);
      const latest =
        prior && !row.deletedAt && (prior.editedAt ?? "") > (row.editedAt ?? "")
          ? prior
          : row;
      records.set(
        row.id,
        prior?.deletedAt
          ? prior
          : {
              ...latest,
              ...(prior?.isRead || row.isRead
                ? { isRead: true, readAt: row.readAt ?? prior?.readAt }
                : {}),
            },
      );
    }
  return [...records.values()]
    .map((row) => {
      const parent = row.replyTo ? records.get(row.replyTo.id) : undefined;
      return parent && row.replyTo
        ? {
            ...row,
            replyTo: {
              ...row.replyTo,
              body: parent.deletedAt
                ? null
                : (parent.body?.slice(0, 240) ?? null),
              deletedAt: parent.deletedAt,
            },
          }
        : row;
    })
    .sort(
      (a, b) =>
        a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    );
}
