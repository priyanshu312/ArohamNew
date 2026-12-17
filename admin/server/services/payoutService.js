// Weekly astrologer payouts, paid by hand. The admin sees what each
// astrologer is owed up to Monday 00:00 IST, sends the bank transfer, then
// records it with the bank reference (UTR). record_astrologer_payout (in
// infra/db/2026-12-17_astrologer_earnings.sql) marks the items paid in one
// step and refuses anything already paid, so nothing is ever paid twice.
import { supabase } from "../config/supabase.js";
import earnings from "../../../backend/services/earnings.js";
import { groupPayable } from "./payoutSummary.js";

const { ensureConsultationEarnings, payoutCutoff } = earnings;

export async function listPayouts() {
  await ensureConsultationEarnings();
  const cutoff = payoutCutoff();

  const [{ data: txns, error: tErr }, { data: comms, error: cErr }] = await Promise.all([
    supabase.from("astrologer_transactions")
      .select("id, astrologer_id, user_name, amount, status, payout_id, created_at")
      .eq("status", "Settled").is("payout_id", null).limit(5000),
    supabase.from("astrologer_commissions")
      .select("id, astrologer_id, product_name, amount, status, payout_id, payable_at")
      .eq("status", "payable").is("payout_id", null).limit(5000),
  ]);
  if (tErr) throw new Error("Could not load consultation earnings: " + tErr.message);
  if (cErr) throw new Error("Could not load commissions: " + cErr.message);

  const due = groupPayable(txns, comms, cutoff);
  const ids = due.map((r) => r.astrologer_id);
  const [profiles, banks] = await Promise.all([astrologerProfiles(ids), bankDetails(ids)]);

  const { data: history } = await supabase.from("astrologer_payouts")
    .select("id, astrologer_id, amount, utr, period_end, paid_by, created_at")
    .order("created_at", { ascending: false }).limit(50);
  const historyNames = await astrologerProfiles([...new Set((history || []).map((h) => h.astrologer_id))]);

  return {
    cutoff: cutoff.toISOString(),
    due: due.map((r) => ({ ...r, astrologer: profiles.get(r.astrologer_id) || null, bank: banks.get(r.astrologer_id) || null })),
    history: (history || []).map((h) => ({ ...h, astrologer: historyNames.get(h.astrologer_id) || null })),
  };
}

export async function recordPayout({ astrologerId, utr, transactionIds, commissionIds }, admin) {
  const { data, error } = await supabase.rpc("record_astrologer_payout", {
    p_astrologer: astrologerId,
    p_utr: String(utr || ""),
    p_period_end: payoutCutoff().toISOString(),
    p_transaction_ids: Array.isArray(transactionIds) ? transactionIds : [],
    p_commission_ids: Array.isArray(commissionIds) ? commissionIds : [],
    p_paid_by: String(admin?.name || admin?.fullName || admin?.mobile || "admin").slice(0, 100),
  });
  if (error) throw new Error(error.message);
  return data;
}

async function astrologerProfiles(ids) {
  const map = new Map();
  if (!ids.length) return map;
  const { data } = await supabase.from("astrologers").select("id, full_name, email, phone, status").in("id", ids);
  for (const a of data || []) map.set(a.id, a);
  return map;
}

// Latest application's bank details. Only admins reach this (requireAdminAuth).
async function bankDetails(ids) {
  const map = new Map();
  if (!ids.length) return map;
  const { data } = await supabase.from("astrologer_applications")
    .select("astrologer_id, bank_account_holder_name, bank_account_number, bank_ifsc, pan_number, created_at")
    .in("astrologer_id", ids)
    .order("created_at", { ascending: false });
  for (const a of data || []) {
    if (map.has(a.astrologer_id)) continue;
    map.set(a.astrologer_id, {
      holder: a.bank_account_holder_name || null,
      account: a.bank_account_number || null,
      ifsc: a.bank_ifsc || null,
      pan: a.pan_number || null,
    });
  }
  return map;
}
