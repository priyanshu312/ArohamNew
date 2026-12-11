// Cash on delivery, customer cancellation and automatic refunds.
// Run: pnpm test   (node --test)
//
// Supabase, Razorpay, Shiprocket and email are faked. The database is a small
// in-memory store, so conditional updates ("claim this row only if it is still
// X") behave like the real thing.
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const { createFakeSupabase } = require("./helpers/fakeSupabase");
const fake = createFakeSupabase();
let db, rpcCalls, refundCalls, refundFails, srCancelCalls, srCancelFails, emails;

function reset() {
  fake.reset({ orders: [], payments: [], order_items: [], coupons: [], cart_items: [] });
  db = fake.state.db; rpcCalls = fake.state.rpcCalls;
  refundCalls = []; refundFails = false; srCancelCalls = []; srCancelFails = false; emails = [];
}

const fakeSupabase = fake.client;

function stub(rel, exports) {
  const file = require.resolve(path.join(__dirname, "..", rel));
  require.cache[file] = { id: file, filename: file, loaded: true, exports };
}
stub("config/supabase", fakeSupabase);
stub("config/razorpay", {
  payments: {
    refund: async (paymentId, opts) => {
      refundCalls.push({ paymentId, ...opts });
      if (refundFails) throw { error: { description: "Refund failed at gateway" } };
      return { id: "rfnd_1" };
    },
  },
});
stub("services/gorseFeedback", { sendFeedback: () => {} });
stub("services/notify", { sendOrderConfirmation: async (o) => { emails.push(o.id); } });
stub("services/shiprocket/cancel", {
  cancelShiprocketOrder: async (id) => {
    srCancelCalls.push(id);
    if (srCancelFails) throw new Error("Order already picked up");
    return { cancelled: true };
  },
});

delete process.env.SHIPROCKET_ENABLED; // fulfilment then only commits stock and emails
delete process.env.COD_FEE_PAISE;
delete process.env.COD_MAX_PAISE;

const { createPendingOrder, cancelOrder } = require("../services/orderService");
const { confirmCodOrder, refundOrder } = require("../services/paymentService");

const line = (rupees, qty = 1) => [{ id: 7, name: "Shree Yantra", price: rupees * 100, qty, subtotal: rupees * 100 * qty, emoji: "" }];
const tick = () => new Promise((r) => setImmediate(r));

beforeEach(reset);

// ---- COD order creation ---------------------------------------------------

test("COD adds the ₹29 fee and marks the order COD", async () => {
  const r = await createPendingOrder("u1", line(999), {}, null, { cod: true });
  assert.equal(r.amount, 99900 + 2900);
  assert.equal(r.codFee, 2900);
  assert.equal(db.orders[0].payment_method, "COD");
  assert.equal(db.orders[0].amount, 102800);
  assert.equal(db.payments[0].metadata.cod_fee, 2900);
});

test("online orders have no fee and are marked ONLINE", async () => {
  const r = await createPendingOrder("u1", line(999), {}, null);
  assert.equal(r.amount, 99900);
  assert.equal(r.codFee, 0);
  assert.equal(db.orders[0].payment_method, "ONLINE");
  assert.equal(db.payments[0].metadata.cod_fee, undefined);
});

test("COD is allowed at exactly ₹5,000", async () => {
  const r = await createPendingOrder("u1", line(5000), {}, null, { cod: true });
  assert.equal(r.amount, 500000 + 2900);
});

test("COD over ₹5,000 is refused before anything is written", async () => {
  await assert.rejects(
    createPendingOrder("u1", line(5001), {}, null, { cod: true }),
    (e) => e.status === 400 && e.code === "COD_LIMIT" && /5,000/.test(e.message)
  );
  assert.equal(db.orders.length, 0);
  assert.equal(rpcCalls.length, 0);
});

test("the COD limit is checked after the coupon, and the fee is never discounted", async () => {
  db.coupons.push({ code: "ISHAVYA10", type: "percent", value: 10, minimum_order: null, expiry_date: null, is_active: true });
  // ₹5,500 − 10% = ₹4,950: under the limit once discounted.
  const r = await createPendingOrder("u1", line(5500), {}, "ISHAVYA10", { cod: true });
  assert.equal(r.promoApplied, true);
  assert.equal(r.discount, 55000);
  assert.equal(r.amount, 495000 + 2900);
});

test("COD fee and limit can be changed by environment", async () => {
  process.env.COD_FEE_PAISE = "4900";
  process.env.COD_MAX_PAISE = "100000";
  try {
    const r = await createPendingOrder("u1", line(500), {}, null, { cod: true });
    assert.equal(r.amount, 50000 + 4900);
    await assert.rejects(createPendingOrder("u1", line(1001), {}, null, { cod: true }), (e) => e.code === "COD_LIMIT");
  } finally {
    delete process.env.COD_FEE_PAISE;
    delete process.env.COD_MAX_PAISE;
  }
});

// ---- COD confirmation -------------------------------------------------------

async function placedCod(rupees = 999) {
  const r = await createPendingOrder("u1", line(rupees), {}, null, { cod: true });
  return r.order.id;
}

test("confirmCodOrder confirms once, commits stock and emails", async () => {
  const id = await placedCod();
  assert.equal(await confirmCodOrder(id), true);
  await tick();
  assert.equal(db.orders[0].status, "CONFIRMED");
  assert.equal(db.payments[0].status, "COD_PENDING");
  assert.ok(rpcCalls.some((c) => c.name === "commit_stock"));
  assert.deepEqual(emails, [id]);

  // A retried request must not fulfil it again.
  assert.equal(await confirmCodOrder(id), false);
  await tick();
  assert.equal(rpcCalls.filter((c) => c.name === "commit_stock").length, 1);
  assert.equal(emails.length, 1);
});

test("confirmCodOrder never confirms an online order", async () => {
  const r = await createPendingOrder("u1", line(999), {}, null);
  assert.equal(await confirmCodOrder(r.order.id), false);
  assert.equal(db.orders[0].status, "PENDING");
});

// ---- Cancellation -------------------------------------------------------------

function seedConfirmed({ cod, paid = !cod, srOrderId = "SR-1", status = "CONFIRMED" }) {
  db.orders.push({ id: "o1", user_id: "u1", status, payment_method: cod ? "COD" : "ONLINE", shiprocket_order_id: srOrderId, shipment_id: srOrderId ? 555 : null });
  db.payments.push({ order_id: "o1", status: cod ? "COD_PENDING" : paid ? "SUCCESS" : "INITIATED", amount: 99900, razorpay_payment_id: paid ? "pay_1" : null, metadata: {} });
  db.order_items.push({ order_id: "o1", product_id: 7, qty: 2 });
}

test("cancelling a COD order: Shiprocket cancelled, stock restocked, no refund", async () => {
  seedConfirmed({ cod: true });
  const r = await cancelOrder("o1", "u1");
  assert.equal(r.alreadyCancelled, false);
  assert.equal(r.refund, null);
  assert.deepEqual(srCancelCalls, ["SR-1"]);
  assert.equal(db.orders[0].status, "CANCELLED");
  assert.equal(db.payments[0].status, "CANCELLED");
  assert.deepEqual(rpcCalls.map((c) => c.name), ["restock_sold"]);
  assert.equal(refundCalls.length, 0);
});

test("cancelling a prepaid order refunds the full amount once", async () => {
  seedConfirmed({ cod: false });
  const r = await cancelOrder("o1", "u1");
  assert.equal(r.refund, "STARTED");
  assert.deepEqual(refundCalls, [{ paymentId: "pay_1", amount: 99900, speed: "normal", notes: { order_id: "o1", reason: "Cancelled by customer before shipping" } }]);
  assert.equal(db.payments[0].status, "REFUND_INITIATED");
  assert.equal(db.payments[0].metadata.refund_id, "rfnd_1");

  // A second tap does nothing more.
  const again = await cancelOrder("o1", "u1");
  assert.equal(again.alreadyCancelled, true);
  assert.equal(refundCalls.length, 1);
  assert.equal(rpcCalls.length, 1);
});

test("if Razorpay refuses the refund, the order is still cancelled and left for a manual refund", async () => {
  seedConfirmed({ cod: false });
  refundFails = true;
  const r = await cancelOrder("o1", "u1");
  assert.equal(r.refund, "PENDING");
  assert.equal(db.orders[0].status, "CANCELLED");
  assert.equal(db.payments[0].status, "REFUND_PENDING");
});

test("if Shiprocket says it's already picked up, nothing changes", async () => {
  seedConfirmed({ cod: false });
  srCancelFails = true;
  await assert.rejects(cancelOrder("o1", "u1"), (e) => e.status === 409 && e.code === "ALREADY_SHIPPED");
  assert.equal(db.orders[0].status, "CONFIRMED");
  assert.equal(db.payments[0].status, "SUCCESS");
  assert.equal(rpcCalls.length, 0);
  assert.equal(refundCalls.length, 0);
});

test("shipped orders can't be cancelled at all", async () => {
  seedConfirmed({ cod: true, status: "SHIPPED" });
  await assert.rejects(cancelOrder("o1", "u1"), (e) => e.status === 409);
  assert.equal(srCancelCalls.length, 0);
});

test("an order never sent to Shiprocket is cancelled without calling it", async () => {
  seedConfirmed({ cod: false, srOrderId: null });
  const r = await cancelOrder("o1", "u1");
  assert.equal(srCancelCalls.length, 0);
  assert.equal(r.refund, "STARTED");
});

test("an unpaid online order is released, not refunded", async () => {
  seedConfirmed({ cod: false, paid: false, status: "PENDING", srOrderId: null });
  await cancelOrder("o1", "u1");
  assert.deepEqual(rpcCalls.map((c) => c.name), ["release_stock"]);
  assert.equal(db.payments[0].status, "CANCELLED");
  assert.equal(refundCalls.length, 0);
});

test("someone else's order can't be cancelled", async () => {
  seedConfirmed({ cod: true });
  await assert.rejects(cancelOrder("o1", "u2"), (e) => e.status === 403);
  assert.equal(db.orders[0].status, "CONFIRMED");
});

test("refundOrder claims the payment, so a second concurrent call sends nothing", async () => {
  seedConfirmed({ cod: false });
  db.payments[0].status = "REFUND_PENDING";
  const [a, b] = await Promise.all([refundOrder("o1"), refundOrder("o1")]);
  assert.equal([a, b].filter((x) => x.refunded).length, 1);
  assert.equal(refundCalls.length, 1);
});
