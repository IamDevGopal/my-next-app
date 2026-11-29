export const CHAT_ATTACHMENT_ACCEPT = ".pdf,.txt,.csv,.png,.jpg,.jpeg,.webp";
const supported = new Set([
  "application/pdf",
  "text/plain",
  "text/csv",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export function validateChatAttachment(file: File): string | null {
  if (file.size === 0 || file.size > 10 * 1024 * 1024)
    return "Choose a non-empty file up to 10 MB.";
  if (!supported.has(file.type))
    return "Supported files: PDF, TXT, CSV, PNG, JPEG and WebP.";
  return null;
}
