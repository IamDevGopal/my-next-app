"use client";
import type { TeamMemberRole } from "@/features/teams/types/team.type";
import { TaskCollection } from "./task-collection";
interface TeamTasksPanelProps {
  accessToken: string;
  currentUserId: string;
  teamId: string;
  teamName: string;
  currentUserRole: TeamMemberRole | null;
}
export function TeamTasksPanel({
  accessToken,
  currentUserId,
  teamId,
  teamName,
  currentUserRole,
}: TeamTasksPanelProps) {
  return (
    <TaskCollection
      accessToken={accessToken}
      currentUserId={currentUserId}
      compact
      key={currentUserId + ":" + teamId}
      heading="Team tasks"
      scope="TEAM"
      subheading="Review your team's tasks and responsibilities."
      team={{ id: teamId, name: teamName, role: currentUserRole }}
    />
  );
}
