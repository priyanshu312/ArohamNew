// Admin review of astrologers' profile changes (photo, name, bio, title,
// experience, methods, topics, languages). The astrologer side records them
// in backend/services/astrologerProfile.js; nothing reaches the live profile
// until an admin approves it here.
import { supabase } from "../config/supabase.js";

const FIELDS = new Set([
  "avatar_url", "full_name", "bio", "title", "experience_years",
  "specialties", "topics", "languages",
]);

export async function listProfileChanges(status = "PENDING") {
  const { data: changes, error } = await supabase
    .from("astrologer_profile_changes")
    .select("*")
    .eq("status", status)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) throw new Error("Could not load profile changes: " + error.message);

  const ids = [...new Set((changes || []).map((c) => c.astrologer_id))];
  const names = new Map();
  if (ids.length) {
    const { data: astros } = await supabase
      .from("astrologers").select("id, full_name, email, avatar_url").in("id", ids);
    for (const a of astros || []) names.set(a.id, a);
  }
  return (changes || []).map((c) => ({ ...c, astrologer: names.get(c.astrologer_id) || null }));
}

function reviewer(admin) {
  return String(admin?.name || admin?.fullName || admin?.mobile || admin?.mobileNumber || "admin").slice(0, 100);
}

// Approves a pending change and copies it to the live profile. The status
// flips first (only if still pending), so two admins can't apply it twice.
export async function approveProfileChange(id, admin) {
  const now = new Date().toISOString();
  const { data: claimed, error } = await supabase
    .from("astrologer_profile_changes")
    .update({ status: "APPROVED", reviewed_at: now, reviewed_by: reviewer(admin) })
    .eq("id", id)
    .eq("status", "PENDING")
    .select()
    .maybeSingle();
  if (error) throw new Error("Could not approve the change: " + error.message);
  if (!claimed) throw new Error("This change is no longer waiting for review.");
  if (!FIELDS.has(claimed.field)) throw new Error("Unknown profile field.");

  const { error: liveErr } = await supabase
    .from("astrologers")
    .update({ [claimed.field]: claimed.new_value, updated_at: now })
    .eq("id", claimed.astrologer_id);
  if (liveErr) {
    await supabase.from("astrologer_profile_changes")
      .update({ status: "PENDING", reviewed_at: null, reviewed_by: null })
      .eq("id", id);
    throw new Error("Could not update the live profile: " + liveErr.message);
  }
  return claimed;
}

export async function rejectProfileChange(id, reason, admin) {
  const why = String(reason || "").trim().slice(0, 500);
  if (!why) throw new Error("Please give a reason. The astrologer sees it.");
  const { data, error } = await supabase
    .from("astrologer_profile_changes")
    .update({ status: "REJECTED", reason: why, reviewed_at: new Date().toISOString(), reviewed_by: reviewer(admin) })
    .eq("id", id)
    .eq("status", "PENDING")
    .select()
    .maybeSingle();
  if (error) throw new Error("Could not reject the change: " + error.message);
  if (!data) throw new Error("This change is no longer waiting for review.");
  return data;
}
