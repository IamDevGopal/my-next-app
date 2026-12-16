import { downloadWorkspaceBlob as downloadApiBlob } from "@/features/workspaces/api/workspace-request";

export async function downloadAttachment(
  path: string,
  token: string,
  fileName: string,
): Promise<void> {
  await downloadApiBlob(path, token, fileName);
}
