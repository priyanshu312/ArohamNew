// Astrologer onboarding, as seen by the applicant.
//
// The website's partner wizard submits here and its status screen polls here.
// Both used to write/read `astrologer_applications` straight from the browser,
// which needed public read + write on a table that holds Aadhaar, PAN and bank
// account numbers. That access is gone: the applicant proves who they are with
// their astrologer session token and only ever sees their own application,
// with the identity and bank numbers masked. The review desk (admin portal)
// reads the same table with the service role.
//
// Mounted at /api/admin/onboarding because that is the path the website
// already calls (VITE_ADMIN_API_URL points at this backend in production).
const router = require("express").Router();
const supabase = require("../config/supabase");
const requireAuth = require("../middleware/auth");
const {
  splitProfileUpdate, storeAstrologerPhoto, submitReviewChanges, listOwnChanges, REVIEW_FIELDS,
  profileUpdateError, listingStatus,
} = require("../services/astrologerProfile");

// Version of the Astrologer Partner Agreement (/astrologer-terms) that new
// applicants accept. Change it whenever the agreement text changes.
const PARTNER_AGREEMENT_VERSION = "2026-12";

const LIVE_STATUSES = new Set(["APPROVED", "ACTIVATED"]);
// The bio customers read. astrologer_applications.bio has CHECK (<= 1000).
const APPLICATION_BIO = [150, 1000];
// What the dashboard needs to show the fee, slots and "are customers seeing me".
const PROFILE_COLUMNS = ["id", ...REVIEW_FIELDS, "consultation_fee", "weekly_slots", "is_online", "status"].join(", ");
// Once a reviewer has touched an application, a resubmit must not wipe it.
const EDITABLE_STATUSES = new Set(["DRAFT", "SUBMITTED", "NEED_MORE_DOCUMENTS"]);
const LEARNED_FROM = new Set(["FAMILY_TRADITION", "GURU", "INSTITUTE", "UNIVERSITY", "CERTIFICATION", "SELF_LEARNING", "OTHER"]);

const str = (v, max = 2000) => {
  const s = String(v ?? "").trim();
  return s ? s.slice(0, max) : null;
};
const int = (v) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
};
const list = (v) => (Array.isArray(v) ? v.map((x) => str(x, 100)).filter(Boolean).slice(0, 20) : null);
const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? v : null);
const mask = (v) => {
  const s = String(v || "").replace(/\s/g, "");
  return s ? `••••${s.slice(-4)}` : "";
};

function requireAstrologer(req, res, next) {
  if (req.user?.appRole !== "astrologer") {
    return res.status(403).json({ error: "Please sign in to the astrologer portal first." });
  }
  next();
}

// The wizard's field names predate the table; map them onto real columns.
// Anything without a column (degree, requested rate…) goes into `achievements`
// so the reviewer still sees it.
function toRow(id, b) {
  const lineage = str(b.learned_from, 500);
  const education = [
    lineage && `Lineage: ${lineage}`,
    str(b.highest_degree, 200) && `Highest degree: ${str(b.highest_degree, 200)}`,
    str(b.institution_name, 200) && `Institution: ${str(b.institution_name, 200)}`,
    int(b.year_of_passing) && `Year of passing: ${int(b.year_of_passing)}`,
    Number(b.price_per_min) > 0 && `Requested rate: ₹${Number(b.price_per_min)}/min`,
    Number(b.consultation_fee) > 0 && `Requested slot rate: ₹${Number(b.consultation_fee)}/30 min`,
    str(b.bank_name, 100) && `Bank: ${str(b.bank_name, 100)}`,
    str(b.sample_consultation_url, 500) && `Sample consultation: ${str(b.sample_consultation_url, 500)}`,
  ].filter(Boolean).join("\n");

  return {
    // id doubles as the astrologers.id. user_id is left empty: it references
    // auth.users, and astrologers have no Supabase auth account.
    id,
    astrologer_id: id,
    full_name: str(b.full_name, 200),
    display_name: str(b.display_name, 200) || str(b.full_name, 200),
    email: str(b.email, 200),
    mobile: str(b.mobile, 20),
    gender: str(b.gender, 20),
    dob: date(b.date_of_birth),
    address: { city: str(b.city, 100), state: str(b.state, 100), country: str(b.country, 100) || "India" },
    years_experience: int(b.years_experience),
    primary_expertise: list(b.primary_expertise),
    secondary_skills: list(b.secondary_expertise),
    languages: list(b.languages),
    topics: list(b.topics),
    daily_available_hours: int(b.daily_availability_hours),
    // The column only takes a category (GURU, INSTITUTE, …) and the wizard
    // asks in free text, which lives in `achievements` above.
    learned_from: LEARNED_FROM.has(String(b.learned_from || "").toUpperCase())
      ? String(b.learned_from).toUpperCase()
      : lineage ? "OTHER" : null,
    background_description: str(b.background_description),
    aadhaar_number: str(b.aadhaar_number, 20),
    pan_number: str(b.pan_number, 20),
    bank_account_holder_name: str(b.bank_account_holder_name, 200),
    bank_account_number: str(b.bank_account_number, 30),
    bank_ifsc: str(b.bank_ifsc, 20),
    profile_picture_url: str(b.profile_picture_url, 200000),
    intro_video_url: str(b.intro_video_url, 1000),
    bio: str(b.bio, 1000), // CHECK (char_length(bio) <= 1000)
    achievements: education || null,
    social_website: str(b.website_url, 500),
    social_youtube: str(b.youtube_url, 500),
    social_instagram: str(b.instagram_url, 500),
    agreement_terms_accepted: true,
    agreement_platform_accepted: true,
    agreement_commission_accepted: true,
    agreement_version: PARTNER_AGREEMENT_VERSION,
    agreement_accepted_at: new Date().toISOString(),
    status: "SUBMITTED",
    submitted_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

// What the applicant's own screens get back: no full ID or bank numbers, and
// `is_live` derived from the status (the website gates the dashboard on it).
function forApplicant(app) {
  return {
    ...app,
    aadhaar_number: mask(app.aadhaar_number),
    pan_number: mask(app.pan_number),
    bank_account_number: mask(app.bank_account_number),
    is_live: LIVE_STATUSES.has(String(app.status).toUpperCase()),
  };
}

// POST /api/admin/onboarding/applications — submit (or resubmit) the wizard.
router.post("/applications", requireAuth, requireAstrologer, async (req, res) => {
  const id = req.user.id;
  try {
    const { data: astro } = await supabase
      .from("astrologers").select("phone").eq("id", id).maybeSingle();
    const verifiedDigits = String(astro?.phone || "").replace(/\D/g, "").slice(-10);
    const submittedDigits = String(req.body?.mobile || "").replace(/\D/g, "").slice(-10);
    if (!verifiedDigits || (submittedDigits && submittedDigits !== verifiedDigits)) {
      return res.status(400).json({ error: "Please verify your mobile number with OTP before submitting." });
    }

    const { data: existing } = await supabase
      .from("astrologer_applications").select("*").eq("id", id).maybeSingle();
    if (existing && !EDITABLE_STATUSES.has(String(existing.status).toUpperCase())) {
      return res.json({ success: true, application: forApplicant(existing) });
    }

    if (req.body?.partner_agreement_accepted !== true) {
      return res.status(400).json({ error: "Please read and accept the Astrologer Partner Agreement." });
    }
    const bioLength = String(req.body?.bio ?? "").trim().length;
    if (bioLength < APPLICATION_BIO[0] || bioLength > APPLICATION_BIO[1]) {
      return res.status(400).json({
        error: `Please write a bio of ${APPLICATION_BIO[0]} to ${APPLICATION_BIO[1]} characters. Customers read it before booking.`,
      });
    }
    const row = toRow(id, req.body || {});
    row.mobile = verifiedDigits;
    if (!row.full_name) return res.status(400).json({ error: "Please enter your full name." });
    if (!row.profile_picture_url) return res.status(400).json({ error: "Please upload a profile photo." });
    try {
      row.profile_picture_url = await storeAstrologerPhoto(row.profile_picture_url);
    } catch (e) {
      return res.status(400).json({ error: e.message || "Could not save your photo. Please try another one." });
    }
    row.application_number = existing?.application_number
      || `ASTRO-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
    if (!existing) row.created_at = new Date().toISOString();

    const { data: saved, error } = await supabase
      .from("astrologer_applications").upsert(row).select().single();
    if (error) throw error;

    const astroUpdates = {};
    const requestedPrice = Number(req.body?.price_per_min);
    if (Number.isFinite(requestedPrice) && requestedPrice >= 5 && requestedPrice <= 500) {
      astroUpdates.price_per_min = requestedPrice;
    }
    const requestedSlotFee = int(req.body?.consultation_fee);
    if (requestedSlotFee !== null && requestedSlotFee >= 100 && requestedSlotFee <= 100000) {
      astroUpdates.consultation_fee = requestedSlotFee;
    }
    if (row.profile_picture_url) {
      astroUpdates.avatar_url = row.profile_picture_url;
    }
    if (row.years_experience !== null && row.years_experience >= 0) {
      astroUpdates.experience_years = row.years_experience;
    }
    if (Array.isArray(row.primary_expertise) && row.primary_expertise.length > 0) {
      astroUpdates.specialties = row.primary_expertise;
      astroUpdates.title = `${row.primary_expertise.slice(0, 2).join(" & ")} Specialist`;
    }
    if (Array.isArray(row.languages) && row.languages.length > 0) {
      astroUpdates.languages = row.languages;
    }
    if (Array.isArray(row.topics) && row.topics.length > 0) {
      astroUpdates.topics = row.topics;
    }
    if (row.display_name || row.full_name) {
      astroUpdates.full_name = row.display_name || row.full_name;
    }
    if (row.email) {
      astroUpdates.email = row.email;
    }
    if (Object.keys(astroUpdates).length > 0) {
      // A failure here used to be ignored, which silently replaced the fee the
      // astrologer asked for with the ₹500 default. The application is saved
      // and still editable, so submitting again retries this.
      const { error: astroErr } = await supabase.from("astrologers").update(astroUpdates).eq("id", id);
      if (astroErr) throw new Error("Could not save the profile details: " + astroErr.message);
    }

    res.json({ success: true, application: forApplicant(saved) });
  } catch (e) {
    console.error("[onboarding] submit failed:", e.message);
    res.status(500).json({ error: "Could not submit your application. Please try again." });
  }
});

// GET /api/admin/onboarding/applications/:id — the applicant's own progress.
router.get("/applications/:id", requireAuth, requireAstrologer, async (req, res) => {
  if (req.params.id !== req.user.id) return res.status(404).json({ error: "Application not found" });
  try {
    const { data: app, error } = await supabase
      .from("astrologer_applications").select("*").eq("id", req.user.id).maybeSingle();
    if (error) throw error;
    if (!app) return res.status(404).json({ error: "Application not found" });

    const [{ data: interviews }, { data: docs }] = await Promise.all([
      supabase.from("astrologer_interviews")
        .select("id, round_number, round_type, scheduled_date, scheduled_time, meeting_link, interviewer_name, instructions, result, evaluated_at")
        .eq("application_id", app.id).order("round_number", { ascending: true }),
      // No file paths: those point at the ID scans themselves.
      supabase.from("astrologer_documents")
        .select("id, document_type, file_name, status, rejection_reason, uploaded_at")
        .eq("application_id", app.id),
    ]);
    res.json({ application: forApplicant(app), interviews: interviews || [], documents: docs || [] });
  } catch (e) {
    console.error("[onboarding] status failed:", e.message);
    res.status(500).json({ error: "Could not load your application." });
  }
});

// Whether customers can see this astrologer now, and what is missing
// ("approval", "blocked", "bio", "slots"), for the dashboard's checklist.
async function ownListing(id, astrologer) {
  const { data: app } = await supabase
    .from("astrologer_applications").select("status").eq("id", id).maybeSingle();
  return listingStatus(astrologer, app?.status);
}

// PUT /api/admin/onboarding/profile — the astrologer edits their profile.
// Fee, slots, working hours and online status change now. Photo, name, bio,
// title, experience, methods, topics and languages wait for an admin (see
// services/astrologerProfile.js); the response lists what is waiting.
router.put("/profile", requireAuth, requireAstrologer, async (req, res) => {
  const id = req.user.id;
  const invalid = profileUpdateError(req.body || {});
  if (invalid) return res.status(400).json({ error: invalid });
  const { instant, review } = splitProfileUpdate(req.body || {});

  try {
    if (review.avatar_url) {
      try {
        review.avatar_url = await storeAstrologerPhoto(review.avatar_url);
      } catch (e) {
        return res.status(400).json({ error: e.message || "Could not save your photo. Please try another one." });
      }
    }

    // The whole profile, not only the reviewed fields: the dashboard shows the
    // fee from this answer, and used to blank it when the fee wasn't here.
    const { data: live, error: liveErr } = await supabase
      .from("astrologers").select(PROFILE_COLUMNS).eq("id", id).maybeSingle();
    if (liveErr) throw liveErr;

    let astrologer = live;
    if (Object.keys(instant).length > 0) {
      let { data, error } = await supabase
        .from("astrologers").update(instant).eq("id", id).select(PROFILE_COLUMNS).maybeSingle();
      if (error && instant.working_hours) {
        const { working_hours: _wh, ...withoutWh } = instant;
        ({ data, error } = await supabase
          .from("astrologers").update(withoutWh).eq("id", id).select(PROFILE_COLUMNS).maybeSingle());
      }
      if (error) throw error;
      if (data) astrologer = data;
    }

    const pending = await submitReviewChanges(id, live || {}, review);
    res.json({ success: true, astrologer, pending, listing: await ownListing(id, astrologer) });
  } catch (e) {
    console.error("[astrologer profile] update failed:", e.message);
    res.status(500).json({ error: "Could not save profile changes. Please try again." });
  }
});

// GET /api/admin/onboarding/profile — the astrologer's live profile (what
// customers see) plus their changes waiting for review.
router.get("/profile", requireAuth, requireAstrologer, async (req, res) => {
  try {
    const { data: astrologer, error } = await supabase
      .from("astrologers").select(PROFILE_COLUMNS).eq("id", req.user.id).maybeSingle();
    if (error) throw error;
    const [changes, listing] = await Promise.all([listOwnChanges(req.user.id), ownListing(req.user.id, astrologer)]);
    res.json({ astrologer: astrologer || null, changes, listing });
  } catch (e) {
    console.error("[astrologer profile] read failed:", e.message);
    res.status(500).json({ error: "Could not load your profile." });
  }
});

// GET /api/admin/onboarding/profile/changes — the astrologer's own changes
// waiting for review, and recent rejections with the reason.
router.get("/profile/changes", requireAuth, requireAstrologer, async (req, res) => {
  try {
    res.json({ changes: await listOwnChanges(req.user.id) });
  } catch (e) {
    console.error("[astrologer profile] changes failed:", e.message);
    res.status(500).json({ error: "Could not load your profile changes." });
  }
});

module.exports = router;
