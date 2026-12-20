import type { DirectoryMember } from "./communication.type";
export interface MeetingAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
}
export interface MeetingMessage {
  sequence: string;
  id: string;
  authorId: string;
  author?: DirectoryMember;
  body: string;
  version: number;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  readCount: number;
  replyTo: {
    id: string;
    authorId: string;
    authorName: string;
    body: string;
    deleted: boolean;
  } | null;
  attachment: MeetingAttachment | null;
}
export interface MeetingChatPage {
  messages: MeetingMessage[];
  nextCursor: string | null;
  readOnly: boolean;
  typing: { id: string; name: string }[];
}
