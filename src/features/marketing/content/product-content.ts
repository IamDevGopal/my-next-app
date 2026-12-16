import {
  Bell,
  Building2,
  Files,
  ListChecks,
  MessageSquare,
  MonitorUp,
  Phone,
  ShieldCheck,
  UserRound,
  UsersRound,
  Video,
} from "lucide-react";

export const accountPaths = [
  {
    id: "personal",
    title: "Your personal workspace",
    description:
      "A place for your own tasks, notes and priorities. Invite another personal account when you want to collaborate; they choose whether to accept.",
    icon: UserRound,
    details: [
      "Your own personal identity and workspace",
      "Collaboration by invitation and acceptance",
      "Profile, password and signed-in device controls",
    ],
    href: "/register",
    action: "Create a personal account",
  },
  {
    id: "company",
    title: "Your company, organized",
    description:
      "Set up a company with email and domain verification. Provision employee accounts, assign workspace access and keep company work within its own environment.",
    icon: Building2,
    details: [
      "Company-managed employee identities",
      "Company-owned workspaces and assigned roles",
      "Employee, domain, session and audit controls",
    ],
    href: "/company/register",
    action: "Set up your company",
  },
] as const;

export const capabilities = [
  {
    id: "workspaces",
    title: "The right environment for your work",
    description:
      "Choose a personal or company workspace before opening its tasks, people and conversations. Membership determines which environments you can enter.",
    icon: Building2,
    details: [
      "Separate personal and company environments",
      "Explicit workspace memberships",
      "Workspace-specific tasks, people, files and chat",
    ],
  },
  {
    id: "teams",
    title: "Bring a team together",
    description:
      "Create teams within your selected workspace for a project or shared responsibility. Invite eligible workspace members or review their join requests.",
    icon: UsersRound,
    details: [
      "Teams within an admitted workspace",
      "Invitations and join requests",
      "Owner, Editor and Viewer roles",
    ],
  },
  {
    id: "tasks",
    title: "Work with clear ownership",
    description:
      "Organize personal, team and shared tasks within the selected workspace. Make the next step clear with an assignee, priority, due date and checklist.",
    icon: ListChecks,
    details: [
      "Personal, team and shared tasks",
      "Assignments, priorities and due dates",
      "Checklists, labels and task activity",
    ],
  },
  {
    id: "context",
    title: "Context stays with the work",
    description:
      "Discuss the details where the task lives. Keep replies and attachments connected to the decision they support.",
    icon: Files,
    details: [
      "Task discussions and replies",
      "Attachments on tasks and comments",
      "A library of your existing work attachments",
    ],
  },
  {
    id: "messages",
    title: "Conversations with a purpose",
    description:
      "Connect with eligible people in your current workspace through accepted chat requests, or discuss shared work in team chat.",
    icon: MessageSquare,
    details: [
      "Request-based direct conversations",
      "Shared team chat",
      "Message attachments, read receipts and presence",
    ],
  },
  {
    id: "updates",
    title: "Stay close to what changes",
    description:
      "Review workspace notifications and follow them back to the relevant work. Use preferences and task reminders to stay connected to what needs attention.",
    icon: Bell,
    details: [
      "Workspace notification inbox",
      "Links back to the work",
      "Notification preferences and task reminders",
    ],
  },
  {
    id: "company",
    title: "Company access you can manage",
    description:
      "Company owners and delegated administrators manage employees, domains and workspace assignments from the company console. Content access still requires workspace membership.",
    icon: Building2,
    details: [
      "Employee provisioning and activation",
      "Workspace lifecycle and ownership transfer",
      "Company activity, audit and operations views",
    ],
  },
  {
    id: "access",
    title: "Permissions with a clear purpose",
    description:
      "Workspace roles, team roles and task permissions work together. Manage your profile and signed-in devices while company administrators govern managed accounts.",
    icon: ShieldCheck,
    details: [
      "Workspace Owner, Admin, Member and Viewer roles",
      "Additional team and resource permissions",
      "Profile, private avatars and session controls",
    ],
  },
] as const;

export const solutions = [
  {
    id: "project-coordination",
    eyebrow: "Project coordination",
    title: "Keep the next handoff clear.",
    problem:
      "The brief is in one conversation, the latest file is somewhere else, and no one is sure who owns the next step.",
    outcome:
      "Give the project a team within its workspace, with tasks, owners and supporting discussion together.",
    icon: ListChecks,
    steps: [
      "Enter your workspace and create a project team.",
      "Break work into tasks with owners and due dates.",
      "Use checklists and comments to carry the handoff forward.",
    ],
    example:
      "A website launch: plan the copy, review the design, share files and track the work through completion.",
  },
  {
    id: "team-operations",
    eyebrow: "Company operations",
    title: "Give company work a clear home.",
    problem:
      "Employees need access to the right work without mixing company responsibilities with their separate personal accounts.",
    outcome:
      "Use company-managed accounts and explicit workspace assignments to organize people and work.",
    icon: UsersRound,
    steps: [
      "Verify the company email and domain during setup.",
      "Provision employees and let each activate their account.",
      "Assign workspace roles and review activity from the company console.",
    ],
    example:
      "An operations team: capture a request, assign responsibility, attach the relevant document and discuss the resolution.",
  },
  {
    id: "cross-functional-work",
    eyebrow: "Cross-functional work",
    title: "Give collaboration a common language.",
    problem:
      "Sharing a goal should not mean opening every workspace or exposing unrelated company information.",
    outcome:
      "Collaborate with admitted workspace members and give each task the access it needs.",
    icon: MessageSquare,
    steps: [
      "Use task sharing and assignments within the selected workspace.",
      "Discuss decisions in task comments or accepted direct conversations.",
      "Keep files attached to the work they explain.",
    ],
    example:
      "A product handoff: share requirements, clarify questions with a colleague and keep review notes on the task.",
  },
] as const;

export const workflow = [
  {
    id: "account",
    number: "01",
    title: "Choose how you want to start",
    description:
      "Create and email-verify a personal account for your own workspace. For company work, use company setup with email and DNS domain verification; employees join through an activation invitation.",
    outcome: "The right identity for the work you own.",
    href: "/help#company",
    action: "Understand account options",
  },
  {
    id: "workspace",
    number: "02",
    title: "Enter your workspace",
    description:
      "After signing in, choose an environment from Your workspaces. Personal owners invite collaborators who explicitly accept. Company administrators assign eligible employees and workspace roles.",
    outcome: "A clear boundary around people and resources.",
    href: "/help#workspaces",
    action: "Understand workspace access",
  },
  {
    id: "plan",
    number: "03",
    title: "Turn plans into next steps",
    description:
      "Create tasks or organize a team within your selected workspace. Add context, assign responsibility and choose the priority, due date or checklist that helps the work move.",
    outcome: "Work that people can follow.",
    href: "/product#tasks",
    action: "Explore task tools",
  },
  {
    id: "collaborate",
    number: "04",
    title: "Keep progress in context",
    description:
      "Discuss tasks in comments, attach supporting files and use workspace conversations. Notifications bring you back to the work, with access checked as you go.",
    outcome: "Less searching for the latest update.",
    href: "/product#messages",
    action: "Explore collaboration",
  },
] as const;

/* Roadmap status is product direction, not an available feature or a release commitment. */
export const plannedCapabilities = [
  {
    id: "meetings",
    title: "Meetings & rooms",
    description:
      "A future place to bring a team together for a live discussion, with the work behind the conversation close at hand.",
    icon: UsersRound,
  },
  {
    id: "voice",
    title: "Voice calls",
    description:
      "The direction is to move from an ongoing conversation into a voice call when talking is the clearest next step.",
    icon: Phone,
  },
  {
    id: "video",
    title: "Video calls",
    description:
      "Face-to-face collaboration is planned as another way for people and teams to connect around their work.",
    icon: Video,
  },
  {
    id: "screen-sharing",
    title: "Screen sharing",
    description:
      "Showing a document, a design or a problem live is part of the future communication direction.",
    icon: MonitorUp,
  },
] as const;

interface HelpTopic {
  id: string;
  title: string;
  questions: readonly {
    question: string;
    answer: string;
    href?: string;
    action?: string;
  }[];
}

export const helpTopics: readonly HelpTopic[] = [
  {
    id: "account",
    title: "Personal accounts",
    questions: [
      {
        question: "How do I start with a personal account?",
        answer:
          "Register with an email address that is not claimed by a company, verify your email and sign in. Cohespace creates your personal workspace. Company work uses a separate company-managed identity.",
        href: "/register",
        action: "Create a personal account",
      },
      {
        question: "I forgot my password. What should I do?",
        answer:
          "Use password recovery and follow the instructions sent to your account email. Keep recovery links private.",
        href: "/forgot-password",
        action: "Recover your account",
      },
      {
        question: "Where can I request another verification email?",
        answer:
          "Use the verification email page for personal registration. Company applicants use company verification; employees activate through their company invitation.",
        href: "/resend-verification",
        action: "Request a personal verification email",
      },
    ],
  },
  {
    id: "company",
    title: "Companies & employees",
    questions: [
      {
        question: "How do I set up a company?",
        answer:
          "Start company registration, verify the applicant email and publish the supplied DNS TXT record for your exact domain. Complete domain verification and choose your password. Then sign in normally to manage the company.",
        href: "/company/register",
        action: "Set up a company",
      },
      {
        question: "How do employees get access?",
        answer:
          "A company owner or authorized administrator provisions an employee account. The employee follows the one-use activation link and chooses a password. Workspace access is assigned separately; an email domain alone does not grant content access.",
      },
      {
        question: "Can a company account join another company's workspace?",
        answer:
          "A managed account belongs to one company and can only be assigned to that company's workspaces. It has no independent personal workspace and cannot join a personal workspace. Personal and company identities remain separate.",
      },
      {
        question: "Where do company administrators work?",
        answer:
          "After signing in with an authorized company account, open the company console to manage employees, domains, workspace assignments and company activity. Company administration does not automatically grant access to workspace content.",
      },
    ],
  },
  {
    id: "workspaces",
    title: "Workspaces & access",
    questions: [
      {
        question: "How do I select or switch a workspace?",
        answer:
          "Open Your workspaces after sign-in and select an available environment. Tasks, teams, people, files, chat and notifications belong to the selected workspace. Return to the workspace list to choose another assigned environment.",
      },
      {
        question: "How does personal collaboration work?",
        answer:
          "The personal workspace owner invites an existing verified personal account by email from People. The recipient accepts the invitation from their dashboard before access is granted. Company-managed accounts cannot accept these invitations.",
      },
      {
        question: "What do workspace roles mean?",
        answer:
          "Owner, Admin, Member and Viewer describe authority within a workspace. Viewers cannot change work content. Team roles and task permissions add further restrictions. Company role and workspace membership are separate responsibilities.",
      },
    ],
  },
  {
    id: "teams",
    title: "Teams & permissions",
    questions: [
      {
        question: "How do I join a team?",
        answer:
          "First enter an assigned workspace. A team there may invite you or allow membership requests through discovery. Its joining policy controls the options. Review invitations and requests in the Teams inbox.",
      },
      {
        question: "Are team roles the same as workspace roles?",
        answer:
          "They are separate. Teams use Owner, Editor and Viewer roles inside a workspace. Both workspace access and the team's resource rules apply, so a team role cannot override a workspace restriction.",
      },
    ],
  },
  {
    id: "work",
    title: "Tasks & attachments",
    questions: [
      {
        question: "Can I bring archived work back?",
        answer:
          "Include archived records in Tasks, or choose Archived in the Teams filter. Eligible task editors and team owners can restore their work. Company workspace administrators can restore archived workspaces from company administration. Deleted messages and attachments cannot be restored.",
      },
      {
        question: "Can I track work without a team?",
        answer:
          "Yes. Create a personal task within your current workspace. Personal, team and shared task views organize work inside that environment; a personal task in a company workspace remains company workspace data.",
      },
      {
        question: "Where do I upload and find work files?",
        answer:
          "Attach a file to a task, comment or message. My Files browses existing attachments in the current workspace and supports previews or downloads where access permits. It is not a standalone upload drive.",
      },
      {
        question: "Where should a task discussion happen?",
        answer:
          "Open the task's Discussion section for comments and replies. Keep decisions and supporting attachments with the task so the next person can find their context.",
      },
    ],
  },
  {
    id: "communication",
    title: "Messages & updates",
    questions: [
      {
        question: "Can I reply to an earlier message?",
        answer:
          "Use Reply on a direct or team message to quote its context in your next text message. Scroll upward to load earlier messages without leaving the conversation.",
      },
      {
        question: "Can I message anyone directly?",
        answer:
          "Direct messaging starts with a chat request accepted by another eligible person in your current workspace. Team chat follows team membership. Blocking controls are available in messaging.",
      },
      {
        question: "How do I follow work updates?",
        answer:
          "Use the workspace notification bell and follow an update to its task, team or conversation. Notification preferences control available channels; browser notifications also require browser permission.",
      },
      {
        question: "Are meetings, calls and screen sharing available?",
        answer:
          "These are planned capabilities. The roadmap explains the direction without promising a release date.",
        href: "/roadmap",
        action: "Explore the roadmap",
      },
    ],
  },
] as const;
