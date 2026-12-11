// "My orders" ready to show: each order as a plain card model (what was
// bought, total, progress, what can be done with it) plus the cancel dialog.
import { useState } from "react";
import { orderNumber } from "@ishavya/shared-utils";
import { useProducts } from "@ishavya/shared-hooks/useProducts";
import { useMyOrders } from "./useMyOrders";
import { cancelErrorMessage, type Order } from "./api";

export const ORDER_STAGES = ["Ordered", "Processing", "Shipped", "Delivered"] as const;

/** Index into ORDER_STAGES, or -1 when cancelled. */
export function orderStage(status: string, awbCode?: string | null): number {
  const s = String(status || "").toUpperCase();
  if (s === "CANCELLED") return -1;
  if (s === "DELIVERED") return 3;
  if (awbCode || s === "SHIPPED") return 2;
  if (s === "CONFIRMED" || s === "PROCESSING") return 1;
  return 0;
}

// `amount` (paise) is what the backend computes; `total_amount` is a legacy
// column that used to default to 0, so never trust a zero from it.
const orderRupees = (o: Order) => Math.round(Number(o.amount) || Number(o.total_amount) || 0) / 100;
const itemsOf = (o: Order): any[] => o.order_items || o.items || [];
const itemName = (it: any) => it?.name || it?.product_name || "Item";
const itemQty = (it: any) => Number(it?.qty ?? it?.quantity ?? 1) || 1;
const itemPaise = (it: any) => Number(it?.price ?? it?.unit_price ?? 0) || 0;

export interface OrderCard {
  id: string;
  number: string;
  date: string;
  title: string;
  thumb: string | null;
  total: number;
  status: string;
  cancelled: boolean;
  /** Cash on delivery (nothing was paid, so nothing to refund). */
  cod: boolean;
  stage: number;
  canCancel: boolean;
  items: { key: string; name: string; qty: number; lineTotal: number; thumb: string | null; productHref: string | null; reviewHref: string | null }[];
}

export function useOrderList({ enabled = true }: { enabled?: boolean } = {}) {
  const { orders, isLoading, loadError, cancelOrder } = useMyOrders({ enabled });
  const { products } = useProducts();

  const productFor = (it: any) =>
    products.find(p => String(p.id) === String(it?.product_id ?? it?.id)) || null;

  const cards: OrderCard[] = orders.map(o => {
    const list = itemsOf(o);
    const stage = orderStage(o.status, o.awb_code);
    const cancelled = stage === -1;
    const reviewable = !cancelled && String(o.status || "").toUpperCase() !== "PENDING";
    const items = list.map((it, i) => {
      const p = productFor(it);
      return {
        key: `${it?.product_id ?? it?.id ?? "x"}-${i}`,
        name: itemName(it),
        qty: itemQty(it),
        lineTotal: (itemPaise(it) * itemQty(it)) / 100,
        thumb: p?.img || null,
        productHref: p?.slug ? `/shop/${p.slug}` : null,
        reviewHref: reviewable && p?.slug ? `/shop/${p.slug}?review=1` : null,
      };
    });
    return {
      id: String(o.id),
      number: orderNumber(o.id),
      date: o.created_at
        ? new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
        : "",
      title: !items.length ? "Order" : items.length > 1 ? `${items[0].name} +${items.length - 1} more` : items[0].name,
      thumb: items[0]?.thumb ?? null,
      total: orderRupees(o),
      status: cancelled ? "Cancelled" : ORDER_STAGES[stage],
      cancelled,
      cod: String(o.payment_method || "").toUpperCase() === "COD",
      stage,
      // Only before it ships; the backend checks again.
      canCancel: !cancelled && stage <= 1,
      items,
    };
  });

  // Cancel dialog: the order being cancelled, and how that is going.
  const [cancelling, setCancelling] = useState<OrderCard | null>(null);
  const [cancelState, setCancelState] = useState<"idle" | "working" | "done" | "error">("idle");
  const [cancelError, setCancelError] = useState("");

  const askCancel = (id: string) => {
    setCancelling(cards.find(c => c.id === id) || null);
    setCancelState("idle");
    setCancelError("");
  };
  // Never close mid-request: the customer wouldn't know if it went through.
  const closeCancel = () => { if (cancelState !== "working") setCancelling(null); };
  const confirmCancel = async () => {
    if (!cancelling) return;
    setCancelState("working");
    setCancelError("");
    try {
      await cancelOrder(cancelling.id);
      setCancelState("done");
    } catch (e) {
      setCancelError(cancelErrorMessage(e));
      setCancelState("error");
    }
  };

  return { cards, isLoading, loadError, cancelling, cancelState, cancelError, askCancel, closeCancel, confirmCancel };
}

export type OrderList = ReturnType<typeof useOrderList>;
