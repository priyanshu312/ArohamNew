// The only module that talks to the backend about a customer's orders.
import { api } from "@ishavya/shared-api";

export type Order = Record<string, any> & { id: string; status: string; created_at?: string };

export async function listMyOrders(): Promise<Order[]> {
  const res = await api("/orders");
  const rows: Order[] = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
  return rows.slice().sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
}

/** The backend checks ownership and status, and releases the stock. */
export function cancelMyOrder(orderId: string) {
  return api(`/orders/${encodeURIComponent(orderId)}/cancel`, { method: "POST" });
}

/**
 * What to tell the customer when a cancel fails. The server's own messages
 * ("Order can't be cancelled once it is SHIPPED.") are worth showing; a dropped
 * connection ("Failed to fetch") is not.
 */
export function cancelErrorMessage(err: unknown): string {
  const raw = String((err as any)?.message || "");
  const isNetwork = /failed to fetch|networkerror|load failed|network request failed/i.test(raw);
  return !raw || isNetwork
    ? "We couldn't reach our server, so nothing has changed. Check your connection and try again."
    : raw;
}
