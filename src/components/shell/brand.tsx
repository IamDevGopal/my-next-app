import { Layers3 } from "lucide-react";
import { env } from "@/config/env";

export function Brand({ compact = false }: { compact?: boolean }) {
  return <span className="inline-flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-primary text-white shadow-sm"><Layers3 aria-hidden="true" className="size-5" /></span>{!compact ? <span className="text-lg font-bold tracking-tight text-foreground">{env.NEXT_PUBLIC_APP_NAME}<span className="ml-1 text-primary">.</span></span> : null}</span>;
}
