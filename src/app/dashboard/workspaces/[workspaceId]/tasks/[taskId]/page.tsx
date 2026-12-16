import { TaskDetailScreen } from "@/features/tasks/components/task-detail-screen";
export default async function WorkspaceTaskPage({
  params,
}: {
  params: Promise<{ workspaceId: string; taskId: string }>;
}) {
  const { workspaceId, taskId } = await params;
  return <TaskDetailScreen key={`${workspaceId}:${taskId}`} taskId={taskId} />;
}
