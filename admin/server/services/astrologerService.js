import { createRequire } from "node:module";
import { supabase } from "../config/supabase.js";

// One rule for "customers see this astrologer", shared with the backend.
const require = createRequire(import.meta.url);
const { listingStatus, weeklySlotCount, applicationStatuses } = require("../../../backend/services/astrologerProfile.js");

// Application statuses still waiting for a decision (the Applications tab).
export const PENDING_APPLICATION_STATUSES = ["SUBMITTED", "PENDING_REVIEW", "UNDER_REVIEW", "SHORTLISTED", "ON_HOLD"];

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

// Upcoming paid bookings per astrologer id (slots that haven't ended).
async function upcomingBookingCounts(ids) {
  const counts = new Map();
  if (!ids.length) return counts;
  const { data } = await supabase
    .from("slot_bookings").select("astrologer_id")
    .eq("status", "CONFIRMED").gte("slot_end", new Date().toISOString()).in("astrologer_id", ids);
  for (const b of data || []) counts.set(b.astrologer_id, (counts.get(b.astrologer_id) || 0) + 1);
  return counts;
}

export async function getAllAstrologers() {
  // astrologers has no created_at column: sorting by it failed every time,
  // which left the admin's Live Astrologers tab (and its Block button) empty.
  const { data, error } = await supabase
    .from("astrologers")
    .select("*")
    .order("full_name", { ascending: true })
    .order("id", { ascending: true });

  if (error) {
    console.error("Error fetching astrologers:", error);
    throw new Error(error.message);
  }

  const ids = (data || []).map(a => a.id);
  const [statuses, upcoming] = await Promise.all([applicationStatuses(ids), upcomingBookingCounts(ids)]);

  return (data || []).map(a => {
    const applicationStatus = statuses.get(a.id) || null;
    const listing = listingStatus(a, applicationStatus);
    return {
      id: a.id,
      fullName: a.full_name || a.name || "Acharya Astrologer",
      email: a.email || "N/A",
      phone: a.phone || "N/A",
      title: a.title || "Vedic Jyotish Acharya",
      experienceYears: a.experience_years || a.experience || 5,
      specialties: Array.isArray(a.specialties) ? a.specialties : ["Kundali"],
      languages: Array.isArray(a.languages) ? a.languages : ["Hindi", "English"],
      // No reviews exist yet; 5.0 is only the column's default. Shown as "New".
      rating: Number(a.reviews_count) >= 3 ? Number(a.rating) || null : null,
      status: a.status || "ACTIVE",
      isOnline: a.is_online !== undefined ? a.is_online : true,
      // Premium astrologers are booked by paid 30-minute slot on the storefront.
      isPremium: !!a.is_premium,
      pricePerMin: Number(a.price_per_min) || 20,
      consultationFee: Number(a.consultation_fee) || 500,
      imageUrl: a.avatar_url || null,
      // The bio customers read (the application's copy can be older or empty).
      bio: a.bio && a.bio !== "PENDING_WIZARD_COMPLETION" ? a.bio : "",
      applicationStatus,
      // Whether customers see them now, and if not, why ("approval", "blocked", "bio", "slots").
      listed: listing.live,
      missing: listing.missing,
      weeklySlots: weeklySlotCount(a.weekly_slots),
      upcomingBookings: upcoming.get(a.id) || 0,
      createdAt: a.updated_at || null
    };
  });
}

/**
 * Blocks or unblocks an astrologer. A blocked astrologer is hidden from
 * customers at once and can't take new bookings; bookings already paid stay
 * (refund them by hand). The reason is kept in the application's history.
 */
export async function updateAstrologerStatus(astrologerId, status, reason = "", admin = null) {
  const validStatus = status === "BLOCKED" ? "BLOCKED" : "ACTIVE";
  const why = String(reason || "").trim().slice(0, 500);
  if (validStatus === "BLOCKED" && !why) throw new Error("Please give a reason for blocking.");

  const { data: before } = await supabase
    .from("astrologers").select("status").eq("id", astrologerId).maybeSingle();

  const { data, error } = await supabase
    .from("astrologers")
    .update({ status: validStatus, ...(validStatus === "BLOCKED" ? { is_online: false } : {}) })
    .eq("id", astrologerId)
    .select();

  if (error) throw new Error(error.message);

  // Activity log. Astrologers without an application (sample profiles) have
  // no history to write to, which is fine.
  try {
    await supabase.from("astrologer_history").insert({
      application_id: astrologerId,
      from_status: before?.status || "ACTIVE",
      to_status: validStatus,
      performed_by: String(admin?.name || "Admin").slice(0, 100),
      reason: why || (validStatus === "ACTIVE" ? "Unblocked" : ""),
    });
  } catch (e) {}

  return (data && data.length > 0) ? data[0] : { id: astrologerId, status: validStatus };
}

/** Numbers for the badges on the admin's Astrologers tabs. */
export async function getAstrologerSummary() {
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  const [{ data: apps }, astrologers, { count: changes }, { count: flags }] = await Promise.all([
    supabase.from("astrologer_applications").select("id, status"),
    getAllAstrologers(),
    supabase.from("astrologer_profile_changes").select("id", { count: "exact", head: true }).eq("status", "PENDING"),
    supabase.from("chat_contact_flags").select("id", { count: "exact", head: true }).gte("created_at", since),
  ]);
  const byStatus = (list) => (apps || []).filter(a => list.includes(String(a.status).toUpperCase())).length;
  const approved = astrologers.filter(a => ["APPROVED", "ACTIVATED"].includes(String(a.applicationStatus).toUpperCase()));
  return {
    applications: byStatus(PENDING_APPLICATION_STATUSES),
    approved: approved.length,
    listed: astrologers.filter(a => a.listed).length,
    // Approved but not shown to customers yet (no bio or no slots).
    notListed: approved.filter(a => !a.listed && a.status !== "BLOCKED").length,
    rejected: byStatus(["REJECTED"]),
    blocked: astrologers.filter(a => a.status === "BLOCKED").length,
    profileChanges: changes || 0,
    contactAttempts: flags || 0,
  };
}

// Premium is admin-only: the storefront's public roles can't write is_premium
// (Ishavya infra/db/2026-09-24_premium_slot_bookings.sql), only this service-role API can.
export async function updateAstrologerPremium(astrologerId, isPremium) {
  const { data, error } = await supabase
    .from("astrologers")
    .update({ is_premium: !!isPremium })
    .eq("id", astrologerId)
    .select("id, is_premium");

  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("Astrologer not found");
  return data[0];
}

/**
 * Execute complete cascading deletion for an astrologer across all related tables:
 * - astrologer_reviews (astrologer_id)
 * - astrologer_transactions (astrologer_id)
 * - chat_messages (session_id)
 * - chat_sessions (astrologer_id)
 * - public.astrologers (id)
 */
export async function deleteAstrologer(astrologerId) {
  if (!astrologerId) throw new Error("Astrologer ID is required for deletion");

  const cleanId = String(astrologerId).trim();

  // Money already paid out must stay on record: block the delete.
  const { count: payouts } = await supabase
    .from("astrologer_payouts").select("id", { count: "exact", head: true }).eq("astrologer_id", cleanId);
  if (payouts) {
    throw new Error("This astrologer has been paid before, so their records must be kept. Suspend or deactivate them instead.");
  }

  // 1. Delete reviews and transactions
  await safeDelete("astrologer_reviews", "astrologer_id", cleanId);
  await safeDelete("astrologer_transactions", "astrologer_id", cleanId);

  // 2. Find all chat_sessions belonging to this astrologer
  const sessions = await safeSelect("chat_sessions", "id", "astrologer_id", cleanId);
  const sessionIds = (sessions || []).map(s => s.id);

  // 3. Delete all chat_messages belonging to those sessions
  if (sessionIds.length > 0) {
    for (const sid of sessionIds) {
      await safeDelete("chat_messages", "session_id", sid);
    }
  }

  // 4. Delete chat_sessions for this astrologer
  await safeDelete("chat_sessions", "astrologer_id", cleanId);

  // 5. Delete astrologer record from public.astrologers table
  const { error: astroDeleteErr } = await supabase
    .from("astrologers")
    .delete()
    .eq("id", cleanId);

  if (astroDeleteErr) {
    console.error("Error deleting from public.astrologers table:", astroDeleteErr);
    throw new Error(astroDeleteErr.message);
  }

  console.log(`[Cascading Delete] Successfully deleted astrologer ${cleanId} and all associated data.`);
  return { success: true, message: `Astrologer ${cleanId} and all associated data deleted successfully` };
}
