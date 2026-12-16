import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Brand } from "@/components/shell/brand";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-5 py-12 text-center">
      <Brand />
      <section className="workspace-panel mt-8 w-full max-w-md p-8">
        <Compass
          aria-hidden="true"
          className="mx-auto mb-5 size-10 text-primary"
        />
        <p className="workspace-eyebrow">Page not found · 404</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">
          A little off the path
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          This page may have moved, or the link is no longer available. The
          Cohespace home page is a good place to start.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-ui bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to Cohespace
        </Link>
      </section>
    </main>
  );
}
