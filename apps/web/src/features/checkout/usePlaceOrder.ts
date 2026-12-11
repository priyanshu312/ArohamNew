// The payment step: the chosen address, and paying for the cart.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "@ishavya/shared-auth";
import { useCart } from "@ishavya/shared-state";
import { MAROON } from "@ishavya/shared-config/theme";
import { COD_FEE_RUPEES } from "@ishavya/shared-config/payments";
import { outcomeMessage, placeOrder } from "./placeOrder";
import { checkoutSession } from "./session";
import type { PaymentMethod, PlaceOrderOutcome } from "./types";

export interface PayResult {
  outcome: PlaceOrderOutcome;
  /** Message to show the customer, if any. */
  notice: string | null;
}

export function usePlaceOrder() {
  const navigate = useNavigate();
  const { items, clearCart, total, appliedCoupon, removeCoupon } = useCart();
  const { user, openAuth } = useAuth();
  const [placing, setPlacing] = useState(false);
  const [address] = useState(() => checkoutSession.getAddress());

  useEffect(() => { checkoutSession.setPendingTotal(total); }, [total]);

  const pay = async (method: PaymentMethod): Promise<PayResult> => {
    if (items.length === 0) return { outcome: { status: "order-failed", message: "Your cart is empty." }, notice: "Your cart is empty." };
    const current = checkoutSession.getAddress();
    if (!current) {
      navigate("/checkout");
      const notice = "No delivery address selected. Please provide a delivery address first.";
      return { outcome: { status: "order-failed", message: notice }, notice };
    }

    const rawPhone = String(user?.user_metadata?.phone || current.phone || "").replace(/\D/g, "");
    const phone = rawPhone.length > 10 ? rawPhone.slice(-10) : rawPhone;
    const couponCode = appliedCoupon?.code;

    setPlacing(true);
    let outcome: PlaceOrderOutcome;
    try {
      outcome = await placeOrder({
        method,
        items,
        address: current,
        promoCode: couponCode,
        total: method === "cod" ? total + COD_FEE_RUPEES : total,
        prefill: {
          name: user?.user_metadata?.full_name || current.full_name || current.name || "Devotee",
          email: user?.email || current.email || "",
          contact: phone.length === 10 ? `+91${phone}` : phone,
        },
        themeColor: MAROON,
      });
    } catch (err: any) {
      console.error("Payment init error:", err);
      outcome = { status: "order-failed", message: err?.message || "Error initiating payment." };
    } finally {
      setPlacing(false);
    }

    if (outcome.status === "confirmed") {
      setTimeout(() => clearCart(), 500);
      navigate("/checkout/confirm");
    } else if (outcome.status === "coupon-rejected") {
      removeCoupon();
    } else if (outcome.status === "login-expired") {
      openAuth();
    }
    return { outcome, notice: outcomeMessage(outcome, method, couponCode) };
  };

  return { address, placing, pay };
}
