// Astrologer earnings, database side: runs the real migration
// (infra/db/2026-12-17_astrologer_earnings.sql) in an in-memory Postgres.
// Commissions must follow the order, and a payout must never pay anything twice.
const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { PGlite } = require("@electric-sql/pglite");

const MIGRATION = path.join(__dirname, "../../infra/db/2026-12-17_astrologer_earnings.sql");
const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const ORDER = "33333333-3333-4333-8333-333333333333";

let db;

const STUB_SCHEMA = `
  create role anon; create role authenticated; create role service_role;
  create table public.astrologers (id uuid primary key);
  create table public.orders (id uuid primary key, user_id text, status text);
  create table public.order_items (id bigserial primary key, order_id uuid, product_id bigint, name text, price bigint, qty int);
  create table public.slot_bookings (id uuid primary key);
  create table public.payments (id uuid primary key default gen_random_uuid(), order_id uuid, status text);
  create table public.astrologer_transactions (
    id uuid primary key default gen_random_uuid(), astrologer_id uuid, session_id uuid, user_name text,
    session_type text, duration_mins int, rate_per_min numeric, amount numeric, status text,
    created_at timestamptz default now()
  );
  insert into public.astrologers values ('${A}'), ('${B}');
`;

before(async () => {
  db = new PGlite();
  await db.exec(STUB_SCHEMA);
  await db.exec(fs.readFileSync(MIGRATION, "utf8"));
});
after(async () => { await db?.close(); });

beforeEach(async () => {
  await db.exec(`
    update public.astrologer_transactions set payout_id = null;
    update public.astrologer_commissions set payout_id = null;
    delete from public.astrologer_payouts;
    delete from public.astrologer_commissions; delete from public.astrologer_transactions;
    delete from public.payments; delete from public.order_items; delete from public.orders;
    insert into public.orders values ('${ORDER}', 'buyer-1', 'CONFIRMED');
    insert into public.payments (order_id, status) values ('${ORDER}', 'SUCCESS');
    insert into public.order_items (id, order_id, product_id, name, price, qty) values (1, '${ORDER}', 7, 'Rudraksha', 120000, 1);
  `);
});

async function addCommission(astrologer = A, status = "pending", itemId = 1, amount = 120) {
  if (itemId !== 1) {
    await db.query("insert into public.order_items (id, order_id, product_id, name, price, qty) values ($1, $2, 8, 'Ring', 50000, 1)", [itemId, ORDER]);
  }
  const { rows } = await db.query(
    `insert into public.astrologer_commissions (astrologer_id, order_id, order_item_id, product_id, buyer_id, base_amount, rate, amount, status)
     values ($1, $2, $3, 7, 'buyer-1', 1200, 0.1, $4, $5) returning id`,
    [astrologer, ORDER, itemId, amount, status],
  );
  return rows[0].id;
}

async function addConsultation(astrologer = A, status = "Settled", amount = 700) {
  const { rows } = await db.query(
    `insert into public.astrologer_transactions (astrologer_id, amount, gross_amount, share_percent, status)
     values ($1, $2, $3, 70, $4) returning id`,
    [astrologer, amount, amount / 0.7, status],
  );
  return rows[0].id;
}

const statusOf = async (id) => (await db.query("select status, payable_at from public.astrologer_commissions where id = $1", [id])).rows[0];
const setOrder = (status) => db.query("update public.orders set status = $1 where id = $2", [status, ORDER]);
const pay = (astrologer, txIds, cmIds, utr = "UTR123") =>
  db.query("select * from public.record_astrologer_payout($1, $2, now(), $3, $4, 'admin')", [astrologer, utr, txIds, cmIds]);

test("delivered makes a commission payable", async () => {
  const id = await addCommission();
  await setOrder("SHIPPED");
  assert.equal((await statusOf(id)).status, "pending");
  await setOrder("DELIVERED");
  const s = await statusOf(id);
  assert.equal(s.status, "payable");
  assert.ok(s.payable_at);
});

test("cancelled or failed payment reverses a commission", async () => {
  const id = await addCommission();
  await setOrder("CANCELLED");
  assert.equal((await statusOf(id)).status, "reversed");

  await db.query("update public.orders set status = 'PENDING' where id = $1", [ORDER]);
  const id2 = await addCommission(A, "pending", 2);
  await setOrder("PAYMENT_FAILED");
  assert.equal((await statusOf(id2)).status, "reversed");
});

test("a refund reverses a commission, even after delivery", async () => {
  const id = await addCommission();
  await setOrder("DELIVERED");
  await db.query("update public.payments set status = 'REFUND_PENDING' where order_id = $1", [ORDER]);
  assert.equal((await statusOf(id)).status, "reversed");
});

test("a paid commission never changes", async () => {
  const id = await addCommission(A, "payable");
  await pay(A, [], [id]);
  await setOrder("CANCELLED");
  await db.query("update public.payments set status = 'REFUNDED' where order_id = $1", [ORDER]);
  assert.equal((await statusOf(id)).status, "paid");
});

test("a payout pays consultations and commissions together and marks them paid", async () => {
  const tx = await addConsultation(A, "Settled", 700);
  const cm = await addCommission(A, "payable", 1, 120);
  const { rows } = await pay(A, [tx], [cm]);
  assert.equal(Number(rows[0].amount), 820);
  assert.equal(rows[0].utr, "UTR123");
  const t = (await db.query("select status, payout_id from public.astrologer_transactions where id = $1", [tx])).rows[0];
  assert.deepEqual([t.status, t.payout_id], ["Paid", rows[0].id]);
  assert.equal((await statusOf(cm)).status, "paid");
});

test("the same earning can't be paid twice", async () => {
  const tx = await addConsultation();
  await pay(A, [tx], []);
  await assert.rejects(pay(A, [tx], [], "UTR999"), /already paid/);
  const { rows } = await db.query("select count(*)::int n from public.astrologer_payouts");
  assert.equal(rows[0].n, 1);
});

test("a payout refuses anything not payable or not the astrologer's, and records nothing", async () => {
  const waiting = await addCommission(A, "pending");
  await assert.rejects(pay(A, [], [waiting]), /no longer payable/);
  const others = await addConsultation(B);
  await assert.rejects(pay(A, [others], []), /no longer payable/);
  const { rows } = await db.query("select count(*)::int n from public.astrologer_payouts");
  assert.equal(rows[0].n, 0);
});

test("a payout needs a bank reference and something to pay", async () => {
  const tx = await addConsultation();
  await assert.rejects(pay(A, [tx], [], "  "), /UTR/);
  await assert.rejects(pay(A, [], []), /Nothing to pay/);
});

test("one consultation earning per slot booking", async () => {
  const booking = "44444444-4444-4444-8444-444444444444";
  await db.query("insert into public.slot_bookings values ($1) on conflict do nothing", [booking]);
  await db.query("insert into public.astrologer_transactions (astrologer_id, slot_booking_id, amount, status) values ($1, $2, 700, 'Settled')", [A, booking]);
  await assert.rejects(
    db.query("insert into public.astrologer_transactions (astrologer_id, slot_booking_id, amount, status) values ($1, $2, 700, 'Settled')", [A, booking]),
    /duplicate key/,
  );
});
