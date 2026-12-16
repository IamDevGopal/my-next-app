"use client";
import { useSession } from "@/features/auth/providers/session-provider";
import { TasksWorkspace } from "@/features/tasks/components/tasks-workspace";
export default function WorkspaceTasksPage() {
  const { accessToken, currentUser } = useSession();
  return (
    <TasksWorkspace accessToken={accessToken} currentUserId={currentUser.id} />
  );
}
