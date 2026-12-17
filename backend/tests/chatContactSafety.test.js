// Chat safety: runs the real migration (infra/db/2026-12-17_chat_contact_safety.sql)
// in an in-memory Postgres and checks which messages get contact details hidden
// and which attempts get recorded. The cases that must NOT be hidden matter as
// much as the ones that must: astrologers need birth dates, times and places.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { PGlite } = require("@electric-sql/pglite");

const MIGRATION = path.join(__dirname, "../../infra/db/2026-12-17_chat_contact_safety.sql");
const HIDDEN = "[hidden by Ishavya]";
const ASTRO = "11111111-1111-4111-8111-111111111111";
const SESSION = "22222222-2222-4222-8222-222222222222";

let db;

// Just enough of the production schema for the migration to run.
const STUB_SCHEMA = `
  create role anon; create role authenticated;
  create table public.astrologers (id uuid primary key);
  create table public.chat_sessions (id uuid primary key, user_id text, astrologer_id text);
  create table public.chat_messages (
    id uuid primary key default gen_random_uuid(),
    session_id uuid not null,
    sender_id uuid,
    sender_type text not null,
    message_text text not null,
    recommended_product_slug text,
    is_read boolean default false,
    created_at timestamptz default now(),
    sender text,
    text text
  );
  insert into public.astrologers values ('${ASTRO}');
  insert into public.chat_sessions values ('${SESSION}', 'customer-1', '${ASTRO}');
`;

before(async () => {
  db = new PGlite();
  await db.exec(STUB_SCHEMA);
  await db.exec(fs.readFileSync(MIGRATION, "utf8"));
});

after(async () => {
  await db?.close();
});

async function scan(text) {
  const { rows } = await db.query("select masked, kinds from public.chat_contact_scan($1)", [text]);
  return rows[0];
}

async function send(sender, text) {
  const { rows } = await db.query(
    `insert into public.chat_messages (session_id, sender, sender_type, text, message_text)
     values ($1, $2, $2, $3, $3) returning id, text, message_text`,
    [SESSION, sender, text],
  );
  return rows[0];
}

async function flagsFor(messageId) {
  const { rows } = await db.query("select kinds, original_text from public.chat_contact_flags where message_id = $1", [messageId]);
  return rows;
}

const MUST_HIDE = [
  ["call me on 9876543210", "phone"],
  ["my no. 98765 43210", "phone"],
  ["+91 98765 43210", "phone"],
  ["+91-9876543210", "phone"],
  ["09876543210", "phone"],
  ["987-654-3210", "phone"],
  ["98 76 54 32 10", "phone"],
  ["9 8 7 6 5 4 3 2 1 0", "phone"],
  ["919876543210", "phone"],
  ["account 123456789012", "number"],
  ["mail me at pandit.ji+astro@gmail.com", "email"],
  ["send to RAHUL@Yahoo.co.in", "email"],
  ["pay me on rahul.k@okhdfcbank", "upi"],
  ["upi 9876543210@ybl", "upi"],
  ["message me on wa.me/919876543210", "link"],
  ["https://wa.me/919876543210?text=hi", "link"],
  ["join t.me/astro_guru", "link"],
  ["www.instagram.com/astro.guru", "link"],
  ["facebook.com/astroguru", "link"],
  ["follow @astro_guru_ji", "handle"],
];

for (const [text, kind] of MUST_HIDE) {
  test(`hides ${kind}: "${text}"`, async () => {
    const r = await scan(text);
    assert.ok(r.masked.includes(HIDDEN), `expected "${text}" to be hidden, got "${r.masked}"`);
    assert.ok(r.kinds.includes(kind), `expected kind ${kind}, got ${r.kinds}`);
    // Nothing of the contact detail is left behind.
    assert.doesNotMatch(r.masked, /\d{4}|@[a-z]|wa\.me|t\.me|instagram\.com|facebook\.com/i);
  });
}

const MUST_KEEP = [
  "My date of birth is 12/05/1990",
  "DOB 12-05-1990, time 10:30 AM",
  "Born on 6-12-1990 10:30 in Delhi",
  "05-12-1990 06:45 pm, Jaipur",
  "Born 1994-06-25 at 06:45",
  "Coordinates 28.6139, 77.2090",
  "Lat 28.6139 N, Long 77.2090 E",
  "The fee is ₹1100 for 30 minutes",
  "Wear a 7.25 carat yellow sapphire, ₹45,000",
  "Your Moon is at 15° in Taurus, Mars 27°30'",
  "House no. 1234, Sector 21, Noida",
  "Pincode 110001",
  "Chant the mantra 108 times for 21 days",
  "Saturn transits your 7th house in 2027, then 2029-2032",
  "Rahu Mahadasha from 2019 to 2037",
  "Consultation ended · Duration: 12m 30s (Slot Total: 25m 10s · 2 chats)",
  "Astrologer is here to help you.",
  "Try the 7 Mukhi Rudraksha, it suits about.me energy",
  "Meet at 5:30 at the temple",
  "I am at home; email is not needed",
];

for (const text of MUST_KEEP) {
  test(`keeps: "${text}"`, async () => {
    const r = await scan(text);
    assert.equal(r.masked, text);
    assert.deepEqual(r.kinds.filter(k => k !== "mention"), []);
  });
}

test("counts mentions without hiding them", async () => {
  for (const text of ["Text me on WhatsApp", "call me tomorrow", "share my number?", "I'm on insta", "dm me"]) {
    const r = await scan(text);
    assert.equal(r.masked, text);
    assert.deepEqual(r.kinds, ["mention"], text);
  }
  assert.deepEqual((await scan("Instant results with this remedy")).kinds, []);
  assert.deepEqual((await scan("Recall memories of your childhood")).kinds, []);
});

test("hides everything in a message with several details", async () => {
  const r = await scan("WhatsApp me on 9876543210 or mail guru@gmail.com, UPI guru@ybl");
  assert.equal(r.masked, `WhatsApp me on ${HIDDEN} or mail ${HIDDEN}, UPI ${HIDDEN}`);
  assert.deepEqual([...r.kinds].sort(), ["email", "mention", "phone", "upi"]);
});

test("empty and null messages pass through", async () => {
  assert.equal((await scan("")).masked, "");
  assert.equal((await scan(null)).masked, null);
});

test("astrologer's message is saved hidden and the attempt is recorded", async () => {
  const msg = await send("astrologer", "Call me on 98765 43210 for a cheaper reading");
  assert.equal(msg.text, `Call me on ${HIDDEN} for a cheaper reading`);
  assert.equal(msg.message_text, msg.text);
  const flags = await flagsFor(msg.id);
  assert.equal(flags.length, 1);
  assert.deepEqual(flags[0].kinds, ["mention", "phone"]);
  assert.equal(flags[0].original_text, "Call me on 98765 43210 for a cheaper reading");
});

test("customer's message is hidden but not counted", async () => {
  const msg = await send("user", "my number is 9876543210");
  assert.equal(msg.text, `my number is ${HIDDEN}`);
  assert.deepEqual(await flagsFor(msg.id), []);
});

test("a clean astrologer message is saved as-is and not counted", async () => {
  const msg = await send("astrologer", "Your Lagna is Scorpio, born 12/05/1990 at 10:30");
  assert.equal(msg.text, "Your Lagna is Scorpio, born 12/05/1990 at 10:30");
  assert.deepEqual(await flagsFor(msg.id), []);
});

test("editing a message to add a number is hidden too", async () => {
  const msg = await send("user", "hello");
  const { rows } = await db.query(
    "update public.chat_messages set text = $2, message_text = $2 where id = $1 returning text",
    [msg.id, "ping 9876543210"],
  );
  assert.equal(rows[0].text, `ping ${HIDDEN}`);
});

test("a recording failure never blocks the message", async () => {
  const orphan = "33333333-3333-4333-8333-333333333333";
  await db.query("insert into public.chat_sessions values ($1, 'customer-2', 'not-a-uuid')", [orphan]);
  const { rows } = await db.query(
    `insert into public.chat_messages (session_id, sender, sender_type, text, message_text)
     values ($1, 'astrologer', 'astrologer', $2, $2) returning text`,
    [orphan, "call 9876543210"],
  );
  assert.equal(rows[0].text, `call ${HIDDEN}`);
});
