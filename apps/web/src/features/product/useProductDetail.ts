// One product page's data: the product for the URL's slug, its variants, its
// reviews, and (when switched on) what's bought with it.
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@ishavya/shared-auth";
import { useProducts, variantOptions } from "@ishavya/shared-hooks/useProducts";
import { useReviews } from "@ishavya/shared-hooks/useReviews";
import { FEATURE_RECOMMENDATIONS } from "@/config/features";
import { localStore } from "@/lib/storage";
import { getItemRecommendations, sendProductEvent, type ProductEvent } from "./api";

const GUEST_ID_KEY = "Ishavya_guest_user_id";

export function useProductDetail(slug: string | undefined) {
  const { user } = useAuth();
  const { products, loading: productsLoading } = useProducts();
  const product = (slug && products.find(p => p.slug === slug)) || null;
  // Until the list arrives, an unknown slug may still be a real product.
  const isLoading = !product && (productsLoading || !slug);

  // Held here, not inside the Reviews tab, so the stars in the header show the
  // new average the moment a shopper posts — the products table only catches up
  // on the next fetch.
  const reviews = useReviews(product, products, user?.id);

  const recommendations = useQuery({
    queryKey: ["recommendations", product?.id],
    queryFn: () => getItemRecommendations(product!.id),
    enabled: FEATURE_RECOMMENDATIONS && !!product?.id,
    staleTime: 5 * 60_000,
  });

  const track = (eventType: ProductEvent) => {
    if (!FEATURE_RECOMMENDATIONS || !product) return;
    const userId = user?.id || localStore.getString(GUEST_ID_KEY) || "anonymous_user";
    void sendProductEvent(String(userId), product.id, eventType);
  };

  return {
    product,
    products,
    isLoading,
    variants: product ? variantOptions(products, product) : [],
    reviews,
    recommendations: recommendations.data ?? [],
    track,
  };
}
