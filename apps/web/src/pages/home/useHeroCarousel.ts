// Phone hero carousel, from the agency's v2 index.html: the panels scroll
// sideways, the carousel moves on by itself every 4.5 s, and touching it (or
// a dot) holds it for 8 s. It stays still when the visitor asks for reduced
// motion, when the tab is hidden, or once the hero is scrolled out of view.
import { useCallback, useEffect, useRef, useState } from "react";

const PHONE = "(max-width:640px)";
const CALM = "(prefers-reduced-motion:reduce)";
export const HERO_INTERVAL_MS = 4500;
const HOLD_MS = 8000;

const media = (q: string) => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(q) : null);

export function useHeroCarousel(count: number) {
  const ref = useRef<HTMLElement | null>(null);
  const [current, setCurrent] = useState(0);
  const [isPhone, setIsPhone] = useState(() => !!media(PHONE)?.matches);
  const cur = useRef(0);
  const hold = useRef(0);

  useEffect(() => {
    const mq = media(PHONE);
    if (!mq) return;
    const on = () => setIsPhone(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);

  const go = useCallback((i: number, byUser = true) => {
    const hero = ref.current;
    if (!hero) return;
    if (byUser) hold.current = Date.now() + HOLD_MS;
    const slides = Array.from(hero.children) as HTMLElement[];
    if (!slides.length) return;
    const n = ((i % slides.length) + slides.length) % slides.length;
    cur.current = n;
    setCurrent(n);
    hero.scrollTo?.({ left: slides[n].offsetLeft - slides[0].offsetLeft, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const hero = ref.current;
    if (!hero || !isPhone) return;
    const onScroll = () => {
      const first = hero.children[0] as HTMLElement | undefined;
      if (!first?.offsetWidth) return;
      const n = Math.min(count - 1, Math.max(0, Math.round(hero.scrollLeft / (first.offsetWidth + 10))));
      cur.current = n;
      setCurrent(n);
    };
    const touch = () => { hold.current = Date.now() + HOLD_MS; };
    hero.addEventListener("scroll", onScroll, { passive: true });
    for (const ev of ["pointerdown", "touchstart", "focusin"]) hero.addEventListener(ev, touch, { passive: true });
    const calm = media(CALM);
    const timer = window.setInterval(() => {
      if (calm?.matches || document.hidden || Date.now() < hold.current) return;
      if (window.scrollY >= hero.offsetHeight) return;
      go(cur.current + 1, false);
    }, HERO_INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
      hero.removeEventListener("scroll", onScroll);
      for (const ev of ["pointerdown", "touchstart", "focusin"]) hero.removeEventListener(ev, touch);
    };
  }, [isPhone, count, go]);

  return { ref, current, isPhone, go };
}
