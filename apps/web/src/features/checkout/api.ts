// The only module that talks to the backend about placing orders.
import { api } from "@ishavya/shared-api";
import type { CartItem } from "@ishavya/shared-types/cart";
import type { CheckoutAddress } from "./types";

export interface CreatedOrder {
  orderId?: string;
  razorpayOrderId?: string;
  keyId?: string;
  amount?: number;
  pricing?: { promoApplied?: boolean; promoReason?: string };
}

export function createOrder(input: {
  items: CartItem[];
  address: CheckoutAddress;
  promoCode?: string;
  cod?: boolean;
}): Promise<CreatedOrder> {
  return api("/orders", {
    method: "POST",
    body: JSON.stringify({
      items: input.items.map((i) => ({ id: i.product.id, qty: i.qty })),
      address: input.address,
      ...(input.cod ? { paymentMode: "COD" } : {}),
      checkoutType: "cart",
      promoCode: input.promoCode || undefined,
    }),
  });
}

export function verifyPayment(input: {
  orderId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) {
  return api("/payments/verify", { method: "POST", body: JSON.stringify(input) });
}

/** Cancels a pending order (also releases its reserved stock). */
export function cancelOrder(orderId: string) {
  return api(`/orders/${encodeURIComponent(orderId)}/cancel`, { method: "POST" });
}
