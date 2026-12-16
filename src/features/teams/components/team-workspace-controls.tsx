"use client";

import { Plus } from "lucide-react";
import { EmptyState as SharedEmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { formatEnum } from "../helpers/team-display.helper";

export interface TextFieldProps {
  disabled?: boolean;
  label: string;
  onChange: (value: string) => void;
  value: string;
}

export function TextField({
  disabled,
  label,
  onChange,
  value,
}: TextFieldProps) {
  return (
    <label className="block min-w-0 text-sm font-semibold text-slate-800">
      {label}
      <input
        className="workspace-field mt-2"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      />
    </label>
  );
}

export interface SelectFieldProps {
  disabled?: boolean;
  label: string;
  onChange: (value: string) => void;
  options: string[];
  value: string;
}

export function SelectField({
  disabled,
  label,
  onChange,
  options,
  value,
}: SelectFieldProps) {
  return (
    <Select
      label={label}
      disabled={disabled}
      onChange={onChange}
      value={value}
      options={options.map((option) => ({
        value: option,
        label: formatEnum(option),
      }))}
    />
  );
}

export function StatusPill({ value }: { value: string }) {
  const tone = ["REJECTED", "REVOKED", "CANCELLED", "EXPIRED"].includes(value)
    ? "bg-danger-surface text-danger"
    : value === "PENDING"
      ? "bg-amber-50 text-amber-800"
      : ["ACCEPTED", "APPROVED", "ACTIVE"].includes(value)
        ? "bg-primary-soft text-primary"
        : "bg-surface-muted text-muted";
  return (
    <span
      className={"shrink-0 rounded-ui px-2 py-1 text-xs font-semibold " + tone}
    >
      {formatEnum(value)}
    </span>
  );
}

export interface EmptyStateProps {
  actionLabel?: string;
  icon: React.ReactNode;
  onAction?: () => void;
  text: string;
  title: string;
}

export function EmptyState({
  actionLabel,
  icon,
  onAction,
  text,
  title,
}: EmptyStateProps) {
  return (
    <SharedEmptyState icon={icon} title={title} description={text}>
      {actionLabel && onAction && (
        <Button variant="primary" onClick={onAction}>
          <Plus aria-hidden="true" className="size-4" />
          {actionLabel}
        </Button>
      )}
    </SharedEmptyState>
  );
}
