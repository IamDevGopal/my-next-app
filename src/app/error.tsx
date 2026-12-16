"use client";

import Link from "next/link";

/** Route render fallback; root layout failures use global-error.tsx. */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <p className="text-sm font-semibold text-rose-700">
        Something went wrong
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
        We hit an unexpected error
      </h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted">
        Please try again, or return to the Cohespace home page.
      </p>
      {error.digest ? (
        <p className="mt-2 text-xs text-slate-600">Reference: {error.digest}</p>
      ) : null}
      <div className="mt-6 flex items-center gap-3">
        <button
          className="rounded-ui bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-hover"
          onClick={() => reset()}
          type="button"
        >
          Try again
        </button>
        <Link
          className="rounded-ui border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white"
          href="/"
        >
          Back to Cohespace
        </Link>
      </div>
    </main>
  );
}
