"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

/*
 * Dashboard tooltips explain icon actions and explicit hints without repeating
 * visible menu or button labels.
 */
export function TooltipProvider() {
  const id = useId();
  const [tip, setTip] = useState<{
    text: string;
    left: number;
    top: number;
    above: boolean;
    root: HTMLElement;
  } | null>(null);
  useEffect(() => {
    let target: HTMLElement | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let previousDescription: string | null = null;
    const close = () => {
      clearTimeout(timer);
      if (target) {
        if (previousDescription === null)
          target.removeAttribute("aria-describedby");
        else target.setAttribute("aria-describedby", previousDescription);
      }
      target = null;
      setTip(null);
    };
    const show = (event: Event) => {
      if (event instanceof PointerEvent && event.pointerType === "touch")
        return;
      if (
        event.target instanceof Element &&
        event.target.closest('[role="tooltip"]')
      ) {
        clearTimeout(timer);
        return;
      }
      const element =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>(
              "button, a[href], summary, [data-tooltip]",
            )
          : null;
      if (element === target) return;
      close();
      if (
        !element ||
        element.closest('[data-tooltip="false"]') ||
        element.closest('[role="tooltip"]')
      )
        return;
      const visibleLabel = element.textContent?.replace(/\s+/g, " ").trim();
      const text =
        element.dataset.tooltip ||
        (!visibleLabel ? element.getAttribute("aria-label") : null);
      if (!text) return;
      target = element;
      previousDescription = element.getAttribute("aria-describedby");
      timer = setTimeout(
        () => {
          if (!element.isConnected || target !== element) return;
          const rect = element.getBoundingClientRect();
          element.setAttribute(
            "aria-describedby",
            [previousDescription, id].filter(Boolean).join(" "),
          );
          setTip({
            text,
            left: Math.max(
              120,
              Math.min(window.innerWidth - 120, rect.left + rect.width / 2),
            ),
            top: rect.top > 80 ? rect.top - 8 : rect.bottom + 8,
            above: rect.top > 80,
            root: element.closest("dialog") ?? document.body,
          });
        },
        event.type === "focusin" ? 0 : 350,
      );
    };
    const leave = (event: Event) => {
      const next = (event as PointerEvent).relatedTarget;
      if (
        next instanceof Element &&
        (target?.contains(next) || next.closest('[role="tooltip"]'))
      )
        return;
      clearTimeout(timer);
      timer = setTimeout(close, 100);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerover", show);
    document.addEventListener("focusin", show);
    document.addEventListener("pointerout", leave);
    document.addEventListener("focusout", close);
    document.addEventListener("pointerdown", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", key);
    return () => {
      close();
      document.removeEventListener("pointerover", show);
      document.removeEventListener("focusin", show);
      document.removeEventListener("pointerout", leave);
      document.removeEventListener("focusout", close);
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", key);
    };
  }, [id]);
  return tip
    ? createPortal(
        <span
          id={id}
          role="tooltip"
          className="fixed z-[100] max-w-56 break-words rounded-ui bg-foreground px-2.5 py-1.5 text-center text-xs font-medium leading-5 text-surface shadow-lg"
          style={{
            left: tip.left,
            top: tip.top,
            transform: `translate(-50%, ${tip.above ? "-100%" : "0"})`,
          }}
        >
          {tip.text}
        </span>,
        tip.root,
      )
    : null;
}
