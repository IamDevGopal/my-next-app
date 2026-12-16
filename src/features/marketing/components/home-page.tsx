import Link from "next/link";
import { WorkspaceArtwork } from "@/components/ui/workspace-artwork";
import {
  Check,
  Layers3,
  ListChecks,
  MessageSquare,
  MonitorUp,
  UsersRound,
  Video,
} from "lucide-react";
import { capabilities, solutions } from "../content/product-content";
import {
  primaryLinkClass,
  secondaryLinkClass,
  SectionHeading,
  SignupSection,
  TextLink,
} from "./marketing-sections";
import { WorkspacePreview } from "./workspace-preview";
import { ProductTour } from "./product-tour";
import { AccountOptions } from "./account-options";

export function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-primary-soft via-surface to-surface">
        <WorkspaceArtwork className="absolute inset-y-0 right-0 h-full w-[min(85%,64rem)] text-primary opacity-10 [mask-image:linear-gradient(to_right,transparent,black_45%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 sm:pt-20 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:pb-24 lg:pt-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-ui border border-primary/20 bg-surface px-3 py-1.5 text-xs font-medium text-primary">
              <span className="size-1.5 rounded-full bg-primary" />A clearer
              flow for everyday teamwork
            </p>
            <h1 className="mt-6 text-[2.75rem] font-semibold leading-[1.06] tracking-[-.05em] sm:text-6xl lg:text-[4.25rem]">
              Less scattered work.
              <br />
              <span className="text-primary">More shared progress.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-8 text-muted sm:text-lg">
              Bring tasks, people and conversations together in personal and
              company workspaces. Keep ownership clear, give each person the
              right access and keep context with the work.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className={primaryLinkClass}>
                Create a personal account
              </Link>
              <Link href="/company/register" className={secondaryLinkClass}>
                Set up your company
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
              {[
                "Clear responsibilities",
                "Context in one place",
                "Purposeful conversations",
              ].map((text) => (
                <span key={text} className="inline-flex items-center gap-1.5">
                  <Check aria-hidden="true" className="size-3.5 text-primary" />
                  {text}
                </span>
              ))}
            </div>
          </div>
          <div className="relative min-w-0">
            <WorkspacePreview />
          </div>
        </div>
      </section>

      <AccountOptions />

      <section
        aria-label="The Cohespace approach"
        className="mx-auto grid max-w-7xl gap-6 px-5 py-10 sm:grid-cols-3 sm:px-8 sm:py-12"
      >
        {[
          {
            icon: ListChecks,
            title: "Plan with purpose",
            body: "Turn an intention into a clear next step.",
          },
          {
            icon: UsersRound,
            title: "Work with your people",
            body: "Choose a workspace, then organize its teams.",
          },
          {
            icon: MessageSquare,
            title: "Keep the conversation close",
            body: "Put the context beside the work.",
          },
        ].map((item) => (
          <div key={item.title} className="flex items-start gap-3">
            <item.icon
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-primary"
            />
            <div>
              <h2 className="text-sm font-semibold">{item.title}</h2>
              <p className="mt-1 text-sm leading-6 text-muted">{item.body}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="border-y border-border bg-surface-muted/50">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <SectionHeading
            eyebrow="Work, with the pieces connected"
            title="A place for the plan. And everything around it."
            description="Cohespace helps connect the responsibility, conversation and supporting detail behind your team's work."
          />
          <ProductTour />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <SectionHeading
            eyebrow="Made for the way work happens"
            title="Bring clarity to the everyday."
          />
          <TextLink href="/product">See the product</TextLink>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {capabilities.map((feature) => (
            <article
              key={feature.id}
              className="rounded-ui border border-border bg-surface p-6"
            >
              <span className="mb-6 inline-flex size-11 items-center justify-center rounded-ui bg-primary-soft text-primary">
                <feature.icon aria-hidden="true" className="size-5" />
              </span>
              <h3 className="text-base font-semibold">{feature.title}</h3>
              <p className="mt-3 text-base leading-7 text-muted">
                {feature.description}
              </p>
              <TextLink href={"/product#" + feature.id}>
                Explore this capability
              </TextLink>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-surface-muted">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <SectionHeading
            eyebrow="Business use cases"
            title="Different teams. A shared need for clarity."
            description="Use the workspace around the outcome you are trying to achieve."
          />
          <div className="grid gap-5 lg:grid-cols-3">
            {solutions.map((solution) => (
              <Link
                key={solution.id}
                href={"/solutions#" + solution.id}
                className="group flex flex-col rounded-ui border border-border bg-surface p-6 transition hover:border-primary/20 hover:shadow-md"
              >
                <solution.icon
                  aria-hidden="true"
                  className="mb-6 size-6 text-primary"
                />
                <p className="workspace-eyebrow">{solution.eyebrow}</p>
                <h3 className="mt-3 text-xl font-semibold leading-7 tracking-tight">
                  {solution.title}
                </h3>
                <p className="mt-3 flex-1 text-base leading-7 text-muted">
                  {solution.outcome}
                </p>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  Explore the workflow
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="grid items-center gap-10 rounded-ui border border-border bg-surface p-6 sm:p-10 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <span className="rounded-ui bg-surface-muted px-3 py-1 text-[11px] font-semibold text-muted">
              Planned capabilities
            </span>
            <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-tight">
              The conversation is just getting started.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-7 text-muted">
              Meetings, voice and video calls, and screen sharing are part of
              Cohespace&apos;s future direction. Explore what is planned for a
              more connected workspace.
            </p>
            <TextLink href="/roadmap">Explore the roadmap</TextLink>
          </div>
          <div
            aria-hidden="true"
            className="flex items-center justify-center gap-4 rounded-ui bg-gradient-to-br from-primary-soft to-surface-muted p-10"
          >
            {[Video, MonitorUp, Layers3].map((Icon, index) => (
              <span
                key={index}
                className="flex size-16 items-center justify-center rounded-ui border border-white bg-white/80 text-primary shadow-sm"
              >
                <Icon className="size-7" />
              </span>
            ))}
          </div>
        </div>
      </section>
      <SignupSection />
    </>
  );
}
