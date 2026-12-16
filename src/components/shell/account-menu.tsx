"use client";

import { ChevronDown, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useSession } from "@/features/auth/providers/session-provider";
import { UserAvatar } from "@/features/users/components/user-avatar";
import type { DashboardDestination } from "./dashboard-navigation";

interface AccountMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  destinations: DashboardDestination[];
  companyLabel: ReactNode;
  signingOut: boolean;
  onSignOut: () => void;
}

export function AccountMenu({
  open,
  onOpenChange,
  destinations,
  companyLabel,
  signingOut,
  onSignOut,
}: AccountMenuProps) {
  const { currentUser: user } = useSession();
  const pathname = usePathname();
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const initialFocus = useRef<"first" | "last">("first");
  const menuId = useId();
  const triggerId = useId();

  useEffect(() => {
    if (!open) return;
    const items = Array.from(
      menu.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not(:disabled)',
      ) ?? [],
    );
    const firstItem =
      initialFocus.current === "last" ? items[items.length - 1] : items[0];
    firstItem?.focus();
    const outside = (event: Event) => {
      if (
        event.target instanceof Node &&
        !container.current?.contains(event.target)
      ) {
        onOpenChange(false);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      onOpenChange(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, onOpenChange]);

  function navigateMenu(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Tab") {
      /* Return to the trigger before the browser advances to the next control. */
      onOpenChange(false);
      trigger.current?.focus();
      return;
    }
    if (
      event.key === " " &&
      event.target instanceof HTMLElement &&
      event.target.getAttribute("role") === "menuitem"
    ) {
      event.preventDefault();
      event.target.click();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const items = Array.from(
      menu.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not(:disabled)',
      ) ?? [],
    );
    if (!items.length) return;
    const current = items.findIndex((item) => item === document.activeElement);
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? items.length - 1
          : (current + (event.key === "ArrowDown" ? 1 : -1) + items.length) %
            items.length;
    items[next]?.focus();
  }

  return (
    <div ref={container} className="relative shrink-0">
      <button
        ref={trigger}
        id={triggerId}
        type="button"
        aria-label={"Account menu for " + user.name}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        className="flex min-h-11 items-center gap-2 rounded-ui border border-transparent p-1.5 text-left transition hover:border-border hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        onClick={() => {
          initialFocus.current = "first";
          onOpenChange(!open);
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          initialFocus.current = event.key === "ArrowUp" ? "last" : "first";
          onOpenChange(true);
        }}
      >
        <UserAvatar avatarUrl={user.avatarUrl} name={user.name} size="sm" />
        <span className="hidden max-w-36 truncate text-sm font-semibold sm:block">
          {user.name}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={
            "size-4 text-muted transition-transform " +
            (open ? "rotate-180" : "")
          }
        />
      </button>
      {open ? (
        <div className="fixed inset-x-3 top-20 z-50 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-ui border border-border bg-surface shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
          <div className="flex items-start gap-3 border-b border-border p-4">
            <UserAvatar avatarUrl={user.avatarUrl} name={user.name} size="md" />
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-semibold">{user.name}</p>
              <p className="mt-1 break-words text-xs text-muted [overflow-wrap:anywhere]">
                {user.email}
              </p>
              {companyLabel ? (
                <p className="mt-2 break-words text-xs font-medium text-primary">
                  {companyLabel}
                </p>
              ) : null}
            </div>
          </div>
          <div
            ref={menu}
            id={menuId}
            role="menu"
            aria-labelledby={triggerId}
            onKeyDown={navigateMenu}
            className="p-1.5"
          >
            {(["Account", "Organization"] as const).map((group) => {
              const items = destinations.filter((item) => item.group === group);
              if (!items.length) return null;
              return (
                <div
                  key={group}
                  role="group"
                  aria-label={
                    group === "Account" ? "Account settings" : "Company"
                  }
                  className={
                    group === "Organization"
                      ? "mt-1 border-t border-border pt-1"
                      : ""
                  }
                >
                  {items.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      tabIndex={-1}
                      aria-current={pathname === item.href ? "page" : undefined}
                      onClick={() => {
                        onOpenChange(false);
                        trigger.current?.focus();
                      }}
                      className={
                        "flex min-h-11 items-center gap-3 rounded-ui px-3 py-2 text-sm font-medium outline-none transition hover:bg-surface-muted focus-visible:bg-primary-soft focus-visible:text-primary " +
                        (pathname === item.href
                          ? "bg-primary-soft text-primary"
                          : "text-foreground")
                      }
                    >
                      <item.icon
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted"
                      />
                      <span>{item.label}</span>
                    </Link>
                  ))}
                </div>
              );
            })}
            <div role="separator" className="my-1 border-t border-border" />
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={signingOut}
              onClick={onSignOut}
              className="flex min-h-11 w-full items-center gap-3 rounded-ui px-3 py-2 text-left text-sm font-medium text-danger outline-none transition hover:bg-danger-surface focus-visible:bg-danger-surface disabled:cursor-wait disabled:opacity-50"
            >
              <LogOut aria-hidden="true" className="size-4 shrink-0" />
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
