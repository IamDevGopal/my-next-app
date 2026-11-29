import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { capabilities, plannedCapabilities } from "../content/product-content";
import { PageIntro, SectionHeading, SignupSection } from "./marketing-sections";

export function RoadmapPage() {
  return (
    <>
      <PageIntro eyebrow="The TaskFlow roadmap" title="Keep the work connected. Bring the conversation closer." description="TaskFlow starts with teams, tasks and everyday collaboration. The next direction is a richer communication layer around that work.">
        <p className="mx-auto max-w-xl rounded-xl border border-border bg-surface-muted px-4 py-3 text-xs leading-6 text-muted">Meetings, voice/video calls and screen sharing are planned capabilities. They are not currently available. Scope and timing may change.</p>
      </PageIntro>
      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 sm:pb-20">
        <SectionHeading eyebrow="In the workspace today" title="The foundation for shared progress." description="Start with the tools for organizing work, sharing context and staying connected." />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{capabilities.map(feature => <Link key={feature.id} href={"/product#" + feature.id} className="flex items-center gap-3 rounded-xl border border-border p-4 transition hover:border-emerald-200 hover:bg-primary-soft/40"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary"><Check aria-hidden="true" className="size-4" /></span><span className="flex-1 text-sm font-medium">{feature.title}</span><ArrowUpRight aria-hidden="true" className="size-4 text-slate-400" /></Link>)}</div>
      </section>
      <section className="border-y border-border bg-surface-muted/50"><div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <SectionHeading eyebrow="Planned communication capabilities" title="More ways to work through it together." description="A direction for the future, with each capability clearly separate from the current workspace." />
        <div className="grid gap-5 md:grid-cols-2">{plannedCapabilities.map(feature => <article key={feature.id} id={feature.id} className="scroll-mt-28 rounded-2xl border border-border bg-surface p-6 sm:p-8"><div className="flex items-center justify-between gap-4"><span className="flex size-12 items-center justify-center rounded-xl bg-surface-muted text-primary"><feature.icon aria-hidden="true" className="size-6" /></span><span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800">Planned</span></div><h2 className="mt-6 text-xl font-semibold tracking-tight">{feature.title}</h2><p className="mt-3 text-sm leading-7 text-muted">{feature.description}</p></article>)}</div>
      </div></section>
      <SignupSection />
    </>
  );
}
