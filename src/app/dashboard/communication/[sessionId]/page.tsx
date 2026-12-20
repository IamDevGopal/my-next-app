import { notFound, redirect } from "next/navigation";
import { z } from "zod";
export default async function LegacyCommunicationSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  if (!z.string().uuid().safeParse(sessionId).success) notFound();
  redirect("/dashboard/meetings/" + sessionId);
}
