// The home page's review cards and the score beside them, from real reviews
// only. With no reviews the section isn't shown.
import type { IshavyaProduct } from "@ishavya/shared-types";
import type { LatestReview } from "@ishavya/shared-hooks/useReviews";

export interface ReviewScore { average: number; count: number }

/** Average star rating across the catalogue, weighted by each product's review count. */
export function shopScore(products: IshavyaProduct[]): ReviewScore | null {
  let count = 0, total = 0;
  for (const p of products) {
    const n = Number(p.reviews) || 0;
    if (n > 0 && p.rating) { count += n; total += n * Number(p.rating); }
  }
  return count ? { average: Math.round((total / count) * 10) / 10, count } : null;
}

export interface ReviewCard { id: string; stars: number; text: string; product: string; productHref: string; name: string; verified: boolean; city: string; photo: string; role?: string }

export function toReviewCards(reviews: LatestReview[], max = 4): ReviewCard[] {
  return reviews.slice(0, max).map(r => ({
    id: String(r.id),
    stars: Math.max(1, Math.min(5, Math.round(Number(r.rating) || 0))),
    text: [r.title, r.body].filter(Boolean).join(". "),
    product: r.productName,
    productHref: r.productSlug ? `/shop/${r.productSlug}` : "/shop",
    name: r.name || "Ishavya customer",
    verified: !!r.verified,
    city: r.city || "",
    photo: r.photo || "",
  }));
}
