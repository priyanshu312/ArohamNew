// Site-wide search over what the site already has loaded: products,
// astrologers and blog posts. Pure, so it's tested without a browser.
import type { IshavyaProduct } from "@ishavya/shared-types";
import type { Astrologer } from "@/features/consult";

export interface SearchablePost { slug: string; title: string; category: string; readTime: string; coverImage: string }

export interface SearchHit { href: string; title: string; detail: string; image: string; price?: number; round?: boolean }
export interface SearchResults { astrologers: SearchHit[]; products: SearchHit[]; posts: SearchHit[] }

export const POPULAR_SEARCHES = ["Rudraksha", "Gemstone", "Yantra", "Shani", "Marriage", "Career"];

const LIMITS = { astrologers: 4, products: 5, posts: 3 };

const matches = (q: string, ...fields: Array<string | string[] | undefined | null>) =>
  fields.flat().filter(Boolean).join(" ").toLowerCase().includes(q);

const textOf = (d: IshavyaProduct["description"]) => (Array.isArray(d) ? d.join(" ") : d || "");

export function searchSite(
  query: string,
  data: { products: IshavyaProduct[]; astrologers: Astrologer[]; posts: SearchablePost[] },
): SearchResults | null {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return null;
  return {
    astrologers: data.astrologers
      .filter(a => matches(q, a.name, a.title, a.specialties, a.languages))
      .slice(0, LIMITS.astrologers)
      .map(a => ({
        href: "/consult",
        title: a.name,
        detail: [a.specialties.slice(0, 2).join(" · "), a.experience].filter(Boolean).join(" · "),
        image: a.avatar,
        round: true,
      })),
    products: data.products
      .filter(p => matches(q, p.name, p.subtitle, p.category, p.purpose, p.useFor, p.shortDesc, textOf(p.description)))
      .slice(0, LIMITS.products)
      .map(p => ({ href: `/shop/${p.slug}`, title: p.name, detail: [p.category, p.subtitle].filter(Boolean).join(" · "), image: p.img, price: p.price })),
    posts: data.posts
      .filter(p => matches(q, p.title, p.category))
      .slice(0, LIMITS.posts)
      .map(p => ({ href: `/blog/${p.slug}`, title: p.title, detail: `${p.category} · ${p.readTime}`, image: p.coverImage })),
  };
}

export const isEmpty = (r: SearchResults) => !r.astrologers.length && !r.products.length && !r.posts.length;
