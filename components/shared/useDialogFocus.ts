"use client";

import { lockBodyScroll } from "@/lib/bodyScrollLock";
import { useEffect, useRef } from "react";

export function useDialogFocus<T extends HTMLElement>(open: boolean) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const panel = ref.current;
    if (!open || !panel) return;
    const unlock = lockBodyScroll();
    const opener = document.activeElement;
    const controls = () =>
      Array.from(panel.querySelectorAll<HTMLElement>(
        'a[href], button, input, select, textarea, [tabindex]',
      )).filter(el => el.tabIndex >= 0 && !el.matches(":disabled") &&
        !el.closest("[inert]") && el.getClientRects().length > 0);

    controls()[0]?.focus({ preventScroll: true });
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Tab" || event.defaultPrevented) return;
      const items = controls();
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!items.some(el => el === active) || active === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      unlock();
      document.removeEventListener("keydown", onKey);
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [open]);

  return ref;
}
