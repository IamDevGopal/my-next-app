"use client";

import { Plus } from "lucide-react";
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
    <label className="block min-w-0 text-xs font-semibold text-muted">
      {label}
      <select
        className="workspace-field mt-2"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {formatEnum(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function StatusPill({ value }: { value: string }) {
  return (
    <span className="shrink-0 rounded-md bg-primary-soft px-2 py-1 text-xs font-semibold text-primary">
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
    <div className="flex min-h-96 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-surface-muted p-6 text-center">
      <div>
        <div className="mx-auto flex size-11 items-center justify-center rounded-md bg-surface text-muted">
          {icon}
        </div>
        <h3 className="mt-3 text-base font-semibold text-foreground">{title}</h3>
        <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>
        {actionLabel && onAction ? (
          <button
            className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover"
            onClick={onAction}
            type="button"
          >
            <Plus className="size-4" />
            {actionLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}
