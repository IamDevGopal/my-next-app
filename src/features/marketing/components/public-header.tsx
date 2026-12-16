"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Brand } from "@/components/shell/brand";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { publicNavigation, sitePages } from "../content/site-navigation";

export function PublicHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1280px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label="Cohespace home">
          <Brand />
        </Link>
        <nav
          aria-label="Explore Cohespace"
          className="hidden items-center gap-1 xl:flex"
        >
          {publicNavigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={
                "rounded-ui px-3 py-2 text-sm font-medium transition " +
                (pathname === item.href
                  ? "bg-primary-soft text-primary"
                  : "text-muted hover:bg-surface-muted hover:text-foreground")
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/login"
            className="hidden min-h-10 items-center px-3 text-sm font-semibold text-muted hover:text-primary sm:inline-flex"
          >
            Sign in
          </Link>
          <Link
            href="/#get-started"
            className="inline-flex min-h-10 items-center gap-2 rounded-ui bg-primary px-3.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            Get started
          </Link>
          <span className="xl:hidden">
            <IconButton
              label="Open site menu"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Menu className="size-5" />
            </IconButton>
          </span>
        </div>
      </div>
      {open ? (
        <Dialog label="Explore Cohespace" onClose={() => setOpen(false)}>
          <div className="absolute inset-y-0 right-0 flex w-[min(24rem,100vw)] flex-col overflow-y-auto bg-surface shadow-xl">
            <div className="flex h-20 shrink-0 items-center justify-between border-b border-border px-6">
              <Link
                href="/"
                onClick={() => setOpen(false)}
                aria-label="Cohespace home"
              >
                <Brand />
              </Link>
              <IconButton
                label="Close site menu"
                onClick={() => setOpen(false)}
              >
                <X className="size-5" />
              </IconButton>
            </div>
            <nav aria-label="Mobile site navigation" className="space-y-1 p-5">
              {[sitePages.home, ...publicNavigation].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={
                    "block rounded-ui px-4 py-3.5 text-base font-medium " +
                    (pathname === item.href
                      ? "bg-primary-soft text-primary"
                      : "text-foreground hover:bg-surface-muted")
                  }
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="mt-auto grid gap-3 border-t border-border p-6">
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="rounded-ui bg-primary p-3 text-center text-sm font-semibold text-white"
              >
                Create a personal account
              </Link>
              <Link
                href="/company/register"
                onClick={() => setOpen(false)}
                className="rounded-ui border border-border p-3 text-center text-sm font-semibold"
              >
                Set up your company
              </Link>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="rounded-ui border border-border p-3 text-center text-sm font-semibold"
              >
                Sign in
              </Link>
            </div>
          </div>
        </Dialog>
      ) : null}
    </header>
  );
}
