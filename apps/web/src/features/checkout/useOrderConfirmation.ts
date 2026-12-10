// What the confirmation page shows: the order just placed in this tab.
import { useState } from "react";
import { FALLBACK_DELIVERY } from "@ishavya/shared-api/shipping";
import { checkoutSession } from "./session";

export function useOrderConfirmation() {
  const [result] = useState(() => checkoutSession.getOrderResult());
  return {
    orderId: result.orderId ?? null,
    items: (result.items ?? []).map((item: any) => ({
      id: item.product?.id || Date.now(),
      name: item.product?.name || "Sacred Item",
      img: item.product?.img || "",
      price: item.product?.price || 0,
      qty: item.qty || 1,
    })),
    total: result.total ?? 0,
    eta: result.eta || FALLBACK_DELIVERY,
    paymentMode: result.paymentMode ?? "ONLINE",
    address: result.address ?? null,
  };
}
