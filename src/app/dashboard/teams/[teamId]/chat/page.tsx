import { notFound } from "next/navigation";
import { z } from "zod";
import { TeamDestinationScreen } from "@/features/teams/components/team-destination-screen";

export default async function TeamDestinationPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  if (!z.string().uuid().safeParse(teamId).success) notFound();
  return <TeamDestinationScreen teamId={teamId} chatOnly />;
}
