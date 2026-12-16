"use client";

import Link from "next/link";

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <section
      role="alert"
      className="rounded-ui border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 className="text-xl font-semibold text-slate-950">
        This screen could not load
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        Try again, or return to your teams.
      </p>
      <div className="mt-5 flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-ui bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover"
        >
          Try again
        </button>
        <Link
          href="/dashboard/teams"
          className="rounded-ui border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
        >
          Open teams
        </Link>
      </div>
    </section>
  );
}
