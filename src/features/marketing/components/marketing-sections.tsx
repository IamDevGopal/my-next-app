import Link from "next/link";
import { WorkspaceArtwork } from "@/components/ui/workspace-artwork";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import type { ReactNode } from "react";

export const primaryLinkClass =
  "inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover";
export const secondaryLinkClass =
  "inline-flex min-h-12 items-center justify-center gap-3 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-foreground transition hover:bg-surface-muted";

export function PageIntro({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <section className="mx-auto max-w-4xl px-5 pb-12 pt-14 text-center sm:px-8 sm:pb-16 sm:pt-20">
      <p className="workspace-eyebrow">{eyebrow}</p>
      <h1 className="mt-5 text-4xl font-semibold leading-[1.12] tracking-[-.045em] sm:text-5xl lg:text-6xl">
        {title}
      </h1>
      <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
        {description}
      </p>
      {children ? <div className="mt-8">{children}</div> : null}
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-10 max-w-2xl">
      <p className="workspace-eyebrow">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-[-.035em] sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-base leading-7 text-muted">{description}</p>
      ) : null}
    </div>
  );
}

export function TextLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary hover:underline"
    >
      {children}
      <ArrowUpRight aria-hidden="true" className="size-4" />
    </Link>
  );
}

export function BenefitList({ items }: { items: readonly string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li
          key={item}
          className="flex items-start gap-3 text-sm leading-6 text-muted"
        >
          <Check
            aria-hidden="true"
            className="mt-1 size-4 shrink-0 text-primary"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function SignupSection() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
      <div className="relative overflow-hidden rounded-3xl bg-[#0b352d] px-6 py-12 text-center text-white sm:px-12 sm:py-16">
        <WorkspaceArtwork className="absolute inset-y-0 right-0 h-full w-[min(80%,48rem)] text-emerald-200 opacity-10 [mask-image:linear-gradient(to_right,transparent,black_50%)] sm:opacity-20" />
        <p className="relative text-xs font-semibold uppercase tracking-[.14em] text-emerald-300">
          Start with a clearer workspace
        </p>
        <h2 className="relative mx-auto mt-4 max-w-2xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
          Give your next piece of work a place to move forward.
        </h2>
        <p className="relative mx-auto mt-5 max-w-xl text-sm leading-7 text-emerald-50/75">
          Create your account, bring your team together and keep the
          conversation connected to the work.
        </p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/register"
            className="inline-flex min-h-12 items-center gap-3 rounded-xl bg-white px-5 text-sm font-semibold text-[#0b352d] transition hover:bg-emerald-50"
          >
            Create an account
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-12 items-center rounded-xl border border-white/25 px-5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Already a member? Sign in
          </Link>
        </div>
      </div>
    </section>
  );
}
