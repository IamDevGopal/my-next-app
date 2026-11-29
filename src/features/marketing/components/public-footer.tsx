import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Brand } from "@/components/shell/brand";

const groups = [
  { title: "Explore", links: [{ label: "Product", href: "/product" }, { label: "Business solutions", href: "/solutions" }, { label: "How it works", href: "/how-it-works" }] },
  { title: "Discover", links: [{ label: "About TaskFlow", href: "/about" }, { label: "Product roadmap", href: "/roadmap" }, { label: "Help & getting started", href: "/help" }] },
  { title: "Your workspace", links: [{ label: "Create an account", href: "/register" }, { label: "Sign in", href: "/login" }, { label: "Open workspace", href: "/dashboard" }] },
];

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div><Link href="/" aria-label="TaskFlow home"><Brand /></Link><p className="mt-5 max-w-xs text-sm leading-7 text-muted">A clearer home for your people, work and conversations.</p><Link href="/register" className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary">Make room for good work<ArrowUpRight aria-hidden="true" className="size-4" /></Link></div>
        {groups.map(group => <nav key={group.title} aria-label={group.title}><h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-foreground">{group.title}</h2><ul className="space-y-2">{group.links.map(link => <li key={link.href}><Link href={link.href} className="inline-flex min-h-9 items-center text-sm text-muted transition hover:text-primary">{link.label}</Link></li>)}</ul></nav>)}
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-6 text-xs text-muted sm:px-8"><p>© {new Date().getUTCFullYear()} TaskFlow</p><p>Work with context. Move with clarity.</p></div>
    </footer>
  );
}
