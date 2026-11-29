export const sitePages = {
  home: { href: "/", label: "Home", title: "Work together with a clearer flow", description: "TaskFlow brings teams, tasks, conversations and work attachments together. Give every responsibility an owner and every discussion a place." },
  product: { href: "/product", label: "Product", title: "One connected workspace for your team", description: "Explore TaskFlow's team spaces, personal and shared tasks, comments, files, messaging and notifications." },
  solutions: { href: "/solutions", label: "Solutions", title: "A clearer workflow for everyday business", description: "See how TaskFlow supports project coordination, team operations and cross-functional collaboration." },
  howItWorks: { href: "/how-it-works", label: "How it works", title: "From your first account to shared progress", description: "Learn how to create an account, start or join a team, organize tasks and collaborate in TaskFlow." },
  roadmap: { href: "/roadmap", label: "Roadmap", title: "The next chapter of connected teamwork", description: "Explore TaskFlow's direction for meetings, voice calls, video calls and screen sharing. These capabilities are planned." },
  about: { href: "/about", label: "About", title: "Built around the way teams work", description: "Discover the thinking behind TaskFlow: clear responsibilities, work in context and access that follows your role." },
  help: { href: "/help", label: "Help", title: "A useful starting point for your workspace", description: "Find answers about TaskFlow accounts, teams, tasks, attachments and conversations, with direct links to account recovery." },
} as const;

export type PublicPage = keyof typeof sitePages;
export const publicNavigation = Object.values(sitePages).filter(page => page.href !== "/");
