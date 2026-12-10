// Delivery dates per PIN code (Shiprocket, with a standard fallback).
import { useCallback, useRef, useState } from "react";
import { getShiprocketDeliveryEstimate, FALLBACK_DELIVERY, type ShippingEstimate } from "@ishavya/shared-api/shipping";

export function useDeliveryEstimates() {
  const [estimates, setEstimates] = useState<Record<string, ShippingEstimate>>({});
  const requested = useRef(new Set<string>());

  const requestEstimate = useCallback(async (pincode: string) => {
    const pin = String(pincode || "").replace(/\D/g, "").slice(0, 6);
    if (pin.length !== 6 || requested.current.has(pin)) return;
    requested.current.add(pin);
    const est = await getShiprocketDeliveryEstimate(pin);
    if (est) setEstimates((prev) => ({ ...prev, [pin]: est }));
  }, []);

  return { estimates, requestEstimate, fallbackDate: FALLBACK_DELIVERY };
}
