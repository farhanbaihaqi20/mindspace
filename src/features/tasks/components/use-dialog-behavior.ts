"use client";

import * as React from "react";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Shared modal behaviour for the hand-rolled task dialogs, following the
 * WAI-ARIA Authoring Practices dialog pattern: focus moves into the dialog
 * on open, Tab stays trapped inside it, Escape asks to close, and focus
 * returns to the element that opened the dialog when it unmounts.
 */
export function useDialogBehavior(onRequestClose: () => void) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const requestCloseRef = React.useRef(onRequestClose);

  React.useEffect(() => {
    requestCloseRef.current = onRequestClose;
  });

  React.useEffect(() => {
    const triggerElement = document.activeElement as HTMLElement | null;
    const container = containerRef.current;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (container) {
      const focusables = container.querySelectorAll<HTMLElement>(
        FOCUSABLE_SELECTOR,
      );
      (focusables[0] ?? container).focus();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        // Popup custom (dropdown/picker, portal di luar dialog) menutup
        // dirinya sendiri dengan Escape; dialog tidak ikut tertutup.
        if (
          document.querySelector(
            '[data-slot="select-popup"], [data-slot="date-picker-popup"], [data-slot="time-picker-popup"], [data-slot="date-time-picker-popup"]',
          )
        ) {
          return;
        }
        event.preventDefault();
        requestCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = containerRef.current;
      if (!dialog) return;

      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (element) =>
          element.offsetParent !== null || element === document.activeElement,
      );
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (triggerElement && document.contains(triggerElement)) {
        triggerElement.focus();
      }
    };
  }, []);

  const handleBackdropMouseDown = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) {
        requestCloseRef.current();
      }
    },
    [],
  );

  return { containerRef, handleBackdropMouseDown };
}
