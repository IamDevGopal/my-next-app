import { notFound, redirect } from "next/navigation";
import { z } from "zod";

export default async function WorkspaceDestinationPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  if (!z.string().uuid().safeParse(teamId).success) notFound();
  redirect("/dashboard/teams?tab=chat&team=" + encodeURIComponent(teamId));
}
