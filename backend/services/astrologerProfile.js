// An astrologer's public profile and the review step in front of it.
//
// What customers see (photo, name, bio, title, experience, methods, topics,
// languages) changes only after an admin approves it: a change is stored in
// `astrologer_profile_changes` and the live value in `astrologers` stays until
// then. Day-to-day settings (fee, slots, working hours, online status) change
// straight away. Customers only ever see astrologers whose application was
// approved.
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

const str = (v, max) => {
  const s = String(v ?? "").trim();
  return s ? s.slice(0, max) : null;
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
    instant.weekly_slots = body.weekly_slots;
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

// Whether customers may see and book this astrologer.
function isListable(astro, applicationStatus) {
  if (!astro) return false;
  if (HIDDEN_ACCOUNT_STATUSES.has(String(astro.status || "").toUpperCase())) return false;
  return LIVE_APPLICATION_STATUSES.has(String(applicationStatus || "").toUpperCase());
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
  normaliseReviewField,
  splitProfileUpdate,
  sameValue,
  storeAstrologerPhoto,
  submitReviewChanges,
  listOwnChanges,
  isListable,
  applicationStatuses,
};
