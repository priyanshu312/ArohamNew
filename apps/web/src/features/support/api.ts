// Customer support: tracking an order without signing in, and the contact form.
import { api } from "@ishavya/shared-api";
import { supabase } from "@ishavya/shared-services";

const STATUS_LABEL: Record<string, string> = {
  PENDING: "Awaiting payment",
  CONFIRMED: "Order confirmed — being prepared",
  PROCESSING: "Being prepared",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export interface TrackingResult {
  orderId: string;
  status: string;
  courier?: string;
  awb?: string;
  etd?: string;
  currentLocation?: string;
  activities?: { date: string; activity: string; location: string }[];
}

export function toTrackingResult(res: any): TrackingResult {
  const tr = res?.tracking || {};
  return {
    orderId: res.orderNumber,
    status: tr.status || STATUS_LABEL[String(res.status || "").toUpperCase()] || res.status || "Processing",
    courier: res.courier || "",
    awb: res.awb || "",
    etd: tr.etd || "",
    currentLocation: tr.activities?.[0]?.location || "",
    activities: tr.activities || [],
  };
}

/** By the order number on the confirmation page and the email or phone used for the order. */
export async function trackOrder(orderNumber: string, contact: string): Promise<TrackingResult> {
  const res = await api(
    `/orders/track?order=${encodeURIComponent(orderNumber.trim())}&contact=${encodeURIComponent(contact.trim())}`,
    { timeoutMs: 45000 },
  );
  return toTrackingResult(res);
}

export function trackErrorMessage(e: any): string {
  return e?.status === 404
    ? "No order matches that order number and email/phone. The order number is on your confirmation page and in My Orders (e.g. NAK-48EBE070)."
    : e?.message || "Couldn't look up that order right now. Please try again.";
}

export interface ContactMessage { name: string; email: string; message: string }

/** Saved for the team to answer. (No backend route yet; RLS allows inserts.) */
export async function sendContactMessage(msg: ContactMessage): Promise<void> {
  const { error } = await supabase.from("contact_messages").insert([msg]);
  if (error) throw error;
}

/** The footer newsletter. We only keep the address for now. */
export async function subscribeToNewsletter(email: string): Promise<void> {
  await api("/subscribers", { method: "POST", body: JSON.stringify({ email: email.trim() }) });
}
