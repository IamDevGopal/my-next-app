import type { ComponentPropsWithRef } from "react";

const variants = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  secondary:
    "border border-border bg-surface text-foreground hover:bg-surface-muted",
  ghost: "text-muted hover:bg-surface-muted hover:text-foreground",
};

export function Button({
  className = "",
  variant = "secondary",
  type = "button",
  ...props
}: ComponentPropsWithRef<"button"> & { variant?: keyof typeof variants }) {
  return (
    <button
      type={type}
      className={
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 " +
        variants[variant] +
        " " +
        className
      }
      {...props}
    />
  );
}
