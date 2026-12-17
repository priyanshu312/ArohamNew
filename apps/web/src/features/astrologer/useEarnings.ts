// The astrologer's earnings: consultations (70% of each paid slot) and
// product commissions (10%), from GET /api/consult/earnings/mine.
import { useCallback, useEffect, useState } from "react";
import { api } from "@ishavya/shared-api";

export type EarningStatus = "waiting" | "payable" | "paid" | "reversed";

export interface EarningItem {
  id: string;
  kind: "consultation" | "product_commission";
  title: string;
  gross: number | null;
  sharePercent: number | null;
  amount: number;
  status: EarningStatus;
  date: string;
}

export interface EarningTotals { payable: number; waiting: number; paid: number }

export function useEarnings() {
  const [items, setItems] = useState<EarningItem[]>([]);
  const [totals, setTotals] = useState<EarningTotals>({ payable: 0, waiting: 0, paid: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res: any = await api("/consult/earnings/mine");
      setItems(Array.isArray(res?.items) ? res.items : []);
      setTotals(res?.totals || { payable: 0, waiting: 0, paid: 0 });
    } catch {
      setError("Couldn't load your earnings. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return { items, totals, loading, error, reload: load };
}

const inr = (n: number) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

/** "₹700 (70% of ₹1,000)" */
export function describeAmount(item: EarningItem): string {
  if (item.gross == null || item.sharePercent == null) return inr(item.amount);
  return `${inr(item.amount)} (${item.sharePercent}% of ${inr(item.gross)})`;
}

export const STATUS_LABELS: Record<EarningStatus, string> = {
  waiting: "Waiting for delivery",
  payable: "Payable",
  paid: "Paid",
  reversed: "Reversed",
};

export { inr as formatInr };
