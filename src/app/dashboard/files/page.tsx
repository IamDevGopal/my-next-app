"use client";

import { useSession } from "@/features/auth/providers/session-provider";
import { FilesWorkspace } from "@/features/files/components/files-workspace";

export default function FilesWorkspacePage() {
  const { accessToken } = useSession();

  return <FilesWorkspace accessToken={accessToken} />;
}
