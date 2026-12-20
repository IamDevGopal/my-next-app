import type { MeetingMessage } from "../types/meeting-chat.type";
/* Polling, activity invalidations and cursor pages must preserve newer edits and receipts. */
export function mergeMeetingMessages(
  current: MeetingMessage[],
  incoming: MeetingMessage[],
): MeetingMessage[] {
  const messages = new Map(current.map((m) => [m.id, m]));
  for (const next of incoming) {
    const previous = messages.get(next.id);
    const newest =
      previous && previous.version > next.version ? previous : next;
    messages.set(next.id, {
      ...newest,
      readCount: Math.max(previous?.readCount ?? 0, next.readCount ?? 0),
    });
  }
  return [...messages.values()]
    .map((message) => {
      const parent = message.replyTo
        ? messages.get(message.replyTo.id)
        : undefined;
      return parent
        ? {
            ...message,
            replyTo: {
              ...message.replyTo!,
              body: parent.deletedAt ? "" : parent.body.slice(0, 240),
              deleted: Boolean(parent.deletedAt),
            },
          }
        : message;
    })
    .sort((a, b) =>
      BigInt(a.sequence) < BigInt(b.sequence)
        ? -1
        : BigInt(a.sequence) > BigInt(b.sequence)
          ? 1
          : 0,
    );
}
