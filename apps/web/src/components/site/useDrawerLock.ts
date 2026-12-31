// While a slide-in drawer (the shop and astrologer filters on phones) is open,
// the page behind it doesn't scroll, and Escape closes the drawer.
import { useEffect } from "react";

export function useDrawerLock(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, close]);
}
