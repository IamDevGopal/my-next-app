"use client";

import { Select } from "@/components/ui/select";
import { formatEnum } from "../helpers/task-display.helper";

interface TextFieldProps {
  error?: string;
  label: string;
  onChange: (value: string) => void;
  placeholder?: string;
  value: string;
}

export function TextField({
  error,
  label,
  onChange,
  placeholder,
  value,
}: TextFieldProps) {
  return (
    <label className="block min-w-0 text-sm font-semibold text-slate-800">
      {label}
      <input
        className="workspace-field mt-2"
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        value={value}
      />
      {error ? (
        <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>
      ) : null}
    </label>
  );
}

export function DateTimeField({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="block min-w-0 text-sm font-semibold text-slate-800">
      {label}
      <input
        className="workspace-field mt-2"
        onChange={(event) => onChange(event.target.value)}
        type="datetime-local"
        value={value}
      />
    </label>
  );
}

export function ToggleButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-ui px-4 text-sm font-semibold transition ${
        active
          ? "bg-primary-soft text-primary"
          : "border border-slate-300 bg-surface text-slate-700 hover:bg-surface-muted"
      }`}
      onClick={onClick}
      type="button"
    >
      {icon}
      {label}
    </button>
  );
}

export function InlineSelect({
  compact = false,
  disabled,
  label,
  onChange,
  optionLabels,
  options,
  value,
  wrapperClassName,
}: {
  disabled?: boolean;
  label: string;
  onChange: (value: string) => void;
  optionLabels?: Record<string, string>;
  options: string[];
  value: string;
  wrapperClassName?: string;
  compact?: boolean;
}) {
  return (
    <Select
      label={label}
      className={wrapperClassName}
      size={compact ? "compact" : "default"}
      disabled={disabled}
      onChange={onChange}
      value={value}
      options={options.map((option) => ({
        value: option,
        label:
          optionLabels?.[option] ??
          (option === "ALL" ? "All" : formatEnum(option)),
      }))}
    />
  );
}
