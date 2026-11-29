import { notFound, redirect } from "next/navigation";
import { z } from "zod";

export default async function WorkspaceDestinationPage({ params }: { params: Promise<{ chatId: string }> }) {
  const { chatId } = await params;
  if (!z.string().uuid().safeParse(chatId).success) notFound();
  redirect("/dashboard/chat?chat=" + encodeURIComponent(chatId));
}
