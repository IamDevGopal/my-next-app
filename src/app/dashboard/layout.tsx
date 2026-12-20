import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DashboardBoundary } from "@/components/shell/dashboard-boundary";
import { TooltipProvider } from "@/components/ui/tooltip-provider";
import { SessionProvider } from "@/features/auth/providers/session-provider";
import { CommunicationProvider } from "@/features/communication/providers/communication-provider";
import { MeetingCreationProvider } from "@/features/communication/providers/meeting-creation-provider";

export const metadata: Metadata = {
  title: "Workspace | Cohespace",
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <CommunicationProvider>
        <MeetingCreationProvider>
          <DashboardBoundary>{children}</DashboardBoundary>
        </MeetingCreationProvider>
        <TooltipProvider />
      </CommunicationProvider>
    </SessionProvider>
  );
}
