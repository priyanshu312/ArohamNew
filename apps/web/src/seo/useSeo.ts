// Applies a page's SEO metadata to <head> while that page is on screen.
// Call it at the top of the page component (before any early return).
import { useEffect } from "react";
import { DEFAULT_IMAGE, SITE_NAME, absoluteUrl, type PageMeta } from "./meta";

// Preview and staging builds set VITE_ROBOTS to "noindex, nofollow"; a page
// must never switch those back to indexable.
const BUILD_ROBOTS = (import.meta.env.VITE_ROBOTS as string | undefined) || "index, follow";
const SITE_BLOCKED = /noindex/i.test(BUILD_ROBOTS);

function setMeta(attr: "name" | "property", key: string, content: string | null) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (content === null) { el?.remove(); return; }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(href: string | null) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (href === null) { el?.remove(); return; }
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = href;
}

function setJsonLd(data: object[] | undefined) {
  document.head.querySelectorAll('script[data-seo="ld"]').forEach((n) => n.remove());
  for (const item of data || []) {
    const s = document.createElement("script");
    s.type = "application/ld+json";
    s.dataset.seo = "ld";
    s.textContent = JSON.stringify(item);
    document.head.appendChild(s);
  }
}

export function applySeo(meta: PageMeta) {
  const url = meta.path && !meta.noindex ? absoluteUrl(meta.path) : null;
  const image = meta.image ? absoluteUrl(meta.image) : DEFAULT_IMAGE;
  document.title = meta.title;
  setMeta("name", "description", meta.description);
  setMeta("name", "robots", SITE_BLOCKED ? BUILD_ROBOTS : meta.noindex ? "noindex, follow" : "index, follow");
  setCanonical(url);
  setMeta("property", "og:type", meta.ogType || "website");
  setMeta("property", "og:site_name", SITE_NAME);
  setMeta("property", "og:title", meta.title);
  setMeta("property", "og:description", meta.description);
  setMeta("property", "og:url", url);
  setMeta("property", "og:image", image);
  setMeta("name", "twitter:card", "summary_large_image");
  setMeta("name", "twitter:title", meta.title);
  setMeta("name", "twitter:description", meta.description);
  setMeta("name", "twitter:image", image);
  // The fixed 1200x630 size only describes the default share image.
  setMeta("property", "og:image:width", image === DEFAULT_IMAGE ? "1200" : null);
  setMeta("property", "og:image:height", image === DEFAULT_IMAGE ? "630" : null);
  setMeta("property", "og:image:alt", image === DEFAULT_IMAGE ? "Ishavya — energised yantras, rudraksha and gemstones" : meta.title);
  setJsonLd(meta.noindex ? undefined : meta.jsonLd);
}

/** Pass null while the page's data is still loading: nothing changes yet. */
export function useSeo(meta: PageMeta | null) {
  const key = meta ? JSON.stringify(meta) : "";
  useEffect(() => {
    if (meta) applySeo(meta);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
