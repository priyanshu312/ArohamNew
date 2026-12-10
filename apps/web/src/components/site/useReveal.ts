// The agency's reveal-on-scroll (.rv → .rv.in), done the React way: the
// class comes from state, so a re-render can't drop it. Items in a grid pass
// their index for the agency's small stagger (0, 70, 140, 210 ms).
import { useCallback, useEffect, useState, type CSSProperties } from "react";

type Watch = (el: Element, onShow: () => void) => () => void;

let observer: IntersectionObserver | null = null;
const waiting = new Map<Element, () => void>();

const watch: Watch = (el, onShow) => {
  if (typeof IntersectionObserver === "undefined") { onShow(); return () => {}; }
  observer ??= new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      waiting.get(e.target)?.();
      waiting.delete(e.target);
      observer!.unobserve(e.target);
    }
  }, { threshold: 0.12 });
  waiting.set(el, onShow);
  observer.observe(el);
  return () => { waiting.delete(el); observer?.unobserve(el); };
};

export function useReveal(index?: number) {
  const [shown, setShown] = useState(false);
  const [el, setEl] = useState<Element | null>(null);
  const ref = useCallback((node: Element | null) => setEl(node), []);
  useEffect(() => (el && !shown ? watch(el, () => setShown(true)) : undefined), [el, shown]);
  const style: CSSProperties | undefined = index != null ? { transitionDelay: `${(index % 4) * 70}ms` } : undefined;
  return { ref, className: shown ? "rv in" : "rv", style };
}

/** For static pages: reveals every .rv inside the container, the way the
 *  agency's site.js does. Only for markup whose classes React never changes. */
export function useRevealAll() {
  const [root, setRoot] = useState<Element | null>(null);
  const ref = useCallback((node: Element | null) => setRoot(node), []);
  useEffect(() => {
    if (!root) return;
    const stops: Array<() => void> = [];
    root.querySelectorAll(".rv:not(.in)").forEach((el, i) => {
      if (el.closest(".astro-grid,.products,.blog-grid,.rev-grid,.reel-track,.grid-stagger")) {
        (el as HTMLElement).style.transitionDelay = `${(i % 4) * 70}ms`;
      }
      stops.push(watch(el, () => el.classList.add("in")));
    });
    return () => stops.forEach(stop => stop());
  }, [root]);
  return ref;
}
