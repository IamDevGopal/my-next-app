import { notFound } from "next/navigation";
import { SessionPage } from "@/features/communication/components/session-page";
import { z } from "zod";
export default async function MeetingPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { sessionId } = await params;
  if (!z.string().uuid().safeParse(sessionId).success) notFound();
  const { media } = await searchParams;
  return (
    <SessionPage
      key={sessionId}
      id={sessionId}
      preferredMedia={
        media === "video" ? "video" : media === "audio" ? "audio" : undefined
      }
    />
  );
}
