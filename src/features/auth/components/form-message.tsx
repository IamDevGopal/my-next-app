import type { ReactNode } from "react";
import { Feedback } from "@/components/ui/feedback";

export type FormFeedback = {
  message: string;
  tone: "neutral" | "success" | "danger";
};
export function FormMessage({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "code" | "danger";
}) {
  if (tone === "code")
    return children ? (
      <p className="break-all rounded-ui border border-border bg-surface-muted p-3 font-mono text-xs text-muted">
        {children}
      </p>
    ) : null;
  return <Feedback tone={tone}>{children}</Feedback>;
}
