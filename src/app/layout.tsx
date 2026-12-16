import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ApiActivityIndicator } from "@/lib/http/api-activity-indicator";
import { TooltipProvider } from "@/components/ui/tooltip-provider";
import { ConfirmationProvider } from "@/components/ui/confirmation-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Cohespace",
  description:
    "People, work and conversations. Together. Organize tasks, teams and collaboration in personal and company workspaces.",
};

/**
 * Retained historical build workaround. Client hooks alone do not require
 * dynamic rendering. Narrowing this setting needs an authorized reproduction
 * of the original build failure against the installed Next.js version.
 */
export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ApiActivityIndicator />
        <ConfirmationProvider>
          {children}
          <TooltipProvider />
        </ConfirmationProvider>
      </body>
    </html>
  );
}
