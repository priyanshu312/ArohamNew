// Unit tests for newsletter sign-ups (services/subscriberService.js).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { normaliseEmail, addSubscriber } = require("../services/subscriberService");

test("emails are trimmed and lower-cased; bad ones are refused", () => {
  assert.equal(normaliseEmail("  Asha@Example.COM "), "asha@example.com");
  for (const bad of ["", "asha", "asha@", "@x.com", "a b@x.com", "a@x.c", null, undefined]) {
    assert.equal(normaliseEmail(bad), null, String(bad));
  }
  assert.equal(normaliseEmail("a".repeat(250) + "@x.com"), null);
});

function fakeDb(existing) {
  const calls = { inserted: null };
  const db = {
    from: () => ({
      select: () => ({ ilike: () => ({ limit: async () => ({ data: existing, error: null }) }) }),
      insert: async row => { calls.inserted = row; return { error: null }; },
    }),
  };
  return { db, calls };
}

test("a new address is stored once", async () => {
  const { db, calls } = fakeDb([]);
  assert.deepEqual(await addSubscriber(db, "asha@example.com"), { created: true });
  assert.deepEqual(calls.inserted, { email: "asha@example.com" });
});

test("signing up again is fine and stores nothing", async () => {
  const { db, calls } = fakeDb([{ id: 1 }]);
  assert.deepEqual(await addSubscriber(db, "asha@example.com"), { created: false });
  assert.equal(calls.inserted, null);
});
