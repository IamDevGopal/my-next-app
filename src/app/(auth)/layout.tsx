import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Layers3,
  ListTodo,
  MessageSquare,
  UsersRound,
} from "lucide-react";
import { Brand } from "@/components/shell/brand";

export const metadata: Metadata = {
  title: "Your account | Cohespace",
  robots: { index: false, follow: false },
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="mx-auto flex h-22 max-w-7xl items-center justify-between px-6 sm:px-10">
        <Link href="/" aria-label="Cohespace home">
          <Brand />
        </Link>
        <Link
          href="/register"
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-primary"
        >
          Create an account
          <ArrowUpRight className="size-4" />
        </Link>
      </header>
      <main className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-12 pt-4 sm:px-10 lg:min-h-[calc(100dvh-9rem)] lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:py-8">
        <section className="hidden pb-8 lg:block">
          <span className="inline-flex items-center gap-2 rounded-ui border border-primary/20 bg-primary-soft px-3 py-1.5 text-xs font-medium text-primary">
            <span className="size-1.5 rounded-full bg-primary" />A clearer way
            to work together
          </span>
          <h2 className="mt-6 max-w-xl text-5xl font-semibold leading-[1.12] tracking-[-.045em]">
            Good work starts
            <br />
            with a <span className="text-primary">clear space.</span>
          </h2>
          <p className="mt-5 max-w-md text-base leading-7 text-muted">
            Bring your teams, tasks and conversations together. Less searching.
            More moving forward.
          </p>
          <div
            aria-hidden="true"
            className="relative mt-10 max-w-lg rounded-ui border border-border bg-surface p-5 shadow-[0_20px_60px_-30px] shadow-foreground/25"
          >
            <div className="flex items-center gap-2 border-b border-border pb-4">
              <Layers3 className="size-4 text-primary" />
              <span className="text-xs font-semibold">
                Everything has its place
              </span>
              <span className="ml-auto flex gap-1">
                <span className="size-1.5 rounded-full bg-slate-200" />
                <span className="size-1.5 rounded-full bg-slate-200" />
                <span className="size-1.5 rounded-full bg-primary/40" />
              </span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                {
                  icon: ListTodo,
                  label: "Tasks",
                  detail: "Plan the next step",
                },
                {
                  icon: UsersRound,
                  label: "Teams",
                  detail: "Bring people together",
                },
                {
                  icon: MessageSquare,
                  label: "Messages",
                  detail: "Keep context close",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-ui bg-surface-muted p-3"
                >
                  <item.icon className="mb-3 size-5 text-primary" />
                  <p className="text-xs font-semibold">{item.label}</p>
                  <p className="mt-1 text-[10px] leading-4 text-muted">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-ui border border-primary/15 bg-primary-soft/50 p-3">
              <span className="flex size-8 items-center justify-center rounded-ui bg-primary-soft text-primary">
                <Check className="size-4" />
              </span>
              <div>
                <p className="text-xs font-semibold">
                  Built around your workflow
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  A place for every task. Context for every conversation.
                </p>
              </div>
            </div>
          </div>
        </section>
        <div className="mx-auto w-full max-w-[460px]">{children}</div>
      </main>
      <footer className="px-6 pb-6 text-center text-xs text-muted">
        Cohespace · A workspace for focused collaboration
      </footer>
    </div>
  );
}
