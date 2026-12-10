// The full-page cart: its lines (with the stock limit for "+"), the summary,
// and a few products to add.
import { useCart } from "@ishavya/shared-state";
import { groupVariants, useProducts } from "@ishavya/shared-hooks/useProducts";
import type { CartItem, IshavyaProduct } from "@ishavya/shared-types";

/** What the shopper saves against the listed (struck-through) prices. */
export function cartSavings(items: CartItem[]): number {
  return items.reduce((t, i) => t + Math.max(0, (Number(i.product.original) || 0) - i.product.price) * i.qty, 0);
}

/** Popular listings that aren't in the cart already, in stock. */
export function cartSuggestions(products: IshavyaProduct[], items: CartItem[], limit = 4): IshavyaProduct[] {
  const inCart = new Set(items.flatMap(i => [`id:${i.product.id}`, i.product.variantGroup ? `g:${i.product.variantGroup}` : ""]));
  return groupVariants(products)
    .filter(p => !inCart.has(`id:${p.id}`) && !(p.variantGroup && inCart.has(`g:${p.variantGroup}`)))
    .filter(p => p.stock == null || Number(p.stock) > 0 || !!p.variantCount)
    .sort((a, b) => (Number(b.reviews) || 0) - (Number(a.reviews) || 0) || (a.displayOrder ?? 1000) - (b.displayOrder ?? 1000))
    .slice(0, limit);
}

export function useCartPage() {
  const { items, subtotal, updateQty, removeFromCart, cartReady } = useCart();
  const { products } = useProducts();
  return {
    ready: cartReady,
    lines: items.map(i => ({
      ...i,
      lineTotal: i.product.price * i.qty,
      /** "+" stops at what's in stock (when the stock is known). */
      atStockLimit: i.product.stock != null && i.qty >= Number(i.product.stock),
    })),
    subtotal,
    savings: cartSavings(items),
    total: subtotal,
    increase: (id: number) => updateQty(id, 1),
    decrease: (id: number) => updateQty(id, -1),
    remove: removeFromCart,
    suggestions: cartSuggestions(products, items),
  };
}

export type CartPageModel = ReturnType<typeof useCartPage>;
