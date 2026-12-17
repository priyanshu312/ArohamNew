// Groups recorded contact-sharing attempts (chat_contact_flags) per astrologer
// for the admin review: counts for the last 30 days and in total, and the most
// recent attempts. Pure, so it is tested without a database
// (backend/tests/contactFlagSummary.test.js).

export const RECENT_DAYS = 30;
export const ATTEMPTS_SHOWN = 20;

export function summariseContactFlags(flags, now = new Date()) {
  const since = now.getTime() - RECENT_DAYS * 24 * 60 * 60 * 1000;
  const byAstrologer = new Map();
  const newestFirst = [...(flags || [])].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));

  for (const f of newestFirst) {
    let row = byAstrologer.get(f.astrologer_id);
    if (!row) {
      row = { astrologer_id: f.astrologer_id, total: 0, recent: 0, last_at: f.created_at, attempts: [] };
      byAstrologer.set(f.astrologer_id, row);
    }
    row.total += 1;
    if (new Date(f.created_at).getTime() >= since) row.recent += 1;
    if (row.attempts.length < ATTEMPTS_SHOWN) {
      row.attempts.push({
        id: f.id,
        session_id: f.session_id,
        kinds: f.kinds || [],
        original_text: f.original_text,
        created_at: f.created_at,
      });
    }
  }

  return [...byAstrologer.values()].sort((a, b) => b.recent - a.recent || b.total - a.total);
}
