// Astrologer earnings.
//
// Consultations: each paid slot booking earns the astrologer 70% of what the
// customer paid, once the slot has ended. A row in astrologer_transactions
// (slot_booking_id) records it; the unique index on slot_booking_id means a
// booking can never be earned twice.
//
// Products: when a customer buys a product an astrologer recommended to them
// in chat within the last 7 days, the astrologer earns 10% of what the
// customer paid for it (after the coupon, before shipping and the COD fee).
// It becomes payable when the order is delivered and is reversed if the order
// is cancelled, fails or is refunded (database triggers in
// infra/db/2026-12-17_astrologer_earnings.sql).
//
// Payouts are weekly, by hand: everything payable before Monday 00:00 IST.
const supabase = require("../config/supabase");
const { ASTROLOGER_SHARE, PRODUCT_COMMISSION_RATE, COMMISSION_WINDOW_DAYS } = require("../config/earnings");

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

const toRupees = (paise) => Math.round(Number(paise || 0)) / 100;
const round2 = (n) => Math.round(Number(n || 0) * 100) / 100;

// ---------- Pure helpers (tested in tests/earnings.test.js) ----------

/** The astrologer_transactions row for a finished, paid slot booking. */
function consultationEarningRow(booking, userName, share = ASTROLOGER_SHARE) {
  const gross = toRupees(booking.amount);
  const minutes = Math.max(1, Math.round((new Date(booking.slot_end) - new Date(booking.slot_start)) / 60000));
  return {
    astrologer_id: booking.astrologer_id,
    slot_booking_id: booking.id,
    session_id: booking.chat_session_id || null,
    user_name: userName || "Devotee",
    session_type: `Slot Booking (${minutes} min)`,
    duration_mins: minutes,
    rate_per_min: round2(gross / minutes),
    gross_amount: gross,
    share_percent: round2(share * 100),
    amount: round2(gross * share),
    status: "Settled",
    created_at: booking.slot_end,
  };
}

/**
 * Commission rows for an order. For each item, the latest recommendation of
 * that product to this buyer within the window wins. The base is what the
 * customer paid for the item: price × qty, less its share of the coupon.
 */
function matchCommissions({
  orderId, buyerId, items, recommendations, subtotal, goods,
  now = new Date(), rate = PRODUCT_COMMISSION_RATE, windowDays = COMMISSION_WINDOW_DAYS,
}) {
  const since = now.getTime() - windowDays * DAY_MS;
  const paidShare = subtotal > 0 ? Math.min(1, Math.max(0, goods / subtotal)) : 0;
  const latest = new Map();
  for (const r of recommendations || []) {
    const at = new Date(r.created_at).getTime();
    if (!(at >= since && at <= now.getTime())) continue;
    if (String(r.astrologer_id) === String(buyerId)) continue;
    const prev = latest.get(String(r.product_id));
    if (!prev || at > new Date(prev.created_at).getTime()) latest.set(String(r.product_id), r);
  }

  const rows = [];
  for (const item of items || []) {
    const rec = latest.get(String(item.product_id));
    if (!rec) continue;
    const basePaise = Math.round(Number(item.price) * Number(item.qty) * paidShare);
    const amountPaise = Math.round(basePaise * rate);
    if (amountPaise <= 0) continue;
    rows.push({
      astrologer_id: rec.astrologer_id,
      order_id: orderId,
      order_item_id: item.id,
      product_id: item.product_id,
      product_name: item.name || null,
      chat_message_id: rec.message_id || null,
      buyer_id: String(buyerId),
      base_amount: toRupees(basePaise),
      rate,
      amount: toRupees(amountPaise),
      status: "pending",
    });
  }
  return rows;
}

/** Payouts cover everything payable before the latest Monday 00:00 IST. */
function payoutCutoff(now = new Date()) {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const daysSinceMonday = (ist.getUTCDay() + 6) % 7;
  const mondayIst = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - daysSinceMonday);
  return new Date(mondayIst - IST_OFFSET_MS);
}

const CONSULTATION_STATUS = { Settled: "payable", Paid: "paid" };
const COMMISSION_STATUS = { pending: "waiting", payable: "payable", paid: "paid", reversed: "reversed" };

/** One list for the astrologer's dashboard, newest first, with totals. */
function buildEarningsView(transactions, commissions) {
  const items = [
    ...(transactions || []).map((t) => ({
      id: t.id,
      kind: "consultation",
      title: `Consultation with ${t.user_name || "a customer"}`,
      gross: t.gross_amount != null ? Number(t.gross_amount) : null,
      sharePercent: t.share_percent != null ? Number(t.share_percent) : null,
      amount: Number(t.amount) || 0,
      status: CONSULTATION_STATUS[t.status] || "payable",
      date: t.created_at,
    })),
    ...(commissions || []).map((c) => ({
      id: c.id,
      kind: "product_commission",
      title: `Product commission: ${c.product_name || "product"}`,
      gross: Number(c.base_amount) || 0,
      sharePercent: round2(Number(c.rate) * 100),
      amount: Number(c.amount) || 0,
      status: COMMISSION_STATUS[c.status] || "waiting",
      date: c.created_at,
    })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const sum = (status) => round2(items.filter((i) => i.status === status).reduce((s, i) => s + i.amount, 0));
  return { items, totals: { payable: sum("payable"), waiting: sum("waiting"), paid: sum("paid") } };
}

// ---------- Database ----------

/**
 * Records the earning for every paid slot booking that has ended and has no
 * earning yet. Safe to run any number of times. `astrologerId` limits it to
 * one astrologer; leave it out to cover everyone (the payouts page).
 */
async function ensureConsultationEarnings(astrologerId) {
  let q = supabase.from("slot_bookings")
    .select("id, astrologer_id, user_id, amount, slot_start, slot_end, chat_session_id")
    .eq("status", "CONFIRMED")
    .lte("slot_end", new Date().toISOString())
    .limit(1000);
  if (astrologerId) q = q.eq("astrologer_id", String(astrologerId));
  const { data: bookings, error } = await q;
  if (error) throw new Error("Could not load slot bookings: " + error.message);
  if (!bookings || !bookings.length) return 0;

  const { data: existing, error: exErr } = await supabase.from("astrologer_transactions")
    .select("slot_booking_id").in("slot_booking_id", bookings.map((b) => b.id));
  if (exErr) throw new Error("Could not load earnings: " + exErr.message);
  const done = new Set((existing || []).map((e) => String(e.slot_booking_id)));
  const missing = bookings.filter((b) => !done.has(String(b.id)) && Number(b.amount) > 0);
  if (!missing.length) return 0;

  const userIds = [...new Set(missing.map((b) => b.user_id).filter(Boolean))];
  const names = new Map();
  if (userIds.length) {
    const { data: users } = await supabase.from("users").select("id, full_name, email").in("id", userIds);
    for (const u of users || []) names.set(String(u.id), u.full_name || u.email?.split("@")[0] || "Devotee");
  }
  const rows = missing.map((b) => consultationEarningRow(b, names.get(String(b.user_id))));
  // The unique index on slot_booking_id makes a concurrent run harmless.
  const { error: insErr } = await supabase.from("astrologer_transactions")
    .upsert(rows, { onConflict: "slot_booking_id", ignoreDuplicates: true });
  if (insErr) throw new Error("Could not record consultation earnings: " + insErr.message);
  return rows.length;
}

/**
 * Records product commissions for a new order. Best effort: the caller logs a
 * failure and checkout carries on.
 */
async function recordProductCommissions({ orderId, buyerId, items, subtotal, goods }) {
  const since = new Date(Date.now() - COMMISSION_WINDOW_DAYS * DAY_MS).toISOString();
  const { data: sessions, error: sErr } = await supabase.from("chat_sessions")
    .select("id, astrologer_id").eq("user_id", String(buyerId));
  if (sErr) throw new Error(sErr.message);
  if (!sessions || !sessions.length) return [];
  const astrologerBySession = new Map(sessions.map((s) => [String(s.id), s.astrologer_id]));

  const { data: messages, error: mErr } = await supabase.from("chat_messages")
    .select("id, session_id, recommended_product_slug, created_at")
    .in("session_id", sessions.map((s) => s.id))
    .eq("sender_type", "astrologer")
    .not("recommended_product_slug", "is", null)
    .gte("created_at", since);
  if (mErr) throw new Error(mErr.message);
  if (!messages || !messages.length) return [];

  const slugs = [...new Set(messages.map((m) => m.recommended_product_slug))];
  const { data: products, error: pErr } = await supabase.from("products").select("id, slug").in("slug", slugs);
  if (pErr) throw new Error(pErr.message);
  const productBySlug = new Map((products || []).map((p) => [p.slug, p.id]));

  const recommendations = messages
    .filter((m) => productBySlug.has(m.recommended_product_slug))
    .map((m) => ({
      message_id: m.id,
      astrologer_id: astrologerBySession.get(String(m.session_id)),
      product_id: productBySlug.get(m.recommended_product_slug),
      created_at: m.created_at,
    }))
    .filter((r) => r.astrologer_id);

  const rows = matchCommissions({ orderId, buyerId, items, recommendations, subtotal, goods });
  if (!rows.length) return [];
  const { error } = await supabase.from("astrologer_commissions").insert(rows);
  if (error) throw new Error("Could not record product commissions: " + error.message);
  return rows;
}

/** The astrologer's own earnings, for their dashboard. */
async function listAstrologerEarnings(astrologerId) {
  await ensureConsultationEarnings(astrologerId);
  const [{ data: txns, error: tErr }, { data: comms, error: cErr }] = await Promise.all([
    supabase.from("astrologer_transactions").select("*").eq("astrologer_id", String(astrologerId))
      .order("created_at", { ascending: false }).limit(500),
    supabase.from("astrologer_commissions")
      .select("id, product_name, base_amount, rate, amount, status, created_at")
      .eq("astrologer_id", String(astrologerId))
      .order("created_at", { ascending: false }).limit(500),
  ]);
  if (tErr) throw new Error(tErr.message);
  if (cErr) throw new Error(cErr.message);
  return { transactions: txns || [], ...buildEarningsView(txns, comms) };
}

module.exports = {
  consultationEarningRow,
  matchCommissions,
  payoutCutoff,
  buildEarningsView,
  ensureConsultationEarnings,
  recordProductCommissions,
  listAstrologerEarnings,
};
