import { Layers3 } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-ui bg-primary text-white shadow-sm">
        <Layers3 aria-hidden="true" className="size-5" />
      </span>
      {!compact ? (
        <span className="text-lg font-bold tracking-tight text-foreground">
          Cohespace<span className="ml-1 text-accent">.</span>
        </span>
      ) : null}
    </span>
  );
}
