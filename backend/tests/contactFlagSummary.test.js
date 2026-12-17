// Admin review of contact-sharing attempts: grouping per astrologer.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const MODULE = pathToFileURL(path.join(__dirname, "../../admin/server/services/contactFlagSummary.js")).href;
const NOW = new Date("2026-12-17T12:00:00Z");
const daysAgo = (d) => new Date(NOW.getTime() - d * 86400000).toISOString();

test("groups attempts per astrologer, newest first, with 30-day and total counts", async () => {
  const { summariseContactFlags } = await import(MODULE);
  const rows = summariseContactFlags([
    { id: "a1", astrologer_id: "A", session_id: "s1", kinds: ["phone"], original_text: "old", created_at: daysAgo(45) },
    { id: "a2", astrologer_id: "A", session_id: "s1", kinds: ["email"], original_text: "new", created_at: daysAgo(2) },
    { id: "b1", astrologer_id: "B", session_id: "s2", kinds: ["mention"], original_text: "x", created_at: daysAgo(1) },
    { id: "b2", astrologer_id: "B", session_id: "s2", kinds: ["phone"], original_text: "y", created_at: daysAgo(3) },
  ], NOW);

  assert.deepEqual(rows.map((r) => [r.astrologer_id, r.recent, r.total]), [["B", 2, 2], ["A", 1, 2]]);
  assert.deepEqual(rows[1].attempts.map((a) => a.id), ["a2", "a1"]);
  assert.equal(rows[1].last_at, daysAgo(2));
});

test("shows at most 20 attempts per astrologer but counts them all", async () => {
  const { summariseContactFlags, ATTEMPTS_SHOWN } = await import(MODULE);
  const flags = Array.from({ length: 25 }, (_, i) => ({
    id: String(i), astrologer_id: "A", session_id: "s", kinds: ["phone"], original_text: "t", created_at: daysAgo(i),
  }));
  const [row] = summariseContactFlags(flags, NOW);
  assert.equal(row.total, 25);
  assert.equal(row.attempts.length, ATTEMPTS_SHOWN);
});

test("no attempts gives an empty list", async () => {
  const { summariseContactFlags } = await import(MODULE);
  assert.deepEqual(summariseContactFlags([], NOW), []);
  assert.deepEqual(summariseContactFlags(null, NOW), []);
});
