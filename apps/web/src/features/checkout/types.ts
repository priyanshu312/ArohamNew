import type { CartItem } from "@ishavya/shared-types/cart";
import type { toOrderAddress } from "@/features/addresses";

export type PaymentMethod = "online" | "cod";

/** The delivery address chosen on the shipping step, as the order stores it. */
export type CheckoutAddress = ReturnType<typeof toOrderAddress> & {
  courier?: string;
  deliveryDate?: string;
  specialRequest?: string;
};

/** What the confirmation page shows after an order is placed. */
export interface OrderResult {
  orderId: string;
  items: CartItem[];
  total: number;
  eta: string;
  paymentMode: "ONLINE" | "COD";
  address: CheckoutAddress | null;
}

export type PlaceOrderOutcome =
  | { status: "confirmed"; orderId: string }
  /** Customer closed the payment window; the pending order was cancelled. */
  | { status: "cancelled"; lastError?: string }
  | { status: "gateway-unavailable" }
  | { status: "login-expired" }
  | { status: "order-failed"; message: string }
  /** The server didn't accept the coupon; the order was cancelled and nothing charged. */
  | { status: "coupon-rejected"; message: string }
  /** Money taken, but the server couldn't confirm the order. */
  | { status: "paid-unverified"; paymentId: string };
