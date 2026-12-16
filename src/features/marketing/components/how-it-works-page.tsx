import Link from "next/link";
import { CheckCircle2, HelpCircle } from "lucide-react";
import { workflow } from "../content/product-content";
import {
  PageIntro,
  primaryLinkClass,
  secondaryLinkClass,
  SignupSection,
  TextLink,
} from "./marketing-sections";

export function HowItWorksPage() {
  return (
    <>
      <PageIntro
        eyebrow="From hello to shared progress"
        title="A simple start. A clearer way to keep going."
        description="Choose a personal account or company setup, enter the right workspace and make the next piece of work easy to follow."
      >
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/register" className={primaryLinkClass}>
            Personal signup
          </Link>
          <Link href="/company/register" className={secondaryLinkClass}>
            Company setup
          </Link>
          <Link href="/login" className={secondaryLinkClass}>
            Sign in to your workspace
          </Link>
        </div>
      </PageIntro>
      <div className="mx-auto max-w-5xl space-y-6 px-5 pb-16 sm:px-8 sm:pb-20">
        {workflow.map((step) => (
          <section
            key={step.id}
            id={step.id}
            className="grid scroll-mt-28 gap-6 rounded-ui border border-border p-6 sm:p-8 md:grid-cols-[5rem_1fr]"
          >
            <span className="flex size-14 items-center justify-center rounded-ui bg-primary-soft text-lg font-semibold text-primary">
              {step.number}
            </span>
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">
                {step.title}
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
                {step.description}
              </p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-ui bg-surface-muted px-3 py-2 text-xs font-medium text-muted">
                <CheckCircle2
                  aria-hidden="true"
                  className="size-4 text-primary"
                />
                {step.outcome}
              </div>
              <div className="mt-3">
                <TextLink href={step.href}>{step.action}</TextLink>
              </div>
            </div>
          </section>
        ))}
      </div>
      <section className="border-y border-border bg-surface-muted/50">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-6 px-5 py-10 sm:px-8">
          <div className="flex items-start gap-4">
            <HelpCircle
              aria-hidden="true"
              className="mt-1 size-6 text-primary"
            />
            <div>
              <h2 className="text-lg font-semibold">
                A question along the way?
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Find account recovery links and practical answers about the
                workspace.
              </p>
            </div>
          </div>
          <TextLink href="/help">Open the help guide</TextLink>
        </div>
      </section>
      <SignupSection />
    </>
  );
}
