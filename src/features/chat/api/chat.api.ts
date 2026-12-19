import { workspaceApiRequest as apiRequest } from "@/features/workspaces/api/workspace-request";
import type {
  BlockedUsersResponseData,
  ChatRequestResponseData,
  ChatRequestsResponseData,
  DirectChatsResponseData,
  MarkReadData,
  MessageResponseData,
  MessagesResponseData,
  UserBlockResponseData,
} from "../types/chat.type";

interface CursorQuery {
  limit?: number;
  cursor?: string | null;
}

export function editDirectMessage(
  accessToken: string,
  chatId: string,
  messageId: string,
  body: string,
  expectedEditedAt: string | null,
) {
  return apiRequest<MessageResponseData>(
    `/direct-chats/${chatId}/messages/${messageId}`,
    {
      method: "PATCH",
      accessToken,
      body: { body, expectedEditedAt },
    },
  );
}

interface ChatRequestsQuery extends CursorQuery {
  status?: string;
  direction?: "sent" | "received";
}

interface MessagesQuery extends CursorQuery {
  before?: string;
}

function toSearchParams(
  query: Record<string, string | number | null | undefined>,
) {
  const params = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });

  return params.toString();
}

export function sendChatRequest(
  accessToken: string,
  recipientId: string,
  message?: string | null,
) {
  return apiRequest<ChatRequestResponseData>("/chat-requests", {
    method: "POST",
    accessToken,
    body: { recipientId, message: message ?? null },
  });
}

export function listChatRequests(
  accessToken: string,
  query: ChatRequestsQuery = {},
  signal?: AbortSignal,
) {
  const params = toSearchParams({ limit: 20, direction: "received", ...query });

  return apiRequest<ChatRequestsResponseData>(`/chat-requests?${params}`, {
    method: "GET",
    accessToken,
    signal,
  });
}

export function acceptChatRequest(accessToken: string, requestId: string) {
  return apiRequest<ChatRequestResponseData>(
    `/chat-requests/${requestId}/accept`,
    { method: "POST", accessToken },
  );
}

export function rejectChatRequest(accessToken: string, requestId: string) {
  return apiRequest<ChatRequestResponseData>(
    `/chat-requests/${requestId}/reject`,
    { method: "POST", accessToken },
  );
}

export function cancelChatRequest(accessToken: string, requestId: string) {
  return apiRequest<ChatRequestResponseData>(
    `/chat-requests/${requestId}/cancel`,
    { method: "POST", accessToken },
  );
}

export function listDirectChats(
  accessToken: string,
  query: CursorQuery = {},
  signal?: AbortSignal,
) {
  const params = toSearchParams({ limit: 20, ...query });

  return apiRequest<DirectChatsResponseData>(`/direct-chats?${params}`, {
    method: "GET",
    accessToken,
    signal,
  });
}

export function sendDirectMessage(
  accessToken: string,
  chatId: string,
  body: string,
  replyToId?: string,
) {
  return apiRequest<MessageResponseData>(`/direct-chats/${chatId}/messages`, {
    method: "POST",
    accessToken,
    body: { body, replyToId },
  });
}

export function listDirectMessages(
  accessToken: string,
  chatId: string,
  query: MessagesQuery = {},
  signal?: AbortSignal,
) {
  const params = toSearchParams({ limit: 20, ...query });

  return apiRequest<MessagesResponseData>(
    `/direct-chats/${chatId}/messages?${params}`,
    { method: "GET", accessToken, signal },
  );
}

export function deleteDirectMessage(
  accessToken: string,
  chatId: string,
  messageId: string,
) {
  return apiRequest<MessageResponseData>(
    `/direct-chats/${chatId}/messages/${messageId}`,
    { method: "DELETE", accessToken },
  );
}

export function markChatRead(
  accessToken: string,
  chatId: string,
  messageIds: string[],
) {
  return apiRequest<MarkReadData>(`/direct-chats/${chatId}/read`, {
    method: "PATCH",
    accessToken,
    body: { messageIds },
  });
}

export function uploadChatAttachment(
  accessToken: string,
  chatId: string,
  file: File,
) {
  const body = new FormData();
  body.append("file", file);

  return apiRequest<MessageResponseData>(
    `/direct-chats/${chatId}/attachments`,
    { method: "POST", accessToken, body },
  );
}

export function blockUser(accessToken: string, userId: string) {
  return apiRequest<UserBlockResponseData>(`/user-blocks/${userId}`, {
    method: "POST",
    accessToken,
  });
}

export function unblockUser(accessToken: string, userId: string) {
  return apiRequest<UserBlockResponseData>(`/user-blocks/${userId}`, {
    method: "DELETE",
    accessToken,
  });
}

export function listBlockedUsers(accessToken: string, signal?: AbortSignal) {
  return apiRequest<BlockedUsersResponseData>("/user-blocks", {
    method: "GET",
    accessToken,
    signal,
  });
}
