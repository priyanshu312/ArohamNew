// "You may also like": other listings from the same category first, then the
// rest of the shop, one card per listing and never the product itself.
import { groupVariants } from "@ishavya/shared-hooks/useProducts";
import type { IshavyaProduct } from "@ishavya/shared-types";

const listingKey = (p: IshavyaProduct) => p.variantGroup || `id:${p.id}`;

export function relatedProducts(products: IshavyaProduct[], product: IshavyaProduct, limit = 4): IshavyaProduct[] {
  const own = listingKey(product);
  const live = groupVariants(products).filter(p => listingKey(p) !== own && (p.stock == null || Number(p.stock) > 0 || !!p.variantCount));
  const same = live.filter(p => p.category === product.category);
  const rest = live.filter(p => p.category !== product.category);
  return [...same, ...rest].slice(0, limit);
}
