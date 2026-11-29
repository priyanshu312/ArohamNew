import { supabase } from "../config/supabase.js";

// Coupons are read by the Ishavya storefront and priced by its API
// (backend/services/orderService.js) straight from this table. The portal only
// creates percentage coupons. Flat rows can be switched on and off, and marked
// first-order-only, here, and
// fixed_total rows (the ₹1 test code) are left alone: the API never prices one
// from the table, it is controlled by TEST_COUPON_ENABLED on the server.
//
// Rupee amounts (`minimum_order`, a flat `value`) are stored in rupees.
// payments.amount and the usage snapshot in payments.metadata.coupon are paise.

const CODE_RE = /^[A-Z0-9]{3,20}$/;

function parsePercent(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > 100) throw new Error("Discount must be between 1 and 100 percent");
  return Math.round(n * 100) / 100;
}

function parseMinimumOrder(value) {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw new Error("Minimum order must be a positive amount in ₹");
  return n || null;
}

// A date picked in the portal ("2026-10-31") runs to the end of that day in India.
function parseExpiry(value) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Expiry must be a date (YYYY-MM-DD)");
  return `${value}T23:59:59+05:30`;
}

// A blank label is stored as null, not as generated text: the storefront then
// words it from the current value ("15% OFF sacred items"). A generated label
// saved here would go stale the moment someone changed the percentage.
function cleanLabel(value) {
  return String(value ?? "").trim() || null;
}

function toCoupon(row, usage) {
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    value: Number(row.value),
    minimumOrder: row.minimum_order ? Number(row.minimum_order) : null,
    expiryDate: row.expiry_date,
    label: row.label || "",
    isActive: !!row.is_active,
    firstOrderOnly: !!row.first_order_only,
    createdAt: row.created_at,
    uses: usage?.uses || 0,
    discountGiven: (usage?.discount || 0) / 100,
    revenue: (usage?.revenue || 0) / 100,
    lastUsedAt: usage?.lastUsedAt || null,
  };
}

async function usageByCode() {
  // Paid payments that carried a coupon. The API writes the snapshot when the
  // order is created and sets paid_at only when Razorpay confirms the payment.
  const { data, error } = await supabase
    .from("payments")
    .select("amount, metadata, paid_at")
    .contains("metadata", { coupon: {} })
    .not("paid_at", "is", null);
  if (error) throw new Error(error.message);

  const usage = {};
  for (const p of data || []) {
    const code = String(p.metadata?.coupon?.code || "").toUpperCase();
    if (!code) continue;
    const u = (usage[code] ||= { uses: 0, discount: 0, revenue: 0, lastUsedAt: null });
    u.uses += 1;
    u.discount += Number(p.metadata.coupon.discount) || 0;
    u.revenue += Number(p.amount) || 0;
    if (!u.lastUsedAt || p.paid_at > u.lastUsedAt) u.lastUsedAt = p.paid_at;
  }
  return usage;
}

export async function getAllCoupons() {
  const [{ data, error }, usage] = await Promise.all([
    supabase.from("coupons").select("*").order("created_at", { ascending: false }),
    usageByCode(),
  ]);
  if (error) throw new Error(error.message);
  return data.map((row) => toCoupon(row, usage[String(row.code).toUpperCase()]));
}

export async function createCoupon(payload) {
  const code = String(payload.code || "").trim().toUpperCase();
  if (!CODE_RE.test(code)) throw new Error("Code must be 3–20 letters or numbers, no spaces");
  const value = parsePercent(payload.value);

  const { data, error } = await supabase
    .from("coupons")
    .insert({
      code,
      type: "percent",
      value,
      minimum_order: parseMinimumOrder(payload.minimumOrder),
      expiry_date: parseExpiry(payload.expiryDate),
      label: cleanLabel(payload.label),
      is_active: payload.isActive !== false,
      first_order_only: !!payload.firstOrderOnly,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") throw new Error(`A coupon with the code ${code} already exists`);
    throw new Error(error.message);
  }
  return toCoupon(data);
}

export async function updateCoupon(id, payload) {
  const { data: row, error: readErr } = await supabase.from("coupons").select("*").eq("id", id).maybeSingle();
  if (readErr) throw new Error(readErr.message);
  if (!row) throw new Error("Coupon not found");
  if (row.type === "fixed_total") {
    throw new Error("Test codes are switched on and off with TEST_COUPON_ENABLED on the API server, not here");
  }

  const changes = {};
  if (payload.isActive !== undefined) changes.is_active = !!payload.isActive;
  // Enforced by the Ishavya API for flat and percent coupons alike.
  if (payload.firstOrderOnly !== undefined) changes.first_order_only = !!payload.firstOrderOnly;

  // The code itself never changes: past usage is recorded against it.
  const editsDetails = ["value", "minimumOrder", "expiryDate", "label"].some((k) => payload[k] !== undefined);
  if (editsDetails) {
    if (row.type !== "percent") throw new Error("Only percentage coupons can be edited here. You can still switch this one on or off");
    if (payload.value !== undefined) changes.value = parsePercent(payload.value);
    if (payload.minimumOrder !== undefined) changes.minimum_order = parseMinimumOrder(payload.minimumOrder);
    if (payload.expiryDate !== undefined) changes.expiry_date = parseExpiry(payload.expiryDate);
    if (payload.label !== undefined) changes.label = cleanLabel(payload.label);
  }

  const { data, error } = await supabase.from("coupons").update(changes).eq("id", id).select().single();
  if (error) throw new Error(error.message);
  return toCoupon(data);
}

// A coupon that has been used stays, switched off if need be. Its uses live on
// in payments.metadata either way, but this page only shows figures for the
// coupons it lists, so deleting one would hide what it cost and earned.
export async function deleteCoupon(id) {
  const { data: row, error: readErr } = await supabase.from("coupons").select("code").eq("id", id).maybeSingle();
  if (readErr) throw new Error(readErr.message);
  if (!row) throw new Error("Coupon not found");

  const { data: used, error: usedErr } = await supabase
    .from("payments")
    .select("id")
    .contains("metadata", { coupon: { code: String(row.code).toUpperCase() } })
    .not("paid_at", "is", null)
    .limit(1);
  if (usedErr) throw new Error(usedErr.message);
  if (used.length) throw new Error(`${row.code} has been used on paid orders, so it can't be deleted. Switch it off instead`);

  const { error } = await supabase.from("coupons").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
