// Pure shop listing rules: which products a filter keeps, the sort orders,
// the shelves the plain shop is laid out in, and how filters map to the URL.
// No React here, so every rule is unit-tested on its own.
import { PURPOSES } from "@ishavya/shared-config/data";
import type { IshavyaProduct } from "@ishavya/shared-types/product";

/** The price choices in the shop sidebar. "any" doesn't filter. */
export const PRICE_BANDS = [
  { key: "any", label: "Any price", keep: () => true },
  { key: "u1", label: "Under ₹1,000", keep: (n: number) => n < 1000 },
  { key: "u5", label: "₹1,000 – ₹5,000", keep: (n: number) => n >= 1000 && n <= 5000 },
  { key: "u25", label: "₹5,000 – ₹25,000", keep: (n: number) => n > 5000 && n <= 25000 },
  { key: "o25", label: "Above ₹25,000", keep: (n: number) => n > 25000 },
] as const;
export type PriceBand = (typeof PRICE_BANDS)[number]["key"];
const bandFor = (key: string | null) => PRICE_BANDS.find(b => b.key === key) ?? PRICE_BANDS[0];

export type ShopSort = "featured" | "price-asc" | "price-desc" | "newest" | "rating" | (string & {});

export interface ShopFilters {
  cats: string[];
  prps: string[];
  cols: string[];
  price: PriceBand;
  /** Free text from the shop's search box. */
  q: string;
  sort: ShopSort;
}

export function isSameCategory(prodCategory?: string, filterCat?: string): boolean {
  if (!prodCategory || !filterCat) return false;
  const pCatNorm = prodCategory.toLowerCase().trim().replace(/s$/, "");
  const cNorm = filterCat.toLowerCase().trim().replace(/s$/, "");
  return pCatNorm === cNorm || prodCategory.toLowerCase().trim() === filterCat.toLowerCase().trim();
}

// The shop's kinds of product: the tiles at the top and the sidebar's
// category choices. Categories with one or two products share a shelf, since
// a tile holding one product looks broken.
export const SHELVES = [
  { title: "Yantras", cats: ["Yantra"], img: "/images/products/meru-shree-yantra-brass.webp" },
  { title: "Gemstones & Jewellery", cats: ["Pendant", "Ring", "Gemstone"], img: "/images/products/navratna-pendant-silver.webp" },
  { title: "Rudraksha & Mala", cats: ["Rudraksha", "Mala", "Bracelet"], img: "/images/products/rudraksha-5-mukhi.webp" },
  { title: "Vastu", cats: ["Vastu", "Potli"], img: "/images/products/vastu-pyramid-brass.webp" },
  { title: "Idols", cats: ["Idols"], img: "/images/products/rashi-idol-ganesh-pyrite.webp" },
];
export type Shelf = (typeof SHELVES)[number];

export function isShelf(cats: string[], shelf: Shelf) {
  return cats.length === shelf.cats.length && shelf.cats.every(c => cats.includes(c));
}

export function inShelf(p: IshavyaProduct, shelf: Shelf) {
  return shelf.cats.some(c => isSameCategory(p.category, c));
}

// Listings that differ only in which mantra is written on them read as the
// same card repeated, so the shop shows each family as one card that opens
// the family (/shop?family=<key>). Every member keeps its own product page.
export const FAMILIES = [
  {
    key: "bhojpatra",
    name: "Bhojpatra Yantra",
    title: "Bhojpatra Yantras",
    subtitle: "Handwritten on bhojpatra",
    blurb: "Each yantra is handwritten on bhojpatra. Pick the one you need, then its size.",
    match: (p: IshavyaProduct) => /bhojpatra/i.test(p.variantGroup || p.name),
  },
];
export type Family = (typeof FAMILIES)[number];

export type ListedProduct = IshavyaProduct & { familyKey?: string; familyCount?: number };

/** Replaces each family's members with one card, at the first member's place. */
export function collapseFamilies(listed: IshavyaProduct[]): ListedProduct[] {
  const out: ListedProduct[] = [];
  const placed = new Set<string>();
  for (const p of listed) {
    const fam = FAMILIES.find(f => f.match(p));
    if (!fam) {
      out.push(p);
      continue;
    }
    const members = listed.filter(fam.match);
    if (members.length < 2) {
      out.push(p);
      continue;
    }
    if (placed.has(fam.key)) continue;
    placed.add(fam.key);
    const cheapest = members.reduce((a, b) => (b.price < a.price ? b : a));
    out.push({
      ...cheapest,
      name: fam.name,
      subtitle: `${fam.subtitle} · ${members.length} types`,
      variantCount: undefined,
      familyKey: fam.key,
      familyCount: members.length,
    });
  }
  return out;
}

/** Whether a "collection" chip (trending, discounts, combos, favourites) keeps the product. */
function matchesCollections(p: IshavyaProduct, cols: string[]): boolean {
  let matchesCol = false;
  const lowerCols = cols.map(c => c.toLowerCase());

  if (lowerCols.some(c => c.includes("discount") || c.includes("sale") || c.includes("off"))) {
    if (p.original && p.original > p.price) matchesCol = true;
  }
  if (lowerCols.some(c => c.includes("trending") || c.includes("bestsell") || c.includes("top pick"))) {
    if ((p.rating || 0) >= 4.7 || (p.badges && p.badges.some(b => b.toLowerCase().includes("bestseller") || b.toLowerCase().includes("trending")))) {
      matchesCol = true;
    }
  }
  if (lowerCols.some(c => c.includes("combo") || c.includes("kit") || c.includes("bundle"))) {
    if (
      p.name.toLowerCase().includes("kit") ||
      p.name.toLowerCase().includes("combo") ||
      p.name.toLowerCase().includes("bundle") ||
      (p.category && (p.category.toLowerCase().includes("kit") || p.category.toLowerCase().includes("combo")))
    ) {
      matchesCol = true;
    }
  }
  if (lowerCols.some(c => c.includes("fav"))) {
    if ((p.reviews || 0) >= 200 || (p.rating || 0) >= 4.8) matchesCol = true;
  }

  // An unknown collection name (e.g. a marketing title in the URL) doesn't filter.
  if (!matchesCol) {
    const isKnownFilter = lowerCols.some(c =>
      c.includes("discount") || c.includes("sale") || c.includes("trending") ||
      c.includes("bestsell") || c.includes("combo") || c.includes("kit") || c.includes("fav")
    );
    if (!isKnownFilter) matchesCol = true;
  }

  // Combos and kits never empty the shop: when none exist, everything shows.
  if (!matchesCol && lowerCols.some(c => c.includes("combo") || c.includes("kit"))) {
    matchesCol = true;
  }
  return matchesCol;
}

/** Every word of the query appears in the name, subtitle, category or purpose. */
export function matchesQuery(p: IshavyaProduct, q: string): boolean {
  const hay = [p.name, p.subtitle, p.category, p.purpose].filter(Boolean).join(" ").toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every(w => hay.includes(w));
}

export function matchesFilters(p: IshavyaProduct, f: Omit<ShopFilters, "sort">): boolean {
  if (f.cats.length && !f.cats.some(c => isSameCategory(p.category, c))) return false;
  if (f.prps.length && !f.prps.some(prp => prp.toLowerCase() === (p.purpose || "").trim().toLowerCase())) return false;
  if (f.cols.length && !matchesCollections(p, f.cols)) return false;
  if (!bandFor(f.price).keep(p.price)) return false;
  if (f.q && !matchesQuery(p, f.q)) return false;
  return true;
}

export function compareProducts(sort: ShopSort) {
  return (a: IshavyaProduct, b: IshavyaProduct): number => {
    if (sort === "price-asc") return a.price - b.price;
    if (sort === "price-desc") return b.price - a.price;
    if (sort === "newest") return b.id - a.id;
    if (sort === "rating") {
      // A product nobody has rated ranks below every rated one, rather than
      // mixing in at zero stars as though it had been rated badly.
      const ar = (a.reviews || 0) > 0 ? (a.rating || 0) : -1;
      const br = (b.reviews || 0) > 0 ? (b.rating || 0) : -1;
      if (ar !== br) return br - ar;
      return (a.displayOrder ?? 1000) - (b.displayOrder ?? 1000);
    }
    // Featured, the default: the curated shop order — categories in the order
    // the brand leads with, and the products people look for before the long
    // tail. Ordering by id instead meant the sequence products happened to be
    // added in was the sequence shoppers saw.
    return (a.displayOrder ?? 1000) - (b.displayOrder ?? 1000) || a.id - b.id;
  };
}

export function filterAndSort<T extends IshavyaProduct>(list: T[], f: ShopFilters): T[] {
  return list.filter(p => matchesFilters(p, f)).sort(compareProducts(f.sort));
}

const splitList = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

/** Filters as a shared link or the Back button left them in the URL. */
export function filtersFromParams(params: URLSearchParams): ShopFilters {
  const one = (k: string) => params.get(k) || "";
  const title = one("title") || one("collection");
  return {
    cats: one("categories") ? splitList(one("categories")) : one("category") ? [one("category")] : [],
    prps: one("purposes") ? splitList(one("purposes")) : one("purpose") ? [one("purpose")] : [],
    cols: one("collections") ? splitList(one("collections")) : title ? [title] : [],
    price: bandFor(one("price")).key,
    q: one("q"),
    // Must match one of the dropdown's values, or its trigger renders blank.
    sort: one("sort") || "featured",
  };
}

/** The URL for the current filters, so Back from a product restores them. */
export function filtersToParams(f: ShopFilters, family: string): URLSearchParams {
  const next = new URLSearchParams();
  if (family) next.set("family", family);
  if (f.cats.length === 1) next.set("category", f.cats[0]);
  else if (f.cats.length > 1) next.set("categories", f.cats.join(","));
  if (f.prps.length === 1) next.set("purpose", f.prps[0]);
  else if (f.prps.length > 1) next.set("purposes", f.prps.join(","));
  if (f.cols.length === 1) next.set("title", f.cols[0]);
  else if (f.cols.length > 1) next.set("collections", f.cols.join(","));
  if (f.price !== "any") next.set("price", f.price);
  if (f.q) next.set("q", f.q);
  if (f.sort !== "featured") next.set("sort", f.sort);
  return next;
}

/** The heading above the list. "Sacred Products" means the plain shop. */
export function displayTitleFor(f: ShopFilters, titleParam: string, family?: Family): string {
  const activeShelf = SHELVES.find(s => isShelf(f.cats, s));
  let title = titleParam || (f.cats.length === 1 ? f.cats[0] : f.prps.length === 1 ? f.prps[0] : "Sacred Products");
  if (activeShelf) title = activeShelf.title;
  else if (f.cats.length === 1) title = f.cats[0];
  else if (f.cats.length > 1 || f.prps.length > 1 || f.cols.length > 1) title = "Filtered Products";
  if (family) title = family.title;
  return title;
}

/** The known purposes first, then any the catalogue has that the list lacks. */
export function purposeOptions(listed: IshavyaProduct[]): string[] {
  return [
    ...PURPOSES,
    ...Array.from(new Set(listed.map(p => (p.purpose || "").trim()).filter(Boolean)))
      .filter(prp => !PURPOSES.some(kp => kp.toLowerCase() === prp.toLowerCase())),
  ];
}
