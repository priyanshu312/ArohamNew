// An astrologer's public profile and the review step in front of it.
//
// What customers see (photo, name, bio, title, experience, methods, topics,
// languages) changes only after an admin approves it: a change is stored in
// `astrologer_profile_changes` and the live value in `astrologers` stays until
// then. Day-to-day settings (fee, slots, working hours, online status) change
// straight away. Customers only see an astrologer who is approved, not
// blocked, has a bio and offers at least one weekly slot (listingStatus).
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const supabase = require("../config/supabase");

const REVIEW_FIELDS = [
  "avatar_url", "full_name", "bio", "title", "experience_years",
  "specialties", "topics", "languages",
];
const LIST_FIELDS = new Set(["specialties", "topics", "languages"]);
// Application statuses that mean "approved and live".
const LIVE_APPLICATION_STATUSES = new Set(["APPROVED", "ACTIVATED"]);
// Account statuses that hide an astrologer from customers.
const HIDDEN_ACCOUNT_STATUSES = new Set(["BLOCKED", "SUSPENDED", "BANNED", "DEACTIVATED"]);

// Limits shared with the dashboard's profile editor
// (apps/web/src/features/astrologer/profileRules.ts).
const LIMITS = {
  name: [2, 80],
  title: [3, 120],
  bio: [150, 2000],
  experience: [0, 80],
  fee: [100, 100000],
};

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const SLOT_TIME_RE = /^([01]\d|2[0-3]):(00|30)$/;

const str = (v, max) => {
  const s = String(v ?? "").trim();
  return s ? s.slice(0, max) : null;
};

// Keep only well-formed half-hour start times per weekday, sorted and
// de-duplicated. The column is written from the browser, so nothing in it can
// be trusted as-is.
function normalizeWeeklySlots(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const day of DAYS) {
    const times = Array.isArray(raw[day]) ? raw[day] : [];
    const clean = [...new Set(times.filter((t) => typeof t === "string" && SLOT_TIME_RE.test(t)))].sort();
    if (clean.length) out[day] = clean;
  }
  return out;
}

const weeklySlotCount = (raw) =>
  Object.values(normalizeWeeklySlots(raw)).reduce((n, times) => n + times.length, 0);

const hasBio = (astro) => {
  const bio = String(astro?.bio ?? "").trim();
  return bio !== "" && bio !== "PENDING_WIZARD_COMPLETION";
};
const list = (v) => (Array.isArray(v)
  ? [...new Set(v.map((x) => str(x, 100)).filter(Boolean))].slice(0, 20)
  : null);

// Normalises one reviewed field from a request body. Returns undefined when
// the field is absent or invalid, so it is simply left alone.
function normaliseReviewField(field, value) {
  if (value === undefined || value === null) return undefined;
  switch (field) {
    case "avatar_url": return str(value, 2000000) ?? undefined; // data URL until uploaded
    case "full_name": return str(value, 120) ?? undefined;
    case "title": return str(value, 200) ?? undefined;
    case "bio": {
      const s = String(value).trim();
      return s && s !== "PENDING_WIZARD_COMPLETION" ? s.slice(0, 2000) : undefined;
    }
    case "experience_years": {
      const n = parseInt(value, 10);
      return Number.isFinite(n) && n >= 0 && n <= 80 ? n : undefined;
    }
    default: {
      const l = list(value);
      return l && l.length ? l : undefined;
    }
  }
}

// Splits a profile update into settings that apply now and fields that need
// review. Unknown keys are ignored.
function splitProfileUpdate(body = {}) {
  const instant = {};
  if (typeof body.is_online === "boolean") instant.is_online = body.is_online;
  if (body.working_hours && typeof body.working_hours === "object") {
    instant.working_hours = {
      enabled: Boolean(body.working_hours.enabled),
      start: str(body.working_hours.start, 10) || "09:00",
      end: str(body.working_hours.end, 10) || "22:00",
    };
  }
  if (body.weekly_slots && typeof body.weekly_slots === "object" && !Array.isArray(body.weekly_slots)) {
    instant.weekly_slots = normalizeWeeklySlots(body.weekly_slots);
  }
  const fee = parseInt(body.consultation_fee, 10);
  if (Number.isFinite(fee) && fee >= 100 && fee <= 100000) instant.consultation_fee = fee;

  const review = {};
  for (const field of REVIEW_FIELDS) {
    const v = normaliseReviewField(field, body[field]);
    if (v !== undefined) review[field] = v;
  }
  return { instant, review };
}

const outside = (n, [min, max]) => !Number.isFinite(n) || n < min || n > max;

// Checks the fields a profile update sends, before anything is saved, so the
// astrologer gets a clear message instead of a field being silently skipped.
// Only fields present in the body are checked: the slots screen sends only
// `weekly_slots`. Returns the first problem, or null.
function profileUpdateError(body = {}) {
  const has = (k) => Object.prototype.hasOwnProperty.call(body, k) && body[k] !== undefined;
  const len = (k) => String(body[k] ?? "").trim().length;

  if (has("full_name") && outside(len("full_name"), LIMITS.name)) {
    return `Your display name must be ${LIMITS.name[0]} to ${LIMITS.name[1]} characters.`;
  }
  if (has("title") && outside(len("title"), LIMITS.title)) {
    return `Your title must be ${LIMITS.title[0]} to ${LIMITS.title[1]} characters, e.g. "Vedic Astrologer".`;
  }
  if (has("bio")) {
    const bio = String(body.bio ?? "").trim();
    const n = bio === "PENDING_WIZARD_COMPLETION" ? 0 : bio.length;
    if (n < LIMITS.bio[0]) return `Please write a bio of at least ${LIMITS.bio[0]} characters. Customers read it before booking.`;
    if (n > LIMITS.bio[1]) return `Your bio can be up to ${LIMITS.bio[1].toLocaleString("en-IN")} characters.`;
  }
  if (has("experience_years")) {
    const n = Number(String(body.experience_years).trim());
    if (String(body.experience_years).trim() === "" || !Number.isInteger(n) || outside(n, LIMITS.experience)) {
      return `Experience must be a whole number of years from ${LIMITS.experience[0]} to ${LIMITS.experience[1]}.`;
    }
  }
  if (has("consultation_fee")) {
    const n = Number(body.consultation_fee);
    if (!Number.isInteger(n) || outside(n, LIMITS.fee)) return "Your fee must be between ₹100 and ₹1,00,000 per 30-minute slot.";
  }
  for (const [k, what] of [["specialties", "method you practise"], ["topics", "topic you help with"], ["languages", "language"]]) {
    if (has(k) && !(list(body[k]) || []).length) return `Please select at least one ${what}.`;
  }
  if (has("weekly_slots") && weeklySlotCount(body.weekly_slots) === 0) {
    return "Mark at least one slot a week. Customers can only find and book you when you have open slots.";
  }
  return null;
}

function sameValue(field, a, b) {
  if (LIST_FIELDS.has(field)) {
    const norm = (x) => (Array.isArray(x) ? [...x].map(String).sort().join("\u0000") : "");
    return norm(a) === norm(b);
  }
  if (field === "experience_years") return Number(a) === Number(b);
  return String(a ?? "").trim() === String(b ?? "").trim();
}

// Stores a photo (data URL) as a file in the astrologer-photos bucket and
// returns its link. Links are returned unchanged.
let storageModule;
async function storeAstrologerPhoto(value, client = supabase) {
  if (!storageModule) {
    storageModule = import(pathToFileURL(path.join(__dirname, "../../admin/server/services/imageStorage.js")).href);
  }
  const { storeImage, ASTROLOGER_PHOTO_BUCKET } = await storageModule;
  return storeImage(value, client, { bucket: ASTROLOGER_PHOTO_BUCKET, folder: "profiles" });
}

// Records review changes that differ from the live profile. A newer change
// replaces an older pending one for the same field; changing a field back to
// its live value withdraws the pending change. Returns the pending changes.
async function submitReviewChanges(astrologerId, live, review) {
  const { data: pendingRows, error: pErr } = await supabase
    .from("astrologer_profile_changes")
    .select("id, field, new_value")
    .eq("astrologer_id", astrologerId)
    .eq("status", "PENDING");
  if (pErr) throw new Error("Could not read pending changes: " + pErr.message);
  const pending = new Map((pendingRows || []).map((r) => [r.field, r]));

  for (const [field, value] of Object.entries(review)) {
    const open = pending.get(field);
    if (sameValue(field, value, live?.[field])) {
      if (open) {
        await supabase.from("astrologer_profile_changes")
          .update({ status: "REPLACED", reviewed_at: new Date().toISOString(), reviewed_by: "astrologer" })
          .eq("id", open.id).eq("status", "PENDING");
      }
      continue;
    }
    if (open && sameValue(field, value, open.new_value)) continue; // already waiting
    if (open) {
      await supabase.from("astrologer_profile_changes")
        .update({ status: "REPLACED", reviewed_at: new Date().toISOString(), reviewed_by: "astrologer" })
        .eq("id", open.id).eq("status", "PENDING");
    }
    const { error } = await supabase.from("astrologer_profile_changes").insert({
      astrologer_id: astrologerId,
      field,
      old_value: live?.[field] ?? null,
      new_value: value,
      status: "PENDING",
    });
    if (error) throw new Error("Could not save the change for review: " + error.message);
  }
  return listOwnChanges(astrologerId);
}

// What the astrologer's own dashboard shows: changes waiting for review and
// those rejected in the last 30 days, newest first.
async function listOwnChanges(astrologerId) {
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  const { data, error } = await supabase
    .from("astrologer_profile_changes")
    .select("id, field, new_value, status, reason, created_at, reviewed_at")
    .eq("astrologer_id", astrologerId)
    .in("status", ["PENDING", "REJECTED"]);
  if (error) throw new Error("Could not read profile changes: " + error.message);
  return (data || [])
    .filter((c) => c.status === "PENDING" || (c.reviewed_at && c.reviewed_at >= since))
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

// Whether customers see this astrologer, and if not, what is missing, in the
// order the astrologer can act on it: "approval", "blocked", "bio", "slots".
// `astro` needs status, bio and weekly_slots.
function listingStatus(astro, applicationStatus) {
  if (!astro) return { live: false, missing: ["approval"] };
  const missing = [];
  if (!LIVE_APPLICATION_STATUSES.has(String(applicationStatus || "").toUpperCase())) missing.push("approval");
  if (HIDDEN_ACCOUNT_STATUSES.has(String(astro.status || "").toUpperCase())) missing.push("blocked");
  if (!hasBio(astro)) missing.push("bio");
  if (weeklySlotCount(astro.weekly_slots) === 0) missing.push("slots");
  return { live: missing.length === 0, missing };
}

// Whether customers may see and book this astrologer.
function isListable(astro, applicationStatus) {
  return listingStatus(astro, applicationStatus).live;
}

// Application status per astrologer id, for the ids given.
async function applicationStatuses(ids) {
  if (!ids.length) return new Map();
  const { data, error } = await supabase
    .from("astrologer_applications").select("id, status").in("id", ids);
  if (error) throw new Error("Could not read applications: " + error.message);
  return new Map((data || []).map((a) => [a.id, a.status]));
}

module.exports = {
  REVIEW_FIELDS,
  LIVE_APPLICATION_STATUSES,
  LIMITS,
  normalizeWeeklySlots,
  weeklySlotCount,
  listingStatus,
  profileUpdateError,
  normaliseReviewField,
  splitProfileUpdate,
  sameValue,
  storeAstrologerPhoto,
  submitReviewChanges,
  listOwnChanges,
  isListable,
  applicationStatuses,
};
