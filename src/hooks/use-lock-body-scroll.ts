'use client';

import { useEffect } from 'react';

// Stops the page behind an overlay from scrolling (and showing its scrollbars) while `locked` is true.
// Needed for non-modal overlays, which don't lock scrolling themselves.
export function useLockBodyScroll(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, [locked]);
}
