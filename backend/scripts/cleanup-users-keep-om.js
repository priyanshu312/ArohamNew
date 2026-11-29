// Safe cleanup script: deletes all users EXCEPT users matching "om" (by full_name).
// Dry-run by default:
//   node backend/scripts/cleanup-users-keep-om.js
// Execute deletion:
//   node backend/scripts/cleanup-users-keep-om.js --confirm
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const supabase = require("../config/supabase");

const CONFIRM = process.argv.includes("--confirm");

async function main() {
  const { data: users, error } = await supabase
    .from("users")
    .select("id, full_name, email, phone, created_at")
    .order("created_at", { ascending: true });
  if (error) throw new Error("Could not list users: " + error.message);

  const keep = (users || []).filter((u) => {
    const name = String(u.full_name || "").trim().toLowerCase();
    return name === "om" || name.startsWith("om ");
  });
  const toDelete = (users || []).filter((u) => !keep.some((k) => k.id === u.id));

  console.log(`[Cleanup] Found ${(users || []).length} total users.`);
  console.log("[Cleanup] Keeping user(s):", keep.map((u) => ({ id: u.id, full_name: u.full_name, email: u.email })));
  console.log(`[Cleanup] Users to remove (${toDelete.length}):`, toDelete.map((u) => ({ id: u.id, full_name: u.full_name, email: u.email })));

  if (keep.length === 0) {
    console.error("[Cleanup] Aborting: no user matching 'om' was found!");
    process.exit(1);
  }
  if (toDelete.length === 0) {
    console.log("[Cleanup] Nothing to delete.");
    return;
  }
  if (!CONFIRM) {
    console.log("\n[Cleanup] Dry-run complete. Re-run with --confirm to delete the listed users.");
    return;
  }

  const delIds = toDelete.map((u) => String(u.id));

  // Clear dependent tables first to avoid FK errors
  for (const [table, col] of [
    ["cart_items", "user_id"],
    ["wishlist_items", "user_id"],
    ["addresses", "user_id"],
    ["chat_duration_logs", "user_id"],
    ["slot_bookings", "user_id"],
    ["chat_sessions", "user_id"],
  ]) {
    const { error: depErr } = await supabase.from(table).delete().in(col, delIds);
    if (depErr) console.warn(`[Cleanup] ${table} skipped/warn:`, depErr.message);
  }

  const { error: usrErr } = await supabase.from("users").delete().in("id", delIds);
  if (usrErr) throw new Error("users delete failed: " + usrErr.message);

  // Also remove from Supabase Auth if present
  for (const id of delIds) {
    try {
      await supabase.auth.admin.deleteUser(id);
    } catch {}
  }

  console.log(`[Cleanup] Done! Removed ${delIds.length} user(s); kept ${keep.length} user(s).`);
}

main().catch((err) => {
  console.error("[Cleanup] Failed:", err.message);
  process.exit(1);
});
