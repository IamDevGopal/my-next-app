"use client";
import type { ComponentPropsWithRef } from "react";
import { Button } from "./button";
type IconButtonProps = Omit<
  ComponentPropsWithRef<"button">,
  "aria-label" | "title"
> & { label: string; danger?: boolean; inverse?: boolean };
export function IconButton({
  label,
  className = "",
  danger = false,
  inverse = false,
  ...props
}: IconButtonProps) {
  return (
    <Button
      {...props}
      variant={inverse ? "inverse" : danger ? "danger" : "ghost"}
      aria-label={label}
      data-tooltip={label}
      className={
        "size-9 min-h-9 px-0 " +
        (!danger && !inverse ? "bg-primary-soft/60 " : "") +
        className
      }
    />
  );
}
