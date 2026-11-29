import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/shell/dashboard-shell";
import { SessionProvider } from "@/features/auth/providers/session-provider";
import { PresenceProvider } from "@/features/presence/providers/presence-provider";

export const metadata: Metadata = { title: "Workspace | TaskFlow", robots: { index: false, follow: false } };

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <PresenceProvider>
        <DashboardShell>{children}</DashboardShell>
      </PresenceProvider>
    </SessionProvider>
  );
}
