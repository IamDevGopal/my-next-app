import type { ReactNode } from "react";
import { WorkspaceProvider } from "@/features/workspaces/providers/workspace-provider";
export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return (
    <WorkspaceProvider key={workspaceId} workspaceId={workspaceId}>
      {children}
    </WorkspaceProvider>
  );
}
