// "Check delivery" on the product page: the place a PIN code belongs to and
// when an order to it would arrive.
import { getShiprocketDeliveryEstimate, FALLBACK_DELIVERY } from "@ishavya/shared-api/shipping";
import { lookupPincode } from "@/lib/pincode";

export interface DeliveryCheck {
  city?: string;
  state?: string;
  date?: string;
  cod?: boolean;
  carrier?: string;
  /** The standard estimate, because the courier couldn't be asked. */
  fallback?: boolean;
  error?: string;
}

export const isValidPin = (pin: string) => /^\d{6}$/.test(pin);

export async function checkDelivery(pin: string): Promise<DeliveryCheck> {
  if (!isValidPin(pin)) return { error: "Please enter a valid 6-digit pincode." };
  try {
    const [place, est] = await Promise.all([lookupPincode(pin), getShiprocketDeliveryEstimate(pin)]);
    return {
      city: place?.city || est.city || "",
      state: place?.state || est.state || "",
      date: est.deliveryDate,
      cod: est.codAvailable,
      carrier: est.courier,
    };
  } catch (e) {
    console.error("Pincode check error", e);
    return { date: FALLBACK_DELIVERY, cod: true, carrier: "", fallback: true };
  }
}
