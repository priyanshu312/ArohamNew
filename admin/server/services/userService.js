import { supabase } from "../config/supabase.js";

async function safeDelete(tableName, field, value) {
  try {
    const { error } = await supabase.from(tableName).delete().eq(field, value);
    if (error) {
      if (
        error.code === "42P01" ||
        error.code === "42703" ||
        error.message?.includes("does not exist") ||
        error.message?.includes("column")
      ) {
        console.warn(`[Cascading Delete] Table '${tableName}' or column '${field}' missing. Skipping.`);
        return;
      }
      console.warn(`[Cascading Delete] Warning deleting from ${tableName}:`, error.message);
    }
  } catch (e) {
    console.warn(`[Cascading Delete] Exception deleting from ${tableName}:`, e.message);
  }
}

async function safeSelect(tableName, selectFields, field, value) {
  try {
    const { data, error } = await supabase.from(tableName).select(selectFields).eq(field, value);
    if (error) {
      if (
        error.code === "42P01" ||
        error.code === "42703" ||
        error.message?.includes("does not exist") ||
        error.message?.includes("column")
      ) {
        return [];
      }
      console.warn(`[Cascading Delete] Warning selecting from ${tableName}:`, error.message);
      return [];
    }
    return data || [];
  } catch (e) {
    return [];
  }
}

export async function getAllUsers() {
  const { data, error } = await supabase
    .from("users")
    .select("*");

  if (error) {
    console.error("Error fetching users:", error);
    throw new Error(error.message);
  }

  return (data || []).map(u => ({
    id: u.id,
    fullName: u.full_name || u.name || "Devotee",
    phone: u.phone || "N/A",
    email: u.email || "N/A",
    gender: u.gender || "N/A",
    dob: u.dob || "N/A",
    status: u.status || "ACTIVE",
    createdAt: u.created_at || new Date().toISOString()
  }));
}

export async function updateUserStatus(userId, status) {
  const validStatus = status === "BLOCKED" ? "BLOCKED" : "ACTIVE";

  const { data, error } = await supabase
    .from("users")
    .update({ status: validStatus })
    .eq("id", userId)
    .select();

  if (error) throw new Error(error.message);
  return (data && data.length > 0) ? data[0] : { id: userId, status: validStatus };
}

/**
 * Execute complete cascading deletion for a user across all related tables:
 * - user_carts (user_id)
 * - user_wishlists (user_id)
 * - addresses (user_id)
 * - astrologer_reviews & astrologer_transactions (user_id)
 * - reviews & subscribers & profiles (user_id / id)
 * - order_items & payments & orders (user_id / order_id)
 * - chat_messages & chat_sessions (user_id / session_id)
 * - public.users (id)
 * - auth.users (Supabase Auth)
 */
async function safeDeleteIn(tableName, field, values) {
  if (!values || values.length === 0) return;
  try {
    const { error } = await supabase.from(tableName).delete().in(field, values);
    if (error && error.code !== "42P01" && error.code !== "42703" && !error.message?.includes("does not exist")) {
      console.warn(`[Cascading Delete] Warning deleting from ${tableName}:`, error.message);
    }
  } catch (e) {
    console.warn(`[Cascading Delete] Exception deleting from ${tableName}:`, e.message);
  }
}

export async function deleteUser(userId) {
  if (!userId) throw new Error("User ID is required for deletion");
  const cleanId = String(userId).trim();

  // Batch 1: Run all independent deletes + order/session lookups in parallel
  const [, , , , , , , , , , , userOrders, sessions] = await Promise.all([
    safeDelete("user_carts", "user_id", cleanId),
    safeDelete("cart_items", "user_id", cleanId),
    safeDelete("user_wishlists", "user_id", cleanId),
    safeDelete("addresses", "user_id", cleanId),
    safeDelete("astrologer_reviews", "user_id", cleanId),
    safeDelete("astrologer_transactions", "user_id", cleanId),
    safeDelete("reviews", "user_id", cleanId),
    safeDelete("subscribers", "user_id", cleanId),
    safeDelete("profiles", "id", cleanId),
    safeDelete("profiles", "user_id", cleanId),
    safeDelete("payments", "user_id", cleanId),
    safeSelect("orders", "id", "user_id", cleanId),
    safeSelect("chat_sessions", "id", "user_id", cleanId),
  ]);

  const orderIds = (userOrders || []).map(o => o.id);
  const sessionIds = (sessions || []).map(s => s.id);

  // Batch 2: Delete child rows in bulk (.in) in parallel
  await Promise.all([
    safeDeleteIn("order_items", "order_id", orderIds),
    safeDeleteIn("payments", "order_id", orderIds),
    safeDeleteIn("chat_messages", "session_id", sessionIds),
  ]);

  // Batch 3: Delete orders & chat_sessions in parallel
  await Promise.all([
    safeDelete("orders", "user_id", cleanId),
    safeDelete("chat_sessions", "user_id", cleanId),
  ]);

  // Batch 4: Delete public.users and auth.users in parallel
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanId);
  const [{ error: userDeleteErr }] = await Promise.all([
    supabase.from("users").delete().eq("id", cleanId),
    isUuid && supabase.auth?.admin?.deleteUser
      ? supabase.auth.admin.deleteUser(cleanId).catch(authErr => {
          console.warn(`[Cascading Delete] auth.users deletion warning (non-fatal): ${authErr.message}`);
        })
      : Promise.resolve(),
  ]);

  if (userDeleteErr) {
    console.error("Error deleting from public.users table:", userDeleteErr);
    throw new Error(userDeleteErr.message);
  }

  console.log(`[Cascading Delete] Successfully deleted user ${cleanId} and all associated data.`);
  return { success: true, message: `User ${cleanId} and all associated data deleted successfully` };
}
