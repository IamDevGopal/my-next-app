import Link from "next/link";
import { solutions } from "../content/product-content";
import { BenefitList, PageIntro, SignupSection } from "./marketing-sections";

export function SolutionsPage() {
  return (
    <>
      <PageIntro
        eyebrow="Cohespace for business"
        title="Build a clearer path from a request to a result."
        description="Use a connected workspace to make responsibilities visible, reduce repeated updates and keep the detail behind each decision easy to find."
      />
      <nav
        aria-label="Business workflows"
        className="mx-auto mb-14 flex max-w-7xl flex-wrap justify-center gap-3 px-5 sm:px-8"
      >
        {solutions.map((solution) => (
          <Link
            key={solution.id}
            href={"#" + solution.id}
            className="inline-flex min-h-11 items-center gap-2 rounded-ui border border-border px-4 text-sm font-medium text-muted hover:border-primary/20 hover:text-primary"
          >
            <solution.icon aria-hidden="true" className="size-4" />
            {solution.eyebrow}
          </Link>
        ))}
      </nav>
      <div className="mx-auto max-w-7xl space-y-8 px-5 pb-16 sm:px-8 sm:pb-20">
        {solutions.map((solution, index) => (
          <section
            key={solution.id}
            id={solution.id}
            className="grid scroll-mt-28 gap-8 rounded-ui border border-border p-6 sm:p-9 lg:grid-cols-[1.1fr_1fr] lg:gap-14"
          >
            <div>
              <div className="flex items-center gap-3">
                <span className="inline-flex size-11 items-center justify-center rounded-ui bg-primary-soft text-primary">
                  <solution.icon aria-hidden="true" className="size-5" />
                </span>
                <p className="workspace-eyebrow">{solution.eyebrow}</p>
              </div>
              <h2 className="mt-6 max-w-md text-3xl font-semibold leading-tight tracking-tight">
                {solution.title}
              </h2>
              <p className="mt-5 text-base leading-7 text-muted">
                {solution.problem}
              </p>
              <p className="mt-4 text-base font-medium leading-7">
                {solution.outcome}
              </p>
              <Link
                href="/how-it-works"
                className="mt-5 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary"
              >
                See how to get started
              </Link>
            </div>
            <div className="rounded-ui bg-surface-muted/70 p-6 sm:p-7">
              <span className="text-xs font-semibold tabular-nums text-primary">
                WORKFLOW 0{index + 1}
              </span>
              <h3 className="mb-5 mt-3 text-lg font-semibold">
                Put it into practice
              </h3>
              <BenefitList items={solution.steps} />
              <div className="mt-7 rounded-ui border border-border bg-surface p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                  Example scenario
                </p>
                <p className="mt-2 text-base leading-7 text-muted">
                  {solution.example}
                </p>
              </div>
            </div>
          </section>
        ))}
      </div>
      <section className="border-y border-border bg-primary-soft/40">
        <div className="mx-auto max-w-3xl px-5 py-12 text-center sm:px-8">
          <p className="workspace-eyebrow">Start with the outcome</p>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight">
            Give the next responsibility an owner and a place.
          </h2>
          <p className="mt-4 text-base leading-7 text-muted">
            You do not need to move every process at once. Start with a team, a
            real piece of work and the context that helps the next person act.
          </p>
        </div>
      </section>
      <SignupSection />
    </>
  );
}
