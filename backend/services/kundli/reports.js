// One free Kundli per account (infra/db/2026-12-31_kundli_reports.sql).
//
// A row is claimed as 'pending' before the report is made, so two requests at
// once can't both get one, and marked 'done' once the PDF is ready. A failed
// report deletes its claim, so the person can try again. A claim left
// 'pending' by a crash or restart is taken over after STALE_MS.
//
// No birth details are stored: only who has had their report, and when.
// To give someone another one, delete their row.
const TABLE = "kundli_reports";
const STALE_MS = 10 * 60 * 1000;

async function getReport(db, userId) {
  const { data, error } = await db.from(TABLE).select("user_id, status, created_at, completed_at").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data || null;
}

/** → "done" (has had their report), "pending" (one is being made) or null. */
async function reportStatus(db, userId, now = Date.now()) {
  const row = await getReport(db, userId);
  if (!row) return null;
  if (row.status === "done") return "done";
  return now - new Date(row.created_at).getTime() < STALE_MS ? "pending" : null;
}

/** → { ok: true } or { ok: false, reason: "done" | "pending" }. */
async function claimReport(db, userId, now = Date.now()) {
  const row = await getReport(db, userId);
  if (row) {
    if (row.status === "done") return { ok: false, reason: "done" };
    if (now - new Date(row.created_at).getTime() < STALE_MS) return { ok: false, reason: "pending" };
    // A stale claim: take it over.
    const { data, error } = await db.from(TABLE)
      .update({ created_at: new Date(now).toISOString() })
      .eq("user_id", userId).eq("status", "pending").eq("created_at", row.created_at)
      .select();
    if (error) throw error;
    return data && data.length ? { ok: true } : { ok: false, reason: "pending" };
  }
  const { error } = await db.from(TABLE).insert({ user_id: userId, status: "pending", created_at: new Date(now).toISOString() });
  if (error) {
    // Another request claimed it between our read and insert.
    if (error.code === "23505") return { ok: false, reason: "pending" };
    throw error;
  }
  return { ok: true };
}

async function completeReport(db, userId, now = Date.now()) {
  const { error } = await db.from(TABLE).update({ status: "done", completed_at: new Date(now).toISOString() }).eq("user_id", userId);
  if (error) throw error;
}

/** The report failed: drop the claim so they can try again. */
async function releaseReport(db, userId) {
  const { error } = await db.from(TABLE).delete().eq("user_id", userId).eq("status", "pending");
  if (error) throw error;
}

module.exports = { reportStatus, claimReport, completeReport, releaseReport, STALE_MS };
