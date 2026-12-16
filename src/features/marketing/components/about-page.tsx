import { Compass, Layers3, ShieldCheck, Target } from "lucide-react";
import { PageIntro, SignupSection, TextLink } from "./marketing-sections";

const principles = [
  {
    title: "Clarity over clutter",
    body: "People should be able to find the next step without working through a wall of unrelated controls.",
    icon: Compass,
  },
  {
    title: "Context stays with the work",
    body: "The task, its discussion and its supporting files should help the next person understand what matters.",
    icon: Layers3,
  },
  {
    title: "Responsibility has a shape",
    body: "Ownership, membership and permissions should make the boundaries of collaboration easier to understand.",
    icon: ShieldCheck,
  },
];

export function AboutPage() {
  return (
    <>
      <PageIntro
        eyebrow="About Cohespace"
        title="Good teamwork needs a clearer shared space."
        description="Cohespace is a business collaboration and work coordination tool built around a simple idea: people should know what needs doing, who owns it and where to find the context."
      />
      <section className="mx-auto grid max-w-7xl items-start gap-10 px-5 pb-16 sm:px-8 sm:pb-20 lg:grid-cols-[.8fr_1.2fr] lg:gap-20">
        <div className="rounded-ui bg-primary-soft/60 p-8 sm:p-10">
          <Target aria-hidden="true" className="size-10 text-primary" />
          <p className="workspace-eyebrow mt-8">The purpose</p>
          <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight">
            Make it easier for people to move work forward together.
          </h2>
        </div>
        <div className="space-y-5 text-base leading-8 text-muted">
          <p>
            Everyday work carries more than a task name. There is a request
            behind it, a person responsible for the next step, a conversation
            that explains a decision and a file that provides the detail.
          </p>
          <p>
            When those pieces become scattered, even a small handoff can begin
            with another search. Cohespace brings them into personal and company
            workspaces. Personal identities stay independent; companies manage
            their employees and explicitly assign workspace access. Teams, tasks
            and conversations live within those boundaries.
          </p>
          <p>
            The product direction grows from that foundation. Meetings, calls
            and screen sharing are planned as future ways to connect people
            around their work.
          </p>
          <TextLink href="/roadmap">See where Cohespace is heading</TextLink>
        </div>
      </section>
      <section className="border-y border-border bg-surface-muted/50">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="workspace-eyebrow">The principles behind the product</p>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight">
            A useful workspace should feel understandable.
          </h2>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {principles.map((item) => (
              <article
                key={item.title}
                className="rounded-ui border border-border bg-surface p-6"
              >
                <item.icon
                  aria-hidden="true"
                  className="mb-6 size-6 text-primary"
                />
                <h3 className="text-lg font-semibold tracking-tight">
                  {item.title}
                </h3>
                <p className="mt-3 text-base leading-7 text-muted">
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <SignupSection />
    </>
  );
}
