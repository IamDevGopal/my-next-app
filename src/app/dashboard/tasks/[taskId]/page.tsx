import { TaskDetailScreen } from "@/features/tasks/components/task-detail-screen";

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ taskId: string }>;
}) {
  const { taskId } = await params;
  return <TaskDetailScreen key={taskId} taskId={taskId} />;
}
