// Weekly payouts: what each astrologer is owed up to the Monday cutoff.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const MODULE = pathToFileURL(path.join(__dirname, "../../admin/server/services/payoutSummary.js")).href;
const CUTOFF = "2026-12-13T18:30:00.000Z";

test("sums finished consultations and delivered commissions before the cutoff", async () => {
  const { groupPayable } = await import(MODULE);
  const rows = groupPayable(
    [
      { id: "t1", astrologer_id: "A", user_name: "Asha", amount: 700, status: "Settled", created_at: "2026-12-12T10:00:00Z" },
      { id: "t2", astrologer_id: "A", amount: 350, status: "Settled", created_at: "2026-12-15T10:00:00Z" }, // after cutoff
      { id: "t3", astrologer_id: "A", amount: 350, status: "Paid", payout_id: "p", created_at: "2026-12-10T10:00:00Z" },
      { id: "t4", astrologer_id: "B", amount: 70, status: "Settled", created_at: "2026-12-11T10:00:00Z" },
    ],
    [
      { id: "c1", astrologer_id: "A", product_name: "Rudraksha", amount: 120.5, status: "payable", payable_at: "2026-12-12T00:00:00Z" },
      { id: "c2", astrologer_id: "A", amount: 50, status: "pending", payable_at: null },
      { id: "c3", astrologer_id: "B", amount: 30, status: "payable", payable_at: "2026-12-14T00:00:00Z" }, // after cutoff
    ],
    CUTOFF,
  );
  assert.deepEqual(rows.map((r) => [r.astrologer_id, r.total]), [["A", 820.5], ["B", 70]]);
  assert.deepEqual(rows[0].consultations.map((c) => c.id), ["t1"]);
  assert.deepEqual(rows[0].commissions.map((c) => c.id), ["c1"]);
  assert.equal(rows[0].commissions[0].title, "Commission: Rudraksha");
});

test("nobody owed gives an empty list", async () => {
  const { groupPayable } = await import(MODULE);
  assert.deepEqual(groupPayable([], [], CUTOFF), []);
});
