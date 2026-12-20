"use client";

import {
  Label,
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
  Portal,
} from "@headlessui/react";
import { Check, ChevronDown } from "lucide-react";
import { useCallback, useRef, useState, type ReactNode } from "react";

/*
 * The installed release exposes the portal group only through Portal.Group.
 * Use its public entry point rather than importing package internals.
 */
const PortalGroup = Portal.Group;

interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export function Select({
  label,
  value,
  options,
  onChange,
  disabled = false,
  hideLabel = false,
  size = "default",
  className = "",
  placeholder = "Choose an option",
  selectedDisplay,
  name,
  defaultValue = "",
  required = false,
}: {
  label: string;
  value?: string;
  options: readonly SelectOption[];
  onChange?: (value: string) => void;
  name?: string;
  defaultValue?: string;
  required?: boolean;
  disabled?: boolean;
  hideLabel?: boolean;
  size?: "default" | "compact";
  className?: string;
  placeholder?: string;
  selectedDisplay?: ReactNode;
}) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const [invalid, setInvalid] = useState(false);
  const currentValue = value ?? internalValue;
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const change = (next: string) => {
    setInternalValue(next);
    setInvalid(false);
    onChange?.(next);
  };
  const portalTarget = useRef<HTMLElement | null>(null);
  const attachButton = useCallback((button: HTMLButtonElement | null) => {
    buttonRef.current = button;
    if (!button) return;
    /*
     * Keep overlays inside a native modal's top layer,
     * beyond its scrolling content.
     */
    portalTarget.current =
      button.closest("dialog") ?? button.ownerDocument.body;
  }, []);
  const selected = options.find((option) => option.value === currentValue);

  return (
    <Listbox
      value={currentValue}
      onChange={change}
      disabled={disabled || !options.length}
    >
      <div className={`min-w-0 ${className}`}>
        {(name || required) && (
          <select
            className="sr-only"
            aria-hidden="true"
            tabIndex={-1}
            name={name}
            required={required}
            disabled={disabled || !options.length}
            value={currentValue}
            onChange={(e) => change(e.target.value)}
            onInvalid={(e) => {
              e.preventDefault();
              setInvalid(true);
              buttonRef.current?.focus();
            }}
          >
            {!options.some((o) => o.value === "") && <option value="" />}
            {options.map((o) => (
              <option key={o.value} value={o.value} disabled={o.disabled}>
                {o.label}
              </option>
            ))}
          </select>
        )}
        <Label
          as="span"
          passive
          className={hideLabel ? "sr-only" : "workspace-control-label"}
        >
          {label}
        </Label>
        <PortalGroup target={portalTarget}>
          <ListboxButton
            ref={attachButton}
            type="button"
            aria-invalid={invalid || undefined}
            className={`workspace-select ${size === "compact" ? "min-h-9 gap-1.5 px-2.5 py-1.5" : ""} ${selectedDisplay ? "w-auto! border-transparent! bg-transparent! px-0! py-0!" : ""} ${hideLabel ? "" : size === "compact" ? "mt-1" : "mt-2"}`}
          >
            {({ open }) => (
              <>
                <span
                  className="min-w-0 flex-1 truncate"
                  title={selected?.label}
                >
                  {selectedDisplay ?? selected?.label ?? placeholder}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`${size === "compact" ? "size-4" : "size-5"} shrink-0 text-primary transition-transform ${open ? "rotate-180" : ""}`}
                />
              </>
            )}
          </ListboxButton>
          <ListboxOptions
            anchor={{ to: "bottom start", gap: 6, padding: 8 }}
            portal
            modal={false}
            className="z-50 max-h-[min(18rem,var(--anchor-max-height))] w-max min-w-[min(calc(100vw-1rem),max(var(--button-width),14rem))] max-w-[calc(100vw-1rem)] overflow-y-auto overscroll-contain rounded-ui border border-border bg-surface p-1.5 shadow-xl outline-none"
          >
            {options.map((option) => (
              <ListboxOption
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-ui px-3 py-2 text-sm text-foreground select-none data-focus:bg-primary-soft data-focus:text-primary data-selected:font-semibold data-disabled:cursor-not-allowed data-disabled:opacity-40"
              >
                {({ selected }) => (
                  <>
                    <span
                      className="min-w-0 flex-1 truncate"
                      title={option.label}
                    >
                      {option.label}
                    </span>
                    <span className="size-5 shrink-0">
                      {selected ? (
                        <Check
                          aria-hidden="true"
                          className="size-5 shrink-0 text-primary"
                        />
                      ) : null}
                    </span>
                  </>
                )}
              </ListboxOption>
            ))}
          </ListboxOptions>
        </PortalGroup>
        {invalid && (
          <p role="alert" className="mt-1 text-xs text-danger">
            Choose an option.
          </p>
        )}
      </div>
    </Listbox>
  );
}
