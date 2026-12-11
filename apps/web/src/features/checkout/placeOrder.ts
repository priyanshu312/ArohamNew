// Places a cart order: online (create order → Razorpay → verify) or cash on delivery.
// Plain async code with no React, so every path is unit-tested.
//
// Rules kept from the old PaymentPage:
// - The backend creates the order before a single rupee is collected; if it
//   can't, nothing is charged.
// - The server recomputes the price. If it didn't accept the coupon the
//   customer saw, stop instead of charging a different amount.
// - A pending order the customer walks away from is cancelled, which also
//   releases its reserved stock.
// - A failed verify after payment is reported as such, never as success.
import { cachedDeliveryEstimate, FALLBACK_DELIVERY } from "@ishavya/shared-api/shipping";
import type { CartItem } from "@ishavya/shared-types/cart";
import { loadRazorpay, openRazorpayCheckout } from "@/lib/razorpay";
import { cancelOrder, createOrder, verifyPayment } from "./api";
import { checkoutSession } from "./session";
import type { CheckoutAddress, PaymentMethod, PlaceOrderOutcome } from "./types";

// Publishable key, safe in the frontend. The create-order response carries the
// authoritative one; this is only the default.
const RAZORPAY_KEY_ID = (import.meta.env.VITE_RAZORPAY_KEY_ID as string) || "rzp_test_TZzqUOKBG1qjVY";

export interface PlaceOrderInput {
  method: PaymentMethod;
  items: CartItem[];
  address: CheckoutAddress;
  /** Coupon the customer applied, if any. */
  promoCode?: string;
  /** Total the customer is looking at (₹). */
  total: number;
  prefill: { name?: string; email?: string; contact?: string };
  themeColor?: string;
}

async function cancelQuietly(orderId: string) {
  try {
    await cancelOrder(orderId);
  } catch (err) {
    // Non-fatal: nothing was charged; the worst case is a stray PENDING order.
    console.warn("Could not cancel the unpaid order:", err);
  }
}

function rememberResult(input: PlaceOrderInput, orderId: string) {
  const pin = String(input.address.pincode || input.address.pin || "");
  checkoutSession.saveOrderResult({
    orderId,
    items: input.items,
    total: input.total,
    eta: cachedDeliveryEstimate(pin)?.deliveryDate || input.address.deliveryDate || FALLBACK_DELIVERY,
    paymentMode: input.method === "cod" ? "COD" : "ONLINE",
    address: input.address,
  });
  checkoutSession.clearAddress();
}

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderOutcome> {
  const online = input.method === "online";

  // Load the gateway first, so no order is created that can't be paid.
  if (online && !(await loadRazorpay())) return { status: "gateway-unavailable" };

  let order;
  try {
    order = await createOrder({ items: input.items, address: input.address, promoCode: input.promoCode, cod: !online });
  } catch (err: any) {
    if (err?.status === 401) return { status: "login-expired" };
    return { status: "order-failed", message: err?.message || "The server is unreachable." };
  }

  const orderId = order?.orderId ? String(order.orderId) : "";
  if (!orderId) return { status: "order-failed", message: "The server did not return an order." };
  if (online && !order.razorpayOrderId) {
    await cancelQuietly(orderId);
    return { status: "order-failed", message: "The server did not return a payable order." };
  }

  if (input.promoCode && order.pricing && !order.pricing.promoApplied) {
    await cancelQuietly(orderId);
    return {
      status: "coupon-rejected",
      message: order.pricing.promoReason || `${input.promoCode} couldn't be applied to this order.`,
    };
  }

  if (!online) {
    // The server's amount is what the courier will collect (it includes the COD fee).
    rememberResult(order.amount ? { ...input, total: order.amount / 100 } : input, orderId);
    return { status: "confirmed", orderId };
  }

  const paid = await openRazorpayCheckout({
    key: order.keyId || RAZORPAY_KEY_ID,
    orderId: order.razorpayOrderId!,
    amountPaise: order.amount || Math.round(input.total * 100),
    name: "Ishavya",
    description: "Sacred Products – Temple Energized",
    image: typeof window !== "undefined" ? `${window.location.origin}/icon-192.png` : undefined,
    prefill: input.prefill,
    notes: { items_count: input.items.length },
    themeColor: input.themeColor,
  });

  if (paid.status !== "paid") {
    await cancelQuietly(orderId);
    if (paid.status === "failed") return { status: "gateway-unavailable" };
    return paid.lastError ? { status: "cancelled", lastError: paid.lastError } : { status: "cancelled" };
  }

  try {
    // The moment the order becomes real: signature check, CONFIRMED, stock, Shiprocket.
    await verifyPayment({
      orderId,
      razorpay_order_id: paid.response.razorpay_order_id,
      razorpay_payment_id: paid.response.razorpay_payment_id,
      razorpay_signature: paid.response.razorpay_signature,
    });
  } catch (err) {
    console.error("Payment verification failed:", err);
    return { status: "paid-unverified", paymentId: paid.response.razorpay_payment_id || "unknown" };
  }

  rememberResult(input, orderId);
  return { status: "confirmed", orderId };
}

/** The message to show the customer for an outcome, or null when there's nothing to say. */
export function outcomeMessage(outcome: PlaceOrderOutcome, method: PaymentMethod, couponCode?: string): string | null {
  switch (outcome.status) {
    case "confirmed":
      return null;
    case "cancelled":
      return outcome.lastError ? `Payment failed: ${outcome.lastError}` : null;
    case "gateway-unavailable":
      return "Failed to load payment gateway. Please check your internet connection and try again.";
    case "login-expired":
      return "Your login has expired, so we have not charged you.\n\nPlease log in again and tap Pay — your cart and address are saved.";
    case "order-failed":
      return method === "cod"
        ? `We couldn't place your order just now, and nothing has been confirmed.\n\n${outcome.message}\n\nPlease try again in a moment.`
        : `We couldn't start your order, so we have not charged you.\n\n${outcome.message}\n\n` +
          `Please try again in a moment. If it keeps happening, contact us on WhatsApp and nothing will be lost.`;
    case "coupon-rejected":
      return `Coupon ${couponCode ?? ""} isn't valid for this order — the price has been updated. Please review and ${method === "cod" ? "place the order" : "pay"} again.`;
    case "paid-unverified":
      return (
        `Your payment went through, but we could not confirm the order on our side.\n\n` +
        `Payment ref: ${outcome.paymentId}\n\n` +
        `Please send us that reference on WhatsApp (8306160032) and we will confirm or refund it right away. Do not pay again.`
      );
  }
}
