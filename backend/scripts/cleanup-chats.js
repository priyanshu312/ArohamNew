// One-time cleanup script to wipe all chat_messages and chat_sessions
// so lifetime (user_id, astrologer_id) threads start from a clean slate.
// Run from backend/: node scripts/cleanup-chats.js
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const supabase = require("../config/supabase");

async function main() {
  console.log("[Cleanup] Clearing slot_bookings.chat_session_id references...");
  const { error: sbErr } = await supabase
    .from("slot_bookings")
    .update({ chat_session_id: null })
    .not("chat_session_id", "is", null);
  if (sbErr) throw new Error("slot_bookings reset failed: " + sbErr.message);

  console.log("[Cleanup] Deleting all chat_messages...");
  const { error: msgErr } = await supabase
    .from("chat_messages")
    .delete()
    .not("id", "is", null);
  if (msgErr) throw new Error("chat_messages delete failed: " + msgErr.message);

  console.log("[Cleanup] Deleting all chat_sessions...");
  const { error: sessErr } = await supabase
    .from("chat_sessions")
    .delete()
    .not("id", "is", null);
  if (sessErr) throw new Error("chat_sessions delete failed: " + sessErr.message);

  console.log("[Cleanup] Done! All chat_messages and chat_sessions have been wiped.");
}

main().catch((err) => {
  console.error("[Cleanup] Failed:", err.message);
  process.exit(1);
});
