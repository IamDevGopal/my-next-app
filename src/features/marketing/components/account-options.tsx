import Link from "next/link";
import { accountPaths } from "../content/product-content";
import { BenefitList, SectionHeading } from "./marketing-sections";

export function AccountOptions() {
  return (
    <section
      id="get-started"
      className="mx-auto max-w-7xl scroll-mt-28 px-5 py-16 sm:px-8 sm:py-20"
    >
      <SectionHeading
        eyebrow="Two ways to get started"
        title="Your work. Your company's work. A clear home for each."
        description="Choose a personal account for independent work, or set up a company to manage employees and company-owned workspaces."
      />
      <div className="grid gap-6 md:grid-cols-2">
        {accountPaths.map((option) => (
          <article
            key={option.id}
            className="flex flex-col rounded-ui border border-border bg-surface p-6 sm:p-9"
          >
            <option.icon
              aria-hidden="true"
              className="mb-6 size-8 text-primary"
            />
            <h3 className="text-2xl font-semibold tracking-tight">
              {option.title}
            </h3>
            <p className="mb-6 mt-4 text-base leading-7 text-muted">
              {option.description}
            </p>
            <div className="flex-1">
              <BenefitList items={option.details} />
            </div>
            <Link
              href={option.href}
              className="mt-8 inline-flex min-h-12 items-center justify-center rounded-ui bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              {option.action}
            </Link>
          </article>
        ))}
      </div>
      <p className="mt-5 text-sm leading-6 text-muted">
        Invited employees: use the activation link from your company, then sign
        in with your company account.
      </p>
    </section>
  );
}
