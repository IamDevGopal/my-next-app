import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import type { ReactNode } from "react";

export function Feedback({
  children,
  tone = "danger",
}: {
  children: ReactNode;
  tone?: "danger" | "neutral" | "success";
}) {
  if (!children) return null;
  const Icon =
    tone === "danger" ? AlertCircle : tone === "success" ? CheckCircle2 : Info;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      aria-atomic="true"
      className={
        "flex items-start gap-2.5 rounded-ui border p-3.5 text-sm leading-6 " +
        (tone === "danger"
          ? "border-rose-100 bg-danger-surface text-danger"
          : tone === "success"
            ? "border-emerald-100 bg-success-surface text-success"
            : "border-border bg-surface-muted text-muted")
      }
    >
      <Icon aria-hidden="true" className="mt-1 size-4 shrink-0" />
      <div className="min-w-0 flex-1 break-words">{children}</div>
    </div>
  );
}
