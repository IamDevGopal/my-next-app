import type { ReactNode } from "react";
import {
  WorkspaceArtwork,
  type WorkspaceArtworkVariant,
} from "./workspace-artwork";

export function WorkspaceIntro({
  eyebrow,
  title,
  description,
  children,
  artwork = "work",
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
  artwork?: WorkspaceArtworkVariant;
}) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-emerald-50/60 to-emerald-100/50 p-6 sm:p-8">
      <WorkspaceArtwork
        variant={artwork}
        className="absolute inset-y-0 right-0 h-full w-[min(75%,40rem)] text-emerald-700 opacity-15 [mask-image:linear-gradient(to_right,transparent,black_45%)] sm:opacity-25"
      />
      <div className="relative flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0 max-w-xl">
          <p className="workspace-eyebrow">{eyebrow}</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
            {title}
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted">{description}</p>
        </div>
        {children}
      </div>
    </section>
  );
}
