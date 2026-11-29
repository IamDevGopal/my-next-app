import type { ReactNode } from "react";

export function Feedback({
  children,
  tone = "danger",
}: {
  children: ReactNode;
  tone?: "danger" | "neutral";
}) {
  if (!children) return null;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      aria-atomic="true"
      className={
        "rounded-md p-3 text-sm " +
        (tone === "danger"
          ? "bg-danger-surface text-danger"
          : "bg-surface-muted text-muted")
      }
    >
      {children}
    </div>
  );
}
