// Astrologer earnings rules: the 70% split, product commissions, the weekly
// payout cutoff and the dashboard view. Database behaviour (triggers, payouts)
// is in astrologerEarningsSql.test.js.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

// The module only needs a client object at load time; these tests don't query.
const file = path.join(__dirname, "../config/supabase.js");
require.cache[file] = { id: file, filename: file, loaded: true, exports: {} };
const {
  consultationEarningRow, matchCommissions, payoutCutoff, buildEarningsView,
} = require("../services/earnings");

const NOW = new Date("2026-12-17T12:00:00Z");
const daysAgo = (d) => new Date(NOW.getTime() - d * 86400000).toISOString();

test("a paid slot earns the astrologer 70% of what the customer paid", () => {
  const row = consultationEarningRow({
    id: "b1", astrologer_id: "A", amount: 100000, chat_session_id: "chat-1",
    slot_start: "2026-12-17T10:00:00Z", slot_end: "2026-12-17T10:30:00Z",
  }, "Asha");
  assert.equal(row.slot_booking_id, "b1");
  assert.equal(row.session_id, "chat-1");
  assert.equal(row.gross_amount, 1000);
  assert.equal(row.share_percent, 70);
  assert.equal(row.amount, 700);
  assert.equal(row.status, "Settled");
  assert.equal(row.session_type, "Slot Booking (30 min)");
  assert.equal(row.created_at, "2026-12-17T10:30:00Z");
});

test("odd amounts round to the paisa", () => {
  const row = consultationEarningRow({ id: "b", astrologer_id: "A", amount: 33333, slot_start: NOW, slot_end: NOW }, "x");
  assert.equal(row.gross_amount, 333.33);
  assert.equal(row.amount, 233.33);
});

const item = (id, productId, price, qty = 1) => ({ id, product_id: productId, price, qty, name: `P${productId}` });
const rec = (productId, astrologer, at, messageId = `m${productId}${astrologer}`) =>
  ({ product_id: productId, astrologer_id: astrologer, created_at: at, message_id: messageId });

test("10% commission on a recommended product bought within 7 days", () => {
  const rows = matchCommissions({
    orderId: "o1", buyerId: "U", now: NOW, subtotal: 150000, goods: 150000,
    items: [item(1, 7, 120000), item(2, 8, 30000)],
    recommendations: [rec(7, "A", daysAgo(2))],
  });
  assert.equal(rows.length, 1);
  assert.deepEqual(
    [rows[0].astrologer_id, rows[0].order_item_id, rows[0].base_amount, rows[0].amount, rows[0].status, rows[0].chat_message_id],
    ["A", 1, 1200, 120, "pending", "m7A"],
  );
});

test("the coupon is shared across items; shipping and COD fee are not in the base", () => {
  // ₹1,500 of goods with a ₹300 coupon: the customer paid 80% of each item.
  const rows = matchCommissions({
    orderId: "o", buyerId: "U", now: NOW, subtotal: 150000, goods: 120000,
    items: [item(1, 7, 60000, 2)],
    recommendations: [rec(7, "A", daysAgo(1))],
  });
  assert.equal(rows[0].base_amount, 960);
  assert.equal(rows[0].amount, 96);
});

test("the latest recommendation wins; old ones and self-purchases don't count", () => {
  const rows = matchCommissions({
    orderId: "o", buyerId: "U", now: NOW, subtotal: 100000, goods: 100000,
    items: [item(1, 7, 100000)],
    recommendations: [rec(7, "A", daysAgo(5)), rec(7, "B", daysAgo(1)), rec(7, "C", daysAgo(9))],
  });
  assert.equal(rows[0].astrologer_id, "B");

  assert.deepEqual(matchCommissions({
    orderId: "o", buyerId: "U", now: NOW, subtotal: 100000, goods: 100000,
    items: [item(1, 7, 100000)], recommendations: [rec(7, "A", daysAgo(8))],
  }), []);

  assert.deepEqual(matchCommissions({
    orderId: "o", buyerId: "A", now: NOW, subtotal: 100000, goods: 100000,
    items: [item(1, 7, 100000)], recommendations: [rec(7, "A", daysAgo(1))],
  }), []);
});

test("no commission on a free order", () => {
  assert.deepEqual(matchCommissions({
    orderId: "o", buyerId: "U", now: NOW, subtotal: 100000, goods: 0,
    items: [item(1, 7, 100000)], recommendations: [rec(7, "A", daysAgo(1))],
  }), []);
});

test("payouts cover everything before the latest Monday 00:00 IST", () => {
  // Thursday 17 Dec 2026, 17:30 IST → Monday 14 Dec 00:00 IST = Sunday 13 Dec 18:30 UTC.
  assert.equal(payoutCutoff(NOW).toISOString(), "2026-12-13T18:30:00.000Z");
  // Monday 01:00 IST → that same Monday.
  assert.equal(payoutCutoff(new Date("2026-12-20T19:30:00Z")).toISOString(), "2026-12-20T18:30:00.000Z");
  // Sunday 23:00 IST → the Monday before.
  assert.equal(payoutCutoff(new Date("2026-12-20T17:30:00Z")).toISOString(), "2026-12-13T18:30:00.000Z");
});

test("the dashboard list shows both kinds with statuses and totals", () => {
  const view = buildEarningsView(
    [
      { id: "t1", user_name: "Asha", gross_amount: 1000, share_percent: 70, amount: 700, status: "Settled", created_at: daysAgo(1) },
      { id: "t2", user_name: "Ravi", gross_amount: 500, share_percent: 70, amount: 350, status: "Paid", created_at: daysAgo(9) },
    ],
    [
      { id: "c1", product_name: "Rudraksha", base_amount: 1200, rate: 0.1, amount: 120, status: "pending", created_at: daysAgo(2) },
      { id: "c2", product_name: "Ring", base_amount: 500, rate: 0.1, amount: 50, status: "reversed", created_at: daysAgo(3) },
    ],
  );
  assert.deepEqual(view.items.map((i) => [i.id, i.kind, i.status]), [
    ["t1", "consultation", "payable"],
    ["c1", "product_commission", "waiting"],
    ["c2", "product_commission", "reversed"],
    ["t2", "consultation", "paid"],
  ]);
  assert.equal(view.items[1].title, "Product commission: Rudraksha");
  assert.equal(view.items[1].sharePercent, 10);
  assert.deepEqual(view.totals, { payable: 700, waiting: 120, paid: 350 });
});
