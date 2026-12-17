// Admin review of astrologers' attempts to share contact details in chats.
// The database trigger in infra/db/2026-12-17_chat_contact_safety.sql hides
// the details and records each attempt in chat_contact_flags.
import { supabase } from "../config/supabase.js";
import { summariseContactFlags } from "./contactFlagSummary.js";

export async function listContactAttempts() {
  const { data: flags, error } = await supabase
    .from("chat_contact_flags")
    .select("id, astrologer_id, session_id, kinds, original_text, created_at")
    .order("created_at", { ascending: false })
    .limit(2000);
  if (error) throw new Error("Could not load contact attempts: " + error.message);

  const rows = summariseContactFlags(flags || []);
  const ids = rows.map((r) => r.astrologer_id);
  const profiles = new Map();
  if (ids.length) {
    const { data: astros } = await supabase
      .from("astrologers").select("id, full_name, email, avatar_url, status").in("id", ids);
    for (const a of astros || []) profiles.set(a.id, a);
  }
  return rows.map((r) => ({ ...r, astrologer: profiles.get(r.astrologer_id) || null }));
}
