// What the checkout steps hand to each other. Kept in sessionStorage (same keys
// as before) so a page refresh mid-checkout loses nothing, and cleared on logout
// by AuthContext.
import { sessionStore } from "@/lib/storage";
import type { CheckoutAddress, OrderResult } from "./types";

const KEYS = {
  address: "Ishavya_shipping_addr",
  orderId: "Ishavya_last_order_id",
  items: "Ishavya_last_order_items",
  total: "Ishavya_order_total",
  eta: "Ishavya_order_eta",
  paymentMode: "Ishavya_payment_mode",
  orderAddress: "Ishavya_last_order_addr",
} as const;

export const checkoutSession = {
  getAddress(): CheckoutAddress | null {
    const a = sessionStore.getJSON<CheckoutAddress>(KEYS.address);
    return a && (a.line1 || a.address || a.address_line1 || a.city) ? a : null;
  },
  setAddress(addr: CheckoutAddress) {
    sessionStore.set(KEYS.address, addr);
  },
  clearAddress() {
    sessionStore.remove(KEYS.address);
  },

  /** Remembered while paying, so the confirmation page never flashes ₹0. */
  setPendingTotal(total: number) {
    if (total > 0) sessionStore.set(KEYS.total, String(total));
  },

  saveOrderResult(r: OrderResult) {
    sessionStore.set(KEYS.orderId, r.orderId);
    sessionStore.set(KEYS.items, r.items);
    sessionStore.set(KEYS.total, String(r.total));
    sessionStore.set(KEYS.eta, r.eta);
    sessionStore.set(KEYS.paymentMode, r.paymentMode);
    if (r.address) sessionStore.set(KEYS.orderAddress, r.address);
    else sessionStore.remove(KEYS.orderAddress);
  },
  getOrderResult(): Partial<OrderResult> {
    const total = Number(sessionStore.getString(KEYS.total));
    return {
      orderId: sessionStore.getString(KEYS.orderId) || undefined,
      items: sessionStore.getJSON(KEYS.items) || [],
      total: Number.isFinite(total) ? total : 0,
      eta: sessionStore.getString(KEYS.eta) || undefined,
      paymentMode: (sessionStore.getString(KEYS.paymentMode) as OrderResult["paymentMode"]) || "ONLINE",
      address: sessionStore.getJSON<CheckoutAddress>(KEYS.orderAddress),
    };
  },
};
