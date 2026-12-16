import Link from "next/link";
import { KeyRound, Mail, Plus, UserRound } from "lucide-react";
import { helpTopics } from "../content/product-content";
import { PageIntro, TextLink } from "./marketing-sections";

export function HelpPage() {
  return (
    <>
      <PageIntro
        eyebrow="Help & getting started"
        title="Find your way. Keep your work moving."
        description="A practical guide to personal and company accounts, workspace access and everyday collaboration."
      />
      <section
        aria-label="Account shortcuts"
        className="mx-auto grid max-w-7xl gap-4 px-5 pb-14 sm:grid-cols-2 lg:grid-cols-4 sm:px-8"
      >
        {[
          {
            title: "Personal signup",
            body: "Start a workspace of your own.",
            href: "/register",
            icon: UserRound,
          },
          {
            title: "Company setup",
            body: "Verify a domain and manage employees.",
            href: "/company/register",
            icon: UserRound,
          },
          {
            title: "Recover access",
            body: "Reset a forgotten password.",
            href: "/forgot-password",
            icon: KeyRound,
          },
          {
            title: "Verify your email",
            body: "Request another verification email.",
            href: "/resend-verification",
            icon: Mail,
          },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group rounded-ui border border-border p-5 transition hover:border-indigo-200 hover:bg-primary-soft/30"
          >
            <item.icon
              aria-hidden="true"
              className="mb-4 size-5 text-primary"
            />
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">{item.title}</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-muted">{item.body}</p>
          </Link>
        ))}
      </section>
      <div className="mx-auto grid max-w-7xl gap-8 px-5 pb-20 sm:px-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
        <aside>
          <nav
            aria-label="Help topics"
            className="space-y-1 rounded-ui border border-border bg-surface-muted/40 p-4 lg:sticky lg:top-28"
          >
            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted">
              Browse by topic
            </p>
            {helpTopics.map((topic) => (
              <Link
                key={topic.id}
                href={"#" + topic.id}
                className="block rounded-ui px-3 py-3 text-sm font-medium text-muted hover:bg-white hover:text-primary"
              >
                {topic.title}
              </Link>
            ))}
          </nav>
        </aside>
        <div className="space-y-12">
          {helpTopics.map((topic) => (
            <section key={topic.id} id={topic.id} className="scroll-mt-28">
              <h2 className="mb-5 text-xl font-semibold tracking-tight">
                {topic.title}
              </h2>
              <div className="divide-y divide-border overflow-hidden rounded-ui border border-border">
                {topic.questions.map((question) => (
                  <details
                    key={question.question}
                    className="group px-5 sm:px-6"
                  >
                    <summary className="flex min-h-16 list-none items-center justify-between gap-5 py-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                      <span>{question.question}</span>
                      <Plus
                        aria-hidden="true"
                        className="size-4 shrink-0 text-primary transition group-open:rotate-45"
                      />
                    </summary>
                    <div className="pb-6 pr-5">
                      <p className="text-base leading-7 text-muted">
                        {question.answer}
                      </p>
                      {question.href ? (
                        <TextLink href={question.href}>
                          {question.action ?? "Learn more"}
                        </TextLink>
                      ) : null}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ))}
          <div className="rounded-ui bg-primary-soft/60 p-6">
            <h2 className="text-lg font-semibold">
              Prefer a step-by-step starting point?
            </h2>
            <p className="mt-3 text-base leading-7 text-muted">
              The walkthrough takes you from your account to a workspace, a team
              and a useful collaboration workflow.
            </p>
            <TextLink href="/how-it-works">
              Follow the getting-started walkthrough
            </TextLink>
          </div>
        </div>
      </div>
    </>
  );
}
