import {
  Files,
  House,
  ListTodo,
  MessageSquare,
  ShieldCheck,
  UserRound,
  UsersRound,
  ContactRound,
} from "lucide-react";

export const dashboardNavigation = [
  {
    href: "/dashboard",
    label: "Overview",
    group: "Workspace",
    description: "Your work, people and next steps at a glance.",
    icon: House,
    iconClassName: "bg-sky-50 text-sky-700",
    primary: true,
  },
  {
    href: "/dashboard/tasks",
    label: "Tasks",
    group: "Workspace",
    description:
      "A clear place for personal tasks, team work and shared responsibilities.",
    icon: ListTodo,
    iconClassName: "bg-emerald-50 text-emerald-700",
    primary: true,
  },
  {
    href: "/dashboard/files",
    label: "Files",
    group: "Workspace",
    description:
      "Find the attachments you have shared across tasks, comments and conversations.",
    icon: Files,
    iconClassName: "bg-violet-50 text-violet-700",
    primary: true,
  },
  {
    href: "/dashboard/teams",
    label: "Teams",
    group: "Collaboration",
    description:
      "Give every team its own space for work, conversations and people.",
    icon: UsersRound,
    iconClassName: "bg-blue-50 text-blue-700",
    primary: true,
  },
  {
    href: "/dashboard/chat",
    label: "Messages",
    group: "Collaboration",
    description:
      "Keep conversations focused and find the right people to connect with.",
    icon: MessageSquare,
    iconClassName: "bg-teal-50 text-teal-700",
    primary: true,
  },
  {
    href: "/dashboard/people",
    label: "People",
    group: "Collaboration",
    description: "Find colleagues by name or username and build your network.",
    icon: ContactRound,
    iconClassName: "bg-indigo-50 text-indigo-700",
    primary: true,
  },
  {
    href: "/dashboard/settings/profile",
    label: "My profile",
    group: "Account",
    description: "Manage how you appear to the people you collaborate with.",
    icon: UserRound,
    iconClassName: "bg-amber-50 text-amber-700",
    primary: false,
  },
  {
    href: "/dashboard/settings/security",
    label: "Security",
    group: "Account",
    description:
      "Manage your password and the devices signed in to your account.",
    icon: ShieldCheck,
    iconClassName: "bg-rose-50 text-rose-700",
    primary: false,
  },
] as const;
