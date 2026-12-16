import Link from "next/link";
import { Check, Layers3 } from "lucide-react";
import { capabilities } from "../content/product-content";
import {
  BenefitList,
  PageIntro,
  primaryLinkClass,
  SectionHeading,
  SignupSection,
  TextLink,
} from "./marketing-sections";
import { ProductTour } from "./product-tour";
import { AccountOptions } from "./account-options";

export function ProductPage() {
  return (
    <>
      <PageIntro
        eyebrow="The Cohespace workspace"
        title="One place for the work. Room for the whole conversation."
        description="Organize independent work in a personal workspace, or manage employees and projects in company-owned workspaces. Keep tasks, conversations and access within the right environment."
      >
        <Link href="#get-started" className={primaryLinkClass}>
          Choose your workspace
        </Link>
      </PageIntro>
      <AccountOptions />
      <div className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 sm:pb-20">
        <ProductTour />
      </div>
      <section className="border-y border-border bg-surface-muted/50">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <SectionHeading
            eyebrow="In the workspace"
            title="The essentials, thoughtfully connected."
            description="Explore the capabilities that support the way people plan, discuss and complete work."
          />
          <nav
            aria-label="Product capabilities"
            className="mb-10 flex flex-wrap gap-2"
          >
            {capabilities.map((feature) => (
              <Link
                key={feature.id}
                href={"#" + feature.id}
                className="inline-flex min-h-10 items-center gap-2 rounded-ui border border-border bg-surface px-4 text-xs font-semibold capitalize text-muted hover:border-indigo-200 hover:text-primary"
              >
                <feature.icon aria-hidden="true" className="size-3.5" />
                {feature.id}
              </Link>
            ))}
          </nav>
          <div className="grid gap-5 lg:grid-cols-2">
            {capabilities.map((feature) => (
              <article
                key={feature.id}
                id={feature.id}
                className="scroll-mt-28 rounded-ui border border-border bg-surface p-6 sm:p-8"
              >
                <span className="inline-flex size-12 items-center justify-center rounded-ui bg-primary-soft text-primary">
                  <feature.icon aria-hidden="true" className="size-5" />
                </span>
                <h2 className="mt-6 text-xl font-semibold tracking-tight">
                  {feature.title}
                </h2>
                <p className="mb-6 mt-3 text-base leading-7 text-muted">
                  {feature.description}
                </p>
                <BenefitList items={feature.details} />
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl items-start gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-2">
        <div>
          <Layers3 aria-hidden="true" className="size-8 text-primary" />
          <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-tight">
            What makes the flow different?
          </h2>
          <p className="mt-5 max-w-lg text-base leading-7 text-muted">
            The value is in how the pieces connect: a shared place for the next
            step, the person responsible and the conversation that explains it.
          </p>
          <TextLink href="/solutions">See it in a business workflow</TextLink>
        </div>
        <div className="space-y-6">
          {[
            {
              title: "Start with the work",
              body: "Tasks give the conversation a purpose and a place to return to.",
            },
            {
              title: "Keep personal and shared work clear",
              body: "Personal and company identities have separate environments. Task views organize individual, team and shared work within each workspace.",
            },
            {
              title: "Make access explicit",
              body: "Membership and resource permissions shape what each person can do.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex gap-4 border-b border-border pb-6"
            >
              <Check
                aria-hidden="true"
                className="mt-1 size-5 shrink-0 text-primary"
              />
              <div>
                <h3 className="text-base font-semibold">{item.title}</h3>
                <p className="mt-2 text-base leading-7 text-muted">
                  {item.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="border-y border-border bg-primary-soft/40">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-8 sm:px-8">
          <div>
            <p className="workspace-eyebrow">Looking ahead</p>
            <h2 className="mt-2 text-lg font-semibold">
              Meetings, calls and screen sharing are planned.
            </h2>
            <p className="mt-2 text-sm text-muted">
              Explore the direction for the next communication layer.
            </p>
          </div>
          <TextLink href="/roadmap">View the roadmap</TextLink>
        </div>
      </section>
      <SignupSection />
    </>
  );
}
