// "What's on your mind?": each life area points to the products whose
// purpose fits it, and to the astrologers who can talk it through.
// Edit CONCERNS to change the tiles, their photos, or what each one suggests.
import type { IshavyaProduct } from "@ishavya/shared-types";
import type { Astrologer } from "@/features/consult";

export interface Concern {
  id: string;
  label: string;
  hindi: string;
  image: string;
  /** Product purposes (products.purpose) that suit this concern, best first. */
  purposes: string[];
  /** Or whole categories, for concerns a category answers better. */
  categories?: string[];
}

const photo = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=500&h=660&q=75`;

export const CONCERNS: Concern[] = [
  { id: "career", label: "Career", hindi: "करियर", image: photo("photo-1521737711867-e3b97375f902"), purposes: ["Career", "Victory", "Knowledge"] },
  { id: "marriage", label: "Marriage", hindi: "विवाह", image: photo("photo-1722952934708-749c22eb2e58"), purposes: ["Home Harmony", "Peace"] },
  { id: "health", label: "Health", hindi: "स्वास्थ्य", image: photo("photo-1549951490-363c7e240302"), purposes: ["Health", "Protection"] },
  { id: "money", label: "Money", hindi: "धन", image: photo("photo-1565374392032-8007fb37c26e"), purposes: ["Wealth"] },
  { id: "family", label: "Family", hindi: "परिवार", image: photo("photo-1780980301761-f6e0fa6f0bdf"), purposes: ["Peace", "Home Harmony", "Protection"] },
  { id: "home", label: "Home & Vastu", hindi: "वास्तु", image: photo("photo-1787390629829-abb32b3025c5"), purposes: ["Home Harmony"], categories: ["Vastu"] },
];

const purposesOf = (p: IshavyaProduct) => (p.purpose || "").split(",").map(s => s.trim()).filter(Boolean);

/** Higher is better: earlier purpose in the concern's list, then rating, then reviews. */
function score(p: IshavyaProduct, c: Concern): number {
  const inCategory = c.categories?.includes(p.category || "") ? 1 : 0;
  const rank = c.purposes.findIndex(x => purposesOf(p).includes(x));
  if (rank < 0 && !inCategory) return -1;
  const purposeScore = rank < 0 ? 0 : c.purposes.length - rank;
  return inCategory * 100 + purposeScore * 10 + (p.rating || 0) + Math.min(p.reviews || 0, 50) / 100;
}

export interface ConcernMatch {
  concern: Concern;
  astrologers: Astrologer[];
  product: IshavyaProduct | null;
  /** The best two remedies (product is the first). */
  products: IshavyaProduct[];
  shopHref: string;
}

/** Online first, then highest rated: who to suggest for any concern. */
export function topAstrologers(list: Astrologer[], n: number): Astrologer[] {
  const order = { online: 0, busy: 1, offline: 2 } as const;
  return [...list].sort((a, b) => order[a.status] - order[b.status] || b.rating - a.rating).slice(0, n);
}

export function matchConcern(id: string, data: { products: IshavyaProduct[]; astrologers: Astrologer[] }): ConcernMatch {
  const concern = CONCERNS.find(c => c.id === id) ?? CONCERNS[0];
  const ranked = data.products
    .filter(p => (p.stock == null || Number(p.stock) > 0 || p.variantCount) && score(p, concern) >= 0)
    .sort((a, b) => score(b, concern) - score(a, concern));
  const params = new URLSearchParams();
  if (concern.categories?.length) params.set("categories", concern.categories.join(","));
  else params.set("purposes", concern.purposes.join(","));
  return {
    concern,
    astrologers: topAstrologers(data.astrologers, 3),
    product: ranked[0] ?? null,
    products: ranked.slice(0, 2),
    shopHref: `/shop?${params}`,
  };
}
