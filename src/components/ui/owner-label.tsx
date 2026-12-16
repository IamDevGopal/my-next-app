import { Crown } from "lucide-react";
import type { ReactNode } from "react";

export function OwnerLabel({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 align-middle">
      <Crown aria-hidden="true" className="size-3.5 shrink-0 text-amber-600" />
      <span className="min-w-0">{children}</span>
    </span>
  );
}
