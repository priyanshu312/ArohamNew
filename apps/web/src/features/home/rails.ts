// The home page's horizontal product rows. Each row ranks the catalogue its
// own way; a row with fewer than three products is left out.
import type { IshavyaProduct } from "@ishavya/shared-types";

export interface Rail { id: string; title: string; accent: string; detail: string; href: string; products: IshavyaProduct[] }

const MIN = 3;
const MAX = 10;
const discount = (p: IshavyaProduct) => (p.original > p.price ? 1 - p.price / p.original : 0);
const byRating = (a: IshavyaProduct, b: IshavyaProduct) => (b.rating || 0) - (a.rating || 0) || (b.reviews || 0) - (a.reviews || 0);
const inStock = (p: IshavyaProduct) => p.stock == null || Number(p.stock) > 0 || !!p.variantCount;

const RAILS: Array<Omit<Rail, "products"> & { pick: (all: IshavyaProduct[]) => IshavyaProduct[] }> = [
  { id: "trending", title: "Top ", accent: "trending", detail: "What most people are adding to their cart", href: "/shop",
    pick: L => [...L].sort((a, b) => (b.reviews || 0) - (a.reviews || 0) || byRating(a, b)) },
  { id: "value", title: "Best for ", accent: "money", detail: "The biggest savings on the same quality", href: "/shop?sort=price-asc",
    pick: L => L.filter(p => discount(p) > 0).sort((a, b) => discount(b) - discount(a)) },
  { id: "rudraksha", title: "Rudraksha & ", accent: "malas", detail: "For japa, calm and daily wear", href: "/shop?categories=Rudraksha,Mala,Bracelet",
    pick: L => L.filter(p => ["Rudraksha", "Mala", "Bracelet"].includes(p.category || "")).sort(byRating) },
  { id: "under-1000", title: "Under ", accent: "₹1,000", detail: "Easy first remedies", href: "/shop?maxPrice=1000",
    pick: L => L.filter(p => p.price < 1000).sort(byRating) },
  { id: "gemstones", title: "Gemstones, ", accent: "certified", detail: "Every stone comes with a lab report", href: "/shop?category=Gemstone",
    pick: L => L.filter(p => p.category === "Gemstone").sort(byRating) },
];

/** Takes one card per listing (groupVariants output). */
export function buildRails(listings: IshavyaProduct[]): Rail[] {
  const live = listings.filter(inStock);
  return RAILS
    .map(({ pick, ...rail }) => ({ ...rail, products: pick(live).slice(0, MAX) }))
    .filter(r => r.products.length >= MIN);
}

/** The shop tabs above the rows, each opening that part of the shop. */
export const SHOP_TABS = [
  { label: "Bestsellers", href: "/shop" },
  { label: "Rudraksha", href: "/shop?category=Rudraksha" },
  { label: "Gemstones", href: "/shop?category=Gemstone" },
  { label: "Yantras", href: "/shop?category=Yantra" },
  { label: "Malas", href: "/shop?categories=Mala,Bracelet" },
  { label: "Vastu", href: "/shop?category=Vastu" },
];

/** "From ₹450": the lowest price in the shop. */
export const lowestPrice = (listings: IshavyaProduct[]) =>
  listings.reduce<number | null>((min, p) => (p.price > 0 && (min == null || p.price < min) ? p.price : min), null);

/** The four cards above the rows: the shop's curated order (displayOrder), in stock. */
export function featuredProducts(listings: IshavyaProduct[], n = 4): IshavyaProduct[] {
  return listings
    .filter(inStock)
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (a.p.displayOrder ?? Infinity) - (b.p.displayOrder ?? Infinity) || a.i - b.i)
    .slice(0, n)
    .map(x => x.p);
}
