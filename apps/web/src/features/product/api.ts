// Product page server calls that aren't the product list itself.
import { api } from "@ishavya/shared-api";
import type { IshavyaProduct } from "@ishavya/shared-types/product";

export type Recommendation = IshavyaProduct & { reasonBadge?: string; shortDesc?: string };

/** "Frequently bought together" for one product. Empty when the engine has nothing. */
export async function getItemRecommendations(productId: number | string): Promise<Recommendation[]> {
  const res = await api(`/recommendations/item/${productId}`, { timeoutMs: 8000 });
  return Array.isArray(res?.recommendations) ? res.recommendations : [];
}

export type ProductEvent = "view_product" | "add_to_cart" | "purchase";

/** Tells the recommendation engine what a shopper did. Never throws. */
export async function sendProductEvent(userId: string, productId: number | string, eventType: ProductEvent) {
  try {
    await api(`/telemetry/event`, {
      method: "POST",
      body: JSON.stringify({ userId, productId: String(productId), eventType }),
      timeoutMs: 8000,
    });
  } catch (err) {
    console.error("Telemetry event failed", err);
  }
}
