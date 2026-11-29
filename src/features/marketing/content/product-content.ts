import { Bell, Files, ListChecks, MessageSquare, MonitorUp, Phone, ShieldCheck, UsersRound, Video } from "lucide-react";

export const capabilities = [
  { id: "teams", title: "A space for every team", description: "Keep a team's tasks, conversations and people in one organized workspace. Use invitations and join requests to bring the right people in.", icon: UsersRound, details: ["Dedicated team workspaces", "Invitations and join requests", "Owner, Editor and Viewer roles"] },
  { id: "tasks", title: "Work with clear ownership", description: "Turn a request into a task with an owner, a priority and a next step. Separate personal work, team tasks and work shared with you.", icon: ListChecks, details: ["Personal, team and shared tasks", "Assignments, priorities and due dates", "Checklists, labels and task activity"] },
  { id: "context", title: "Context stays with the work", description: "Discuss the details where the task lives. Keep replies and attachments connected to the decision they support.", icon: Files, details: ["Task discussions and replies", "Attachments on tasks and comments", "A library of your existing work attachments"] },
  { id: "messages", title: "Conversations with a purpose", description: "Connect through accepted chat requests or talk in a shared team space. Move from a question to the work behind it.", icon: MessageSquare, details: ["Request-based direct conversations", "Shared team chat", "Message attachments and read receipts"] },
  { id: "updates", title: "Stay close to what changes", description: "Find relevant work updates in your notification inbox and follow them back to their task, team or conversation.", icon: Bell, details: ["In-app notification inbox", "Links back to the work", "Notification preferences"] },
  { id: "access", title: "Access follows responsibility", description: "Team membership and resource permissions shape the actions each person can take. Manage your own profile and signed-in devices.", icon: ShieldCheck, details: ["Team roles and resource permissions", "Account and profile settings", "Signed-in device management"] },
] as const;

export const solutions = [
  { id: "project-coordination", eyebrow: "Project coordination", title: "Keep the next handoff clear.", problem: "The brief is in one conversation, the latest file is somewhere else, and no one is sure who owns the next step.", outcome: "Give the work a shared home, with tasks, owners and supporting discussion together.", icon: ListChecks, steps: ["Create a team space for the project.", "Break work into tasks with owners and due dates.", "Use checklists and comments to carry the handoff forward."], example: "A website launch: plan the copy, review the design, share files and track the work through completion." },
  { id: "team-operations", eyebrow: "Team operations", title: "Make everyday work easier to follow.", problem: "Small requests arrive throughout the day. Updates get repeated, and useful context disappears into scattered messages.", outcome: "Bring requests into a visible task workflow and keep team conversations alongside it.", icon: UsersRound, steps: ["Organize people around a team workspace.", "Make responsibilities and priorities visible in tasks.", "Follow updates through the notification inbox."], example: "An operations team: capture a request, assign responsibility, attach the relevant document and discuss the resolution." },
  { id: "cross-functional-work", eyebrow: "Cross-functional work", title: "Give collaboration a common language.", problem: "Different teams contribute to the same outcome, but each conversation starts with another search for context.", outcome: "Share the relevant work and connect the people involved, while keeping permissions explicit.", icon: MessageSquare, steps: ["Use task sharing and assignments for the people involved.", "Discuss decisions in task comments or accepted direct conversations.", "Keep files attached to the work they explain."], example: "A product handoff: share requirements, clarify questions with a colleague and keep review notes on the task." },
] as const;

export const workflow = [
  { id: "account", number: "01", title: "Make the workspace yours", description: "Create your account, follow the email verification steps and add the profile details your teammates will recognize.", outcome: "Your own place to start work.", href: "/register", action: "Create an account" },
  { id: "team", number: "02", title: "Bring the right people together", description: "Create a team or join an existing one through its invitation or joining process. Your membership role determines your available team actions.", outcome: "A shared space with a clear purpose.", href: "/help#teams", action: "Understand team access" },
  { id: "plan", number: "03", title: "Turn plans into next steps", description: "Create a personal or team task. Add context, assign responsibility and choose the priority, due date or checklist that helps the work move.", outcome: "Work that people can follow.", href: "/product#tasks", action: "Explore task tools" },
  { id: "collaborate", number: "04", title: "Keep progress in context", description: "Ask questions in comments, attach the relevant files and use conversations to stay connected. Follow notifications back to the work.", outcome: "Less searching for the latest update.", href: "/product#messages", action: "Explore collaboration" },
] as const;

/* Roadmap status is product direction, not an available feature or a release commitment. */
export const plannedCapabilities = [
  { id: "meetings", title: "Meetings & rooms", description: "A future place to bring a team together for a live discussion, with the work behind the conversation close at hand.", icon: UsersRound },
  { id: "voice", title: "Voice calls", description: "The direction is to move from an ongoing conversation into a voice call when talking is the clearest next step.", icon: Phone },
  { id: "video", title: "Video calls", description: "Face-to-face collaboration is planned as another way for people and teams to connect around their work.", icon: Video },
  { id: "screen-sharing", title: "Screen sharing", description: "Showing a document, a design or a problem live is part of the future communication direction.", icon: MonitorUp },
] as const;

interface HelpTopic {
  id: string;
  title: string;
  questions: readonly { question: string; answer: string; href?: string; action?: string }[];
}

export const helpTopics: readonly HelpTopic[] = [
  { id: "account", title: "Your account", questions: [
    { question: "How do I start using TaskFlow?", answer: "Create an account, follow the email verification instructions and sign in. Your workspace brings together your personal tasks, team spaces, conversations and account settings.", href: "/register", action: "Create an account" },
    { question: "I forgot my password. What should I do?", answer: "Use the password recovery page and follow the instructions sent to your email address. Keep recovery links private.", href: "/forgot-password", action: "Recover your account" },
    { question: "Where can I request another verification email?", answer: "Use the verification email page with the address you registered. Check your inbox and spam folder for the next steps.", href: "/resend-verification", action: "Request a verification email" },
  ] },
  { id: "teams", title: "Teams & access", questions: [
    { question: "How do I join a team?", answer: "A team may invite you, or allow you to request membership through discovery. The team's joining policy controls the options available. Review your invitations and requests in the Teams inbox." },
    { question: "What do Owner, Editor and Viewer mean?", answer: "They describe your authority within a team. Owners manage team settings and membership. Editors can collaborate on team work. Viewers can review team resources. The actions available on a particular task or conversation also follow its own permissions." },
    { question: "Where do I find my current workspace section?", answer: "The sidebar groups navigation into Workspace, Collaboration and Account. The page heading, selected team or conversation and local section links show where you are." },
  ] },
  { id: "work", title: "Tasks & attachments", questions: [
    { question: "Can I track work without a team?", answer: "Yes. Personal tasks have their own workspace. Team tasks and tasks shared with you are separate views, so your individual work can stay distinct from collaboration." },
    { question: "Where do I upload and find work files?", answer: "Attach a file to its task, comment or message. Files lets you browse existing attachments, see their source context and preview or download them where access permits. It is not a standalone upload drive." },
    { question: "Where should a task discussion happen?", answer: "Open the task's Discussion section for comments and replies. Keep the question, decision and supporting attachment with the task so the next person can find the context." },
  ] },
  { id: "communication", title: "Messages & updates", questions: [
    { question: "Can I message anyone directly?", answer: "Direct messaging starts with a chat request that the other person accepts. Team conversations follow team access. Blocking controls are available in the messaging workspace." },
    { question: "How do I follow work updates?", answer: "Open the notification bell to review your inbox and follow an update to its task, team or conversation. Notification settings control the available channels; browser notifications also need your browser's permission." },
    { question: "Are meetings, calls and screen sharing available?", answer: "These are planned capabilities, not current workspace features. The roadmap explains the direction without promising a release date.", href: "/roadmap", action: "Explore the roadmap" },
  ] },
] as const;
