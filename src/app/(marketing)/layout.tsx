import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PublicHeader } from "@/features/marketing/components/public-header";
import { PublicFooter } from "@/features/marketing/components/public-footer";
import { getSiteOrigin } from "@/features/marketing/metadata/site-metadata";

const origin = getSiteOrigin();
export const metadata: Metadata = {
  title: {
    default: "Cohespace — Work together with a clearer flow",
    template: "%s | Cohespace",
  },
  description:
    "Personal and company workspaces for tasks, teams and conversations, with clear ownership and access.",
  ...(origin ? { metadataBase: new URL(origin) } : {}),
  robots: { index: true, follow: true },
};

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface text-foreground">
      <a
        href="#public-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-ui focus:bg-primary focus:p-3 focus:text-white"
      >
        Skip to content
      </a>
      <PublicHeader />
      <main
        id="public-content"
        tabIndex={-1}
        className="min-w-0 flex-1 scroll-mt-24 outline-none"
      >
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
