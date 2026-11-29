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
import { useCallback, useRef } from "react";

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
  className = "",
  placeholder = "Choose an option",
}: {
  label: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  hideLabel?: boolean;
  className?: string;
  placeholder?: string;
}) {
  const portalTarget = useRef<HTMLElement | null>(null);
  const attachButton = useCallback((button: HTMLButtonElement | null) => {
    if (!button) return;
    /*
     * Keep overlays inside a native modal's top layer,
     * beyond its scrolling content.
     */
    portalTarget.current =
      button.closest("dialog") ?? button.ownerDocument.body;
  }, []);
  const selected = options.find((option) => option.value === value);

  return (
    <Listbox
      value={value}
      onChange={onChange}
      disabled={disabled || !options.length}
    >
      <div className={`min-w-0 ${className}`}>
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
            className={`workspace-select ${hideLabel ? "" : "mt-2"}`}
          >
            {({ open }) => (
              <>
                <span className="min-w-0 flex-1 truncate">
                  {selected?.label ?? placeholder}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`size-5 shrink-0 text-primary transition-transform ${open ? "rotate-180" : ""}`}
                />
              </>
            )}
          </ListboxButton>
          <ListboxOptions
            anchor={{ to: "bottom start", gap: 6, padding: 8 }}
            portal
            modal={false}
            className="z-50 max-h-[min(18rem,var(--anchor-max-height))] w-[var(--button-width)] max-w-[calc(100vw-1rem)] overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface p-1.5 shadow-xl outline-none"
          >
            {options.map((option) => (
              <ListboxOption
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-foreground select-none data-focus:bg-primary-soft data-focus:text-primary data-selected:font-semibold data-disabled:cursor-not-allowed data-disabled:opacity-40"
              >
                {({ selected }) => (
                  <>
                    <span className="min-w-0 flex-1 break-words">
                      {option.label}
                    </span>
                    {selected ? (
                      <Check
                        aria-hidden="true"
                        className="size-5 shrink-0 text-primary"
                      />
                    ) : null}
                  </>
                )}
              </ListboxOption>
            ))}
          </ListboxOptions>
        </PortalGroup>
      </div>
    </Listbox>
  );
}
