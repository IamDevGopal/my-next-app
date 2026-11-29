"use client";

import { useSession } from "@/features/auth/providers/session-provider";
import { TasksWorkspace } from "@/features/tasks/components/tasks-workspace";

export default function TasksWorkspacePage() {
  const { accessToken, currentUser } = useSession();

  return (
    <TasksWorkspace accessToken={accessToken} currentUserId={currentUser.id} />
  );
}
