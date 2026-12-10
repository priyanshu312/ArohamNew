// "Seen it, worn it, filmed it." The agency's placeholder reels: their stock
// photos, captions and handles until real customer videos replace them (add
// `video` to play one). Each reel's "Shop this" goes to a real product, the
// best match for `pick` in our catalogue. Puja and kit reels follow those
// features' switches.
import type { IshavyaProduct } from "@ishavya/shared-types";
import { FEATURE_KITS, FEATURE_PUJA } from "@/config/features";

const U = (id: string, w: number, h: number) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=75`;

export interface ReelSource {
  id: string;
  handle: string;
  caption: string;
  views: string;
  length: string;
  poster: string;
  big: string;
  video?: string;
  /** Which product to offer: by category or purpose. */
  pick: { category?: string; purpose?: string };
  show?: boolean;
}

export const REELS: ReelSource[] = [
  { id: "r1", handle: "@vivek.hyd", caption: "Unboxing my first rudraksha, with the X-ray certificate", views: "12.4k", length: "0:34",
    poster: U("photo-1774438466338-c5de7419f9c5", 440, 782), big: U("photo-1774438466338-c5de7419f9c5", 640, 1138), pick: { category: "Rudraksha" } },
  { id: "r2", handle: "@meghana.k", caption: "We watched our Rudrabhishek live from Pune", views: "8.1k", length: "0:52",
    poster: U("photo-1757693352771-0e7ac1f790a4", 440, 782), big: U("photo-1757693352771-0e7ac1f790a4", 640, 1138), pick: { category: "Rudraksha" }, show: FEATURE_PUJA },
  { id: "r3", handle: "@sanjay.rao", caption: "Three months with Neelam: my honest review", views: "21.7k", length: "1:12",
    poster: U("photo-1774437676976-655ad890b6ff", 440, 782), big: U("photo-1774437676976-655ad890b6ff", 640, 1138), pick: { category: "Gemstone" } },
  { id: "r4", handle: "@priya.tales", caption: "What's inside the Shani Shanti Kit", views: "9.6k", length: "0:41",
    poster: "/brand/hero-shop.jpg", big: "/brand/hero-shop.jpg", pick: { purpose: "Protection" }, show: FEATURE_KITS },
  { id: "r5", handle: "@kavya.ganesh", caption: "Papa's Mahalakshmi puja, done in his name", views: "6.3k", length: "0:47",
    poster: U("photo-1639575668826-d6378418b110", 440, 782), big: U("photo-1639575668826-d6378418b110", 640, 1138), pick: { purpose: "Wealth" }, show: FEATURE_PUJA },
  { id: "r6", handle: "@arun.vlogs", caption: "The pran pratishtha recording I received", views: "15.2k", length: "0:29",
    poster: U("photo-1772460759845-671d3e70ce2b", 440, 782), big: U("photo-1772460759845-671d3e70ce2b", 640, 1138), pick: { purpose: "Wealth" } },
];

export interface Reel extends ReelSource { product: IshavyaProduct | null }

const best = (L: IshavyaProduct[]) => [...L].sort((a, b) => (b.reviews || 0) - (a.reviews || 0) || (b.rating || 0) - (a.rating || 0))[0] ?? null;

export function buildReels(listings: IshavyaProduct[], sources = REELS): Reel[] {
  return sources
    .filter(r => r.show !== false)
    .map(r => {
      const pool = listings.filter(p =>
        (r.pick.category ? p.category === r.pick.category : true) &&
        (r.pick.purpose ? (p.purpose || "").split(",").map(s => s.trim()).includes(r.pick.purpose) : true));
      return { ...r, product: best(pool) };
    });
}
