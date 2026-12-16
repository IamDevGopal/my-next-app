"use client";

import { IconButton } from "@/components/ui/icon-button";

import {
  RefreshCcw,
  ArrowLeft,
  Bell,
  Settings2,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { useNotifications } from "../hooks/use-notifications";
import { notificationLink } from "../helpers/notification-link.helper";
import { useWorkspace } from "@/features/workspaces/providers/workspace-provider";
import { NotificationSettings } from "./notification-settings";

export function NotificationBell({
  accessToken,
  open,
  onOpenChange: setOpen,
}: {
  accessToken: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const workspace = useWorkspace();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const {
    notifications,
    unreadCount,
    isLoading,
    busy,
    canChange,
    error,
    hasMore,
    refresh,
    loadMore,
    markRead,
    markAllRead,
    remove,
  } = useNotifications({ accessToken });
  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const outside = (event: Event) => {
      if (
        event.target instanceof Node &&
        !container.current?.contains(event.target)
      )
        setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, setOpen]);
  return (
    <div className="relative" ref={container}>
      <Button
        ref={trigger}
        variant="ghost"
        aria-label={"Notifications, " + unreadCount + " unread"}
        aria-expanded={open}
        aria-controls={panelId}
        className="relative px-2"
        onClick={() => {
          if (!open) setSettingsOpen(false);
          setOpen(!open);
        }}
      >
        <Bell className="size-5" />
        {unreadCount ? (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 rounded-ui bg-rose-600 px-1.5 text-xs text-white"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </Button>
      {open ? (
        <div
          ref={panel}
          id={panelId}
          role="region"
          aria-label="Notifications"
          tabIndex={-1}
          className="fixed inset-x-3 top-20 z-50 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-ui border border-border bg-surface shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-3">
            <h2 className="font-semibold">
              {settingsOpen ? "Notification settings" : "Notifications"}
            </h2>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                aria-label={
                  settingsOpen
                    ? "Back to notifications"
                    : "Notification settings"
                }
                aria-pressed={settingsOpen}
                onClick={() => setSettingsOpen((value) => !value)}
              >
                {settingsOpen ? (
                  <ArrowLeft aria-hidden="true" className="size-4" />
                ) : (
                  <Settings2 aria-hidden="true" className="size-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                aria-label="Close notifications"
                onClick={() => {
                  setOpen(false);
                  trigger.current?.focus();
                }}
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>
          {settingsOpen ? (
            <>
              <div className="border-b border-border px-4 py-3">
                <Link
                  href={`/dashboard/workspaces/${workspace.id}/settings/notifications`}
                  onClick={() => setOpen(false)}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Open full settings page
                </Link>
              </div>
              <NotificationSettings accessToken={accessToken} compact />
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-2 p-3">
                <IconButton
                  label="Refresh notifications"
                  disabled={isLoading || busy}
                  onClick={() => void refresh()}
                >
                  <RefreshCcw aria-hidden="true" className="size-4" />
                </IconButton>
                <Button
                  disabled={!unreadCount || busy || isLoading || !canChange}
                  onClick={() => void markAllRead()}
                >
                  Mark all read
                </Button>
              </div>
              {error ? (
                <div className="px-3">
                  <Feedback>{error}</Feedback>
                </div>
              ) : null}
              {isLoading ? (
                <p role="status" className="p-3 text-sm text-muted">
                  Loading notifications…
                </p>
              ) : null}
              {!isLoading && !error && !notifications.length ? (
                <p className="p-6 text-sm text-muted">
                  You’re all caught up. Notifications will land here.
                </p>
              ) : null}
              <ul className="divide-y divide-border">
                {notifications.map((notification) => {
                  const href = notificationLink(notification.link);
                  const content = (
                    <>
                      <span className="block break-words text-sm font-semibold">
                        {notification.status === "UNREAD" ? (
                          <span className="sr-only">Unread: </span>
                        ) : null}
                        {notification.title}
                      </span>
                      {notification.body ? (
                        <span className="mt-1 block break-words text-sm text-muted">
                          {notification.body}
                        </span>
                      ) : null}
                      <time
                        className="mt-2 block text-xs text-muted"
                        dateTime={notification.createdAt}
                      >
                        {new Date(notification.createdAt).toLocaleString()}
                      </time>
                    </>
                  );
                  const openNotification = () => {
                    if (notification.status === "UNREAD")
                      void markRead(notification.id);
                    if (href) setOpen(false);
                  };
                  return (
                    <li
                      key={notification.id}
                      className={
                        "flex items-start gap-2 p-3 " +
                        (notification.status === "UNREAD"
                          ? "bg-primary-soft/60"
                          : "")
                      }
                    >
                      {href ? (
                        <Link
                          className="min-w-0 flex-1"
                          href={href}
                          onClick={openNotification}
                        >
                          {content}
                        </Link>
                      ) : (
                        <button
                          className="min-w-0 flex-1 text-left"
                          type="button"
                          disabled={busy || !canChange}
                          onClick={openNotification}
                        >
                          {content}
                        </button>
                      )}
                      <Button
                        variant="ghost"
                        aria-label={"Dismiss " + notification.title}
                        disabled={busy}
                        className="shrink-0 px-2"
                        onClick={() => void remove(notification.id)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </li>
                  );
                })}
              </ul>
              {hasMore ? (
                <div className="p-3">
                  <Button
                    className="w-full"
                    disabled={isLoading || busy || !canChange}
                    onClick={loadMore}
                  >
                    Load older notifications
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
