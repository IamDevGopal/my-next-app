import { Files, House, ListTodo, MessageSquare, ShieldCheck, UserRound, UsersRound, ContactRound } from "lucide-react";

export const dashboardNavigation = [
  { href: "/dashboard", label: "Overview", group: "Workspace", description: "Your work, people and next steps at a glance.", icon: House, primary: true },
  { href: "/dashboard/tasks", label: "Tasks", group: "Workspace", description: "A clear place for personal tasks, team work and shared responsibilities.", icon: ListTodo, primary: true },
  { href: "/dashboard/files", label: "Files", group: "Workspace", description: "Find the attachments you have shared across tasks, comments and conversations.", icon: Files, primary: true },
  { href: "/dashboard/teams", label: "Teams", group: "Collaboration", description: "Give every team its own space for work, conversations and people.", icon: UsersRound, primary: true },
  { href: "/dashboard/chat", label: "Messages", group: "Collaboration", description: "Keep conversations focused and find the right people to connect with.", icon: MessageSquare, primary: true },
  { href: "/dashboard/people", label: "People", group: "Collaboration", description: "Find colleagues by name or username and build your network.", icon: ContactRound, primary: true },
  { href: "/dashboard/settings/profile", label: "My profile", group: "Account", description: "Manage how you appear to the people you collaborate with.", icon: UserRound, primary: false },
  { href: "/dashboard/settings/security", label: "Security", group: "Account", description: "Manage your password and the devices signed in to your account.", icon: ShieldCheck, primary: false },
] as const;
