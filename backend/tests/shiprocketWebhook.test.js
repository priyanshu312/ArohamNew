// Shiprocket status webhook (routes/shiprocket.js): COD cash collection,
// restocking on cancel/return, and not walking orders backwards.
// Run: pnpm test   (node --test)
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { createFakeSupabase } = require("./helpers/fakeSupabase");

const fake = createFakeSupabase();
function stub(rel, exports) {
  const file = require.resolve(path.join(__dirname, "..", rel));
  require.cache[file] = { id: file, filename: file, loaded: true, exports };
}
stub("config/supabase", fake.client);

process.env.SHIPROCKET_WEBHOOK_TOKEN = "tok";
const router = require("../routes/shiprocket");
const layer = router.stack.find((l) => l.route && l.route.path === "/webhook" && l.route.methods.post);
const handler = layer.route.stack[layer.route.stack.length - 1].handle;

async function send(body, token = "tok") {
  const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  await handler({ body, headers: { "x-api-key": token } }, res);
  return res;
}

const ID = "11111111-2222-3333-4444-555555555555";
function seed({ cod, status = "SHIPPED", payStatus }) {
  fake.reset({
    orders: [{ id: ID, status, payment_method: cod ? "COD" : "ONLINE" }],
    payments: [{ order_id: ID, status: payStatus || (cod ? "COD_PENDING" : "SUCCESS") }],
    order_items: [{ order_id: ID, product_id: 7, qty: 2 }],
  });
}
const order = () => fake.state.db.orders[0];
const pay = () => fake.state.db.payments[0];

beforeEach(() => fake.reset({}));

test("rejects a request without the shared token", async () => {
  seed({ cod: true });
  const r = await send({ order_id: ID, current_status: "DELIVERED" }, "wrong");
  assert.equal(r.code, 401);
  assert.equal(order().status, "SHIPPED");
});

test("COD delivered: order DELIVERED and the cash marked collected", async () => {
  seed({ cod: true });
  const r = await send({ order_id: ID, current_status: "DELIVERED" });
  assert.equal(r.body.applied, true);
  assert.equal(order().status, "DELIVERED");
  assert.equal(pay().status, "COD_COLLECTED");
  assert.ok(pay().paid_at);
});

test("prepaid delivered: payment untouched", async () => {
  seed({ cod: false });
  await send({ order_id: ID, current_status: "DELIVERED" });
  assert.equal(order().status, "DELIVERED");
  assert.equal(pay().status, "SUCCESS");
});

test("COD parcel returned to us: cancelled, restocked with restock_sold, nothing to refund", async () => {
  seed({ cod: true });
  await send({ order_id: ID, current_status: "RTO DELIVERED" });
  assert.equal(order().status, "CANCELLED");
  assert.deepEqual(fake.state.rpcCalls, [{ name: "restock_sold", p_product_id: 7, p_qty: 2 }]);
  assert.equal(pay().status, "CANCELLED");
});

test("prepaid order cancelled at Shiprocket: restocked and flagged for a manual refund", async () => {
  seed({ cod: false, status: "CONFIRMED" });
  await send({ order_id: ID, current_status: "CANCELED" });
  assert.equal(order().status, "CANCELLED");
  assert.equal(fake.state.rpcCalls[0].name, "restock_sold");
  assert.equal(pay().status, "REFUND_PENDING");
});

test("RTO still in transit changes nothing", async () => {
  seed({ cod: true });
  const r = await send({ order_id: ID, current_status: "RTO INITIATED" });
  assert.equal(r.body.applied, false);
  assert.equal(order().status, "SHIPPED");
  assert.equal(fake.state.rpcCalls.length, 0);
});

test("an order the customer already cancelled is not restocked again", async () => {
  seed({ cod: true, status: "CANCELLED", payStatus: "CANCELLED" });
  const r = await send({ order_id: ID, current_status: "CANCELED" });
  assert.equal(r.body.applied, false);
  assert.equal(fake.state.rpcCalls.length, 0);
});

test("a late in-transit scan never undoes a delivery", async () => {
  seed({ cod: true, status: "DELIVERED", payStatus: "COD_COLLECTED" });
  await send({ order_id: ID, current_status: "IN TRANSIT" });
  assert.equal(order().status, "DELIVERED");
});
