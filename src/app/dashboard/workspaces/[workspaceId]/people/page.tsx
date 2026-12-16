import { redirect } from "next/navigation";

export default async function WorkspacePeoplePage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  redirect(
    `/dashboard/workspaces/${encodeURIComponent(workspaceId)}/settings?section=members`,
  );
}
