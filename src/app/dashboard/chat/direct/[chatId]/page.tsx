import { notFound } from "next/navigation";
import { z } from "zod";
import { DirectChatScreen } from "@/features/chat/components/direct-chat-screen";

export default async function DirectChatPage({
  params,
}: {
  params: Promise<{ chatId: string }>;
}) {
  const { chatId } = await params;
  if (!z.string().uuid().safeParse(chatId).success) notFound();
  return <DirectChatScreen chatId={chatId} />;
}
