"use client";

import { useEffect, useRef, useState } from "react";
import { lockBodyScroll } from "@/lib/bodyScrollLock";

// Mount on first use, then keep the component for its exit animation.
// Moving in the lightbox must not fetch a second image behind the overlay.
export function useGalleryLightbox(index: number, select: (index: number) => void) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const viewed = useRef(index);

  useEffect(() => {
    if (open) return lockBodyScroll();
  }, [open]);

  function show() {
    viewed.current = index;
    setMounted(true);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    select(viewed.current);
  }

  function view({ index }: { index: number }) {
    viewed.current = index;
  }

  return { mounted, open, show, close, view };
}
