export const sitePages = {
  home: {
    href: "/",
    label: "Home",
    title: "Work together with a clearer flow",
    description:
      "Bring tasks, teams and conversations together in personal and company workspaces, with explicit memberships and company-managed employee accounts.",
  },
  product: {
    href: "/product",
    label: "Product",
    title: "Personal focus. Company collaboration. Clear workspace access.",
    description:
      "Explore personal and company workspaces, employee management, tasks, teams, files, messaging and workspace permissions.",
  },
  solutions: {
    href: "/solutions",
    label: "Solutions",
    title: "A clearer workflow for everyday business",
    description:
      "See how Cohespace supports project coordination, team operations and cross-functional collaboration.",
  },
  howItWorks: {
    href: "/how-it-works",
    label: "How it works",
    title: "From your first account to shared progress",
    description:
      "Choose personal signup or company setup, enter your workspace, organize a team and collaborate in Cohespace.",
  },
  roadmap: {
    href: "/roadmap",
    label: "Roadmap",
    title: "The next chapter of connected teamwork",
    description:
      "Explore Cohespace's direction for meetings, voice calls, video calls and screen sharing. These capabilities are planned.",
  },
  about: {
    href: "/about",
    label: "About",
    title: "Built around the way teams work",
    description:
      "Discover the thinking behind Cohespace: clear responsibilities, work in context and access that follows your role.",
  },
  help: {
    href: "/help",
    label: "Help",
    title: "A useful starting point for your workspace",
    description:
      "Find answers about personal and company accounts, employee activation, workspace roles, tasks, attachments and account recovery.",
  },
} as const;

export type PublicPage = keyof typeof sitePages;
export const publicNavigation = Object.values(sitePages).filter(
  (page) => page.href !== "/",
);
