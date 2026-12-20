import { MeetingsHub } from "@/features/communication/components/meetings-hub";
import { z } from "zod";
export default async function MeetingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = await searchParams;
  const uuid = (value: unknown) => {
    const result = z.string().uuid().safeParse(value);
    return result.success ? result.data : "";
  };
  return (
    <MeetingsHub
      key={JSON.stringify(q)}
      initialWorkspaceId={uuid(q.workspaceId)}
      initialCompanyId={uuid(q.companyId)}
      initialTeamId={uuid(q.teamId)}
      initialTitle={typeof q.title === "string" ? q.title.slice(0, 180) : ""}
      scheduling={q.schedule === "true"}
    />
  );
}
