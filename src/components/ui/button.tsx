import type { ComponentPropsWithRef } from "react";

const variants = {
  primary:
    "border border-primary bg-primary text-on-primary shadow-sm hover:border-primary-hover hover:bg-primary-hover",
  secondary:
    "border border-border bg-surface text-foreground shadow-sm hover:bg-surface-muted [&>svg]:text-primary",
  ghost:
    "border border-transparent text-primary hover:bg-primary-soft hover:text-primary-hover",
  inverse:
    "border border-transparent bg-transparent text-white hover:bg-white/15",
  danger:
    "border border-danger/20 bg-danger-surface text-danger hover:bg-danger/10",
};

export function Button({
  className = "",
  variant = "secondary",
  type = "button",
  title,
  ...props
}: ComponentPropsWithRef<"button"> & { variant?: keyof typeof variants }) {
  return (
    <button
      type={type}
      data-tooltip={title}
      className={
        "inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-ui px-3.5 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 " +
        variants[variant] +
        " " +
        className
      }
      {...props}
    />
  );
}
