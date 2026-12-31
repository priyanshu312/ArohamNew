// SEO metadata for every public page: one source used in two places.
//  - In the browser, useSeo() applies it to <head> on each navigation.
//  - At build time, scripts/prerender-seo.mjs writes a copy of index.html per
//    page with this <head> baked in, so crawlers and link previews that don't
//    run JavaScript still see the right title, description and data.
// Keep this file free of React, browser APIs and import.meta.env.
import { BLOG_POSTS, type BlogPost } from "../data/blogData";

export const SITE_URL = "https://ishavya.com";
export const SITE_NAME = "Ishavya";
export const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`;
export const LOGO_URL = `${SITE_URL}/icon-192.png`;

export interface PageMeta {
  title: string;
  description: string;
  /** Path only, e.g. "/shop". Omitted for pages that shouldn't be indexed. */
  path?: string;
  image?: string;
  /** Not for search results: account, cart, checkout, login, 404. */
  noindex?: boolean;
  /** "website" by default; "product" and "article" for those pages. */
  ogType?: "website" | "product" | "article";
  jsonLd?: object[];
  /** Build time only: the page's main image, preloaded so it downloads
   *  alongside the JavaScript instead of after it. */
  preload?: { href: string; srcset?: string; sizes?: string };
}

export const absoluteUrl = (pathOrUrl: string) =>
  /^https?:\/\//i.test(pathOrUrl) ? pathOrUrl : `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;

const clip = (s: string, n: number) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length <= n ? t : `${t.slice(0, n - 1).replace(/[\s,.;:–-]+\S*$/, "")}…`;
};

// ── Structured data ──────────────────────────────────────────────────────────
export const organizationLd = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  url: SITE_URL,
  logo: LOGO_URL,
});

export const websiteLd = () => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE_URL}/shop?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
});

export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: it.name,
    item: absoluteUrl(it.path),
  })),
});

export const faqLd = (items: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((it) => ({
    "@type": "Question",
    name: it.q,
    acceptedAnswer: { "@type": "Answer", text: it.a },
  })),
});

// ── Static pages ─────────────────────────────────────────────────────────────
const page = (path: string, title: string, description: string, extra: Partial<PageMeta> = {}): PageMeta =>
  ({ path, title, description, ...extra });

export const STATIC_PAGES: Record<string, PageMeta> = {
  "/": page("/", "Ishavya — Talk to an Astrologer & Shop Energised Yantras, Rudraksha, Gemstones",
    "Book a 30-minute chat with a verified Vedic astrologer. Shop energised yantras, rudraksha, lab-certified gemstones and malas, with free shipping.",
    {
      jsonLd: [organizationLd(), websiteLd()],
      preload: { href: "/brand/hero-consult-800.webp", srcset: "/brand/hero-consult-800.webp 800w, /brand/hero-consult-1536.webp 1536w", sizes: "(max-width: 1080px) 100vw, 65vw" },
    }),
  "/shop": page("/shop", "Shop — Yantras, Rudraksha, Gemstones & Malas | Ishavya",
    "Shop energised yantras, rudraksha, lab-certified gemstones, malas, bracelets and vastu items. Every product is energised before it ships. Free shipping."),
  "/consult": page("/consult", "Talk to an Astrologer — Book a 30-Minute Consultation | Ishavya",
    "Choose a verified Vedic astrologer, pick a 30-minute slot and pay when you book. Chat privately about career, marriage, health, money and more."),
  "/blog": page("/blog", "Astrology Blog — Planets, Rudraksha, Gemstones & Rituals | Ishavya",
    "Clear, practical guides on Vedic astrology: Sade Sati, choosing a gemstone, real vs fake rudraksha, pran pratishtha and how to prepare for a consultation."),
  "/about": page("/about", "About Ishavya — Our Story, Founders and Promise",
    "Ishavya brings verified Vedic astrologers and energised sacred products together. Meet the founders and read how every remedy is chosen and prepared."),
  "/faq": page("/faq", "Frequently Asked Questions | Ishavya",
    "Answers about orders, shipping, payments, returns and booking a consultation with an Ishavya astrologer."),
  "/contact": page("/contact", "Contact Ishavya — Customer Support",
    "Questions about an order, a product or a consultation? Write to the Ishavya team and we'll get back to you."),
  "/shipping": page("/shipping", "Shipping Policy | Ishavya", "How and when Ishavya orders are packed and shipped, delivery times and tracking. Free shipping on every order."),
  "/returns": page("/returns", "Returns & Refund Policy | Ishavya", "Ishavya's returns, replacements and refund policy for products and consultations."),
  "/terms": page("/terms", "Terms of Service | Ishavya", "The terms that apply when you use the Ishavya website, shop or book a consultation."),
  "/privacy": page("/privacy", "Privacy Policy | Ishavya", "How Ishavya collects, uses and protects your personal information."),
  "/disclaimer": page("/disclaimer", "Disclaimer | Ishavya", "Astrology guidance and spiritual products on Ishavya are not a substitute for medical, legal or financial advice."),
  "/kundli": page("/kundli", "Free Kundli PDF — Vedic Birth Chart Report | Ishavya",
    "Your free Vedic Kundli PDF: Lagna and divisional charts, planet positions, KP, Shadbala, Ashtakvarga and dasha timelines. One free report per account."),
};

// Free Kundli (/kundli). In STATIC_PAGES (so in the sitemap) since the
// feature went on; if FEATURE_KUNDLI is ever turned off, take it out again.
export const KUNDLI_PAGE: PageMeta = STATIC_PAGES["/kundli"];

const PRIVATE = (title: string): PageMeta => ({ title: `${title} — Ishavya`, description: STATIC_PAGES["/"].description, noindex: true });
export const PRIVATE_PAGES = {
  cart: PRIVATE("Your cart"),
  wishlist: PRIVATE("Your favourites"),
  checkout: PRIVATE("Checkout"),
  confirmation: PRIVATE("Order placed"),
  account: PRIVATE("My account"),
  auth: PRIVATE("Log in"),
  track: PRIVATE("Track your order"),
  dashboard: PRIVATE("Astrologer dashboard"),
  notFound: PRIVATE("Page not found"),
  customersOnly: PRIVATE("For customers"),
} as const;

// ── Products ─────────────────────────────────────────────────────────────────
export interface ProductSeoInput {
  slug: string;
  name: string;
  subtitle?: string;
  category?: string;
  /** In rupees. */
  price: number;
  img?: string;
  images?: string[];
  description?: string | string[];
  shortDesc?: string;
  stock?: number;
  /** Real customer reviews only. */
  rating?: { average: number; count: number };
}

const text = (v: string | string[] | undefined) => (Array.isArray(v) ? v.join(" ") : v || "");

export function productMeta(p: ProductSeoInput): PageMeta {
  const path = `/shop/${encodeURIComponent(p.slug)}`;
  const about = text(p.description) || p.shortDesc || p.subtitle || "";
  const description = clip(
    `${p.name}${about ? ` — ${about}` : ""} Energised before it ships. ₹${Math.round(p.price).toLocaleString("en-IN")}, free shipping.`,
    160,
  );
  const images = [p.img, ...(p.images || [])].filter((x): x is string => !!x).map(absoluteUrl);
  const product: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: clip(about || p.name, 500),
    image: [...new Set(images)],
    sku: p.slug,
    brand: { "@type": "Brand", name: SITE_NAME },
    ...(p.category ? { category: p.category } : {}),
    offers: {
      "@type": "Offer",
      url: absoluteUrl(path),
      priceCurrency: "INR",
      price: Number(p.price.toFixed(2)),
      availability: p.stock === undefined || p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: SITE_NAME },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "INR" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
      },
    },
  };
  if (p.rating && p.rating.count > 0 && p.rating.average > 0) {
    product.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Number(p.rating.average.toFixed(1)),
      reviewCount: p.rating.count,
      bestRating: 5,
      worstRating: 1,
    };
  }
  return {
    path,
    title: clip(`${p.name} — Buy Online | ${SITE_NAME}`, 70),
    description,
    image: images[0],
    ...(images[0] ? { preload: { href: images[0] } } : {}),
    ogType: "product",
    jsonLd: [
      product,
      breadcrumbLd([
        { name: "Home", path: "/" },
        { name: "Shop", path: "/shop" },
        ...(p.category ? [{ name: p.category, path: `/shop?category=${encodeURIComponent(p.category)}` }] : []),
        { name: p.name, path },
      ]),
    ],
  };
}

// ── Blog posts ───────────────────────────────────────────────────────────────
const isoDate = (d: string) => {
  const t = Date.parse(d);
  return Number.isNaN(t) ? undefined : new Date(t).toISOString().slice(0, 10);
};

export function articleMeta(post: BlogPost, authorName?: string): PageMeta {
  const path = `/blog/${post.slug}`;
  const author = authorName || post.author.name;
  const published = isoDate(post.date);
  return {
    path,
    title: clip(`${post.title} | ${SITE_NAME}`, 70),
    description: clip(post.excerpt, 160),
    image: post.coverImage,
    preload: { href: post.coverImage },
    ogType: "article",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: clip(post.title, 110),
        description: clip(post.excerpt, 300),
        image: [post.coverImage],
        ...(published ? { datePublished: published, dateModified: published } : {}),
        author: { "@type": "Person", name: author },
        publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: LOGO_URL } },
        mainEntityOfPage: absoluteUrl(path),
      },
      breadcrumbLd([
        { name: "Home", path: "/" },
        { name: "Blog", path: "/blog" },
        { name: post.title, path },
      ]),
    ],
  };
}

export const blogPosts = () => BLOG_POSTS;
