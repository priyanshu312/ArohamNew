// Groups what each astrologer is owed for the weekly payout. Pure, so it is
// tested without a database (backend/tests/payoutSummary.test.js).

const round2 = (n) => Math.round(Number(n || 0) * 100) / 100;

/**
 * `transactions`: finished consultations (status Settled, unpaid).
 * `commissions`: delivered-product commissions (status payable, unpaid).
 * Only items before `cutoff` are included; later ones wait for next week.
 */
export function groupPayable(transactions, commissions, cutoff) {
  const limit = new Date(cutoff).getTime();
  const rows = new Map();
  const rowFor = (id) => {
    if (!rows.has(id)) rows.set(id, { astrologer_id: id, total: 0, consultations: [], commissions: [] });
    return rows.get(id);
  };

  for (const t of transactions || []) {
    if (t.payout_id || t.status !== "Settled" || new Date(t.created_at).getTime() >= limit) continue;
    const row = rowFor(t.astrologer_id);
    row.consultations.push({ id: t.id, title: `Consultation with ${t.user_name || "a customer"}`, amount: Number(t.amount) || 0, date: t.created_at });
    row.total += Number(t.amount) || 0;
  }
  for (const c of commissions || []) {
    if (c.payout_id || c.status !== "payable" || !c.payable_at || new Date(c.payable_at).getTime() >= limit) continue;
    const row = rowFor(c.astrologer_id);
    row.commissions.push({ id: c.id, title: `Commission: ${c.product_name || "product"}`, amount: Number(c.amount) || 0, date: c.payable_at });
    row.total += Number(c.amount) || 0;
  }

  return [...rows.values()]
    .map((r) => ({ ...r, total: round2(r.total) }))
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);
}
