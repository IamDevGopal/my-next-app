import {
  Bell,
  Building2,
  Settings,
  Files,
  House,
  Layers3,
  ListTodo,
  MessageSquare,
  Video,
  ShieldCheck,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export interface DashboardDestination {
  href: string;
  label: string;
  group: "Workspaces" | "Workspace" | "Organization" | "Account" | "Meetings";
  description: string;
  icon: LucideIcon;
  iconClassName: string;
}

/*
 * Keep page metadata available even when its destination lives in the account
 * menu or workspace switcher. Workspace links require an admitted environment.
 */
export function getDashboardNavigation(
  workspaceId: string | undefined,
  canManageCompany: boolean,
): DashboardDestination[] {
  const destinations: DashboardDestination[] = [
    {
      href: "/dashboard/meetings",
      label: "Meetings",
      group: "Meetings",
      description: "Voice, video, screen sharing and meetings.",
      icon: Video,
      iconClassName: "bg-primary-soft text-primary",
    },
    {
      href: "/dashboard/workspaces",
      label: "Your workspaces",
      group: "Workspaces",
      description:
        "Choose a personal or company workspace to continue your work.",
      icon: Layers3,
      iconClassName: "bg-primary-soft text-primary",
    },
  ];
  if (workspaceId) {
    const base = "/dashboard/workspaces/" + workspaceId;
    destinations.push(
      {
        href: base,
        label: "Overview",
        group: "Workspace",
        description: "Your work, people and next steps in this workspace.",
        icon: House,
        iconClassName: "bg-primary-soft text-primary",
      },
      {
        href: base + "/tasks",
        label: "Tasks",
        group: "Workspace",
        description:
          "Plan personal tasks, coordinate team work and follow shared responsibilities.",
        icon: ListTodo,
        iconClassName: "bg-primary-soft text-primary",
      },
      {
        href: base + "/files",
        label: "Files",
        group: "Workspace",
        description:
          "Browse attachments you can access from this workspace's tasks, comments and conversations.",
        icon: Files,
        iconClassName: "bg-primary-soft text-primary",
      },
      {
        href: base + "/chat",
        label: "Direct messages",
        group: "Workspace",
        description:
          "Manage one-to-one conversations, chat requests and blocked users in this workspace. Find team chat inside each team.",
        icon: MessageSquare,
        iconClassName: "bg-primary-soft text-primary",
      },
      {
        href: base + "/teams",
        label: "Teams",
        group: "Workspace",
        description: "Open a team for its tasks, team chat and team members.",
        icon: UsersRound,
        iconClassName: "bg-primary-soft text-primary",
      },
      {
        href: base + "/settings",
        label: "Workspace settings",
        group: "Workspace",
        description:
          "Review members, manage permitted workspace access and find invitations.",
        icon: Settings,
        iconClassName: "bg-primary-soft text-primary",
      },
    );
  }
  if (canManageCompany) {
    destinations.push({
      href: "/dashboard/company",
      label: "Company administration",
      group: "Organization",
      description:
        "Manage employees, domains and company-owned workspace access.",
      icon: Building2,
      iconClassName: "bg-primary-soft text-primary",
    });
  }
  destinations.push(
    {
      href: "/dashboard/settings/profile",
      label: "My profile",
      group: "Account",
      description:
        "Manage your details, profile photo and personal preferences.",
      icon: UserRound,
      iconClassName: "bg-primary-soft text-primary",
    },
    {
      href: workspaceId
        ? `/dashboard/workspaces/${workspaceId}/settings/notifications`
        : "/dashboard/settings/notifications",
      label: "Notification settings",
      group: "Account",
      description:
        "Choose how you receive notifications and manage browser push on your devices.",
      icon: Bell,
      iconClassName: "bg-primary-soft text-primary",
    },
    {
      href: "/dashboard/settings/security",
      label: "Security",
      group: "Account",
      description:
        "Manage your password and the devices signed in to your account.",
      icon: ShieldCheck,
      iconClassName: "bg-primary-soft text-primary",
    },
  );
  return destinations;
}
