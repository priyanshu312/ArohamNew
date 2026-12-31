// The product page's buy box: quantity (capped at what's in stock), add to
// cart, and buy now (add, then straight on to checkout).
import { useState } from "react";
import { useNavigate } from "react-router";
import type { IshavyaProduct } from "@ishavya/shared-types";
import { useCart } from "@ishavya/shared-state";
import { useProductEvents } from "./useProductEvents";
import { useIsAstrologer, showCustomerOnlyNote } from "@/features/auth";

export const CHECKOUT_PATH = "/checkout";

export function useBuyBox(product: IshavyaProduct | null) {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const trackEvent = useProductEvents();
  const astrologer = useIsAstrologer();
  // Kept per product, so another option (another stock count) starts at one.
  const [picked, setPicked] = useState({ id: product?.id, qty: 1 });
  const qty = picked.id === product?.id ? picked.qty : 1;
  const setQty = (f: (q: number) => number) => setPicked({ id: product?.id, qty: f(qty) });
  const stock = Number(product?.stock ?? 0);
  const inStock = stock > 0;

  const add = () => {
    if (!product || !inStock) return false;
    if (astrologer) { showCustomerOnlyNote(); return false; }
    addToCart(product, qty);
    trackEvent(product.id, "add_to_cart");
    return true;
  };

  return {
    qty,
    stock,
    inStock,
    /** Shown once the shopper has asked for all there is. */
    atLimit: inStock && qty >= stock,
    total: (product?.price ?? 0) * qty,
    decrease: () => setQty(q => Math.max(1, q - 1)),
    increase: () => setQty(q => Math.min(stock, q + 1)),
    add,
    buyNow: () => {
      if (!add()) return;
      navigate(CHECKOUT_PATH);
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    },
  };
}

export type BuyBox = ReturnType<typeof useBuyBox>;
