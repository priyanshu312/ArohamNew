import { createRequire } from "node:module";
import { supabase } from "../config/supabase.js";

// The decision emails live with the other emails in the backend (CommonJS).
const require = createRequire(import.meta.url);
const { sendApplicationDecisionEmail } = require("../../../backend/services/applicationEmails.js");
const { listingStatus } = require("../../../backend/services/astrologerProfile.js");

/**
 * In-Memory & Supabase dual storage fallback for Onboarding Applications
 */
let memoryApplications = [
  {
    id: "app-demo-001",
    application_number: "ASTRO-2026-0001",
    user_id: "user-101",
    full_name: "Acharya Devrat Sharma",
    display_name: "Acharya Devrat",
    email: "devrat.sharma@example.com",
    mobile: "+919876543210",
    gender: "MALE",
    date_of_birth: "1988-06-15",
    city: "Varanasi",
    state: "Uttar Pradesh",
    country: "India",
    years_experience: 12,
    primary_expertise: ["Vedic Kundali", "Prashna Shastra", "Vastu"],
    secondary_expertise: ["Numerology", "Gemstones"],
    languages: ["Hindi", "Sanskrit", "English"],
    price_per_min: 25.00,
    daily_availability_hours: 6,
    highest_degree: "Jyotish Acharya",
    institution_name: "Banaras Hindu University (BHU)",
    year_of_passing: 2012,
    learned_from: "Traditional Parampara & BHU Faculty",
    background_description: "Over 12 years of sacred Vedic practice. Specialized in marriage prediction, career transit analysis, and temple-energized remedies.",
    govt_id_type: "AADHAAR",
    aadhaar_number: "9999-8888-7777",
    pan_number: "ABCDE1234F",
    bank_account_holder_name: "Devrat Sharma",
    bank_account_number: "123456789012",
    bank_ifsc: "SBIN0001234",
    bank_name: "State Bank of India",
    profile_picture_url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80&fm=webp",
    intro_video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    bio: "Certified Jyotish Acharya guiding seekers with accurate Prashna readings and authentic Vedic remedies.",
    status: "SUBMITTED",
    is_live: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

let memoryDocuments = [
  {
    id: "doc-1",
    application_id: "app-demo-001",
    document_type: "DEGREE_CERTIFICATE",
    file_name: "BHU_Jyotish_Degree.pdf",
    file_path: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?fm=webp&q=80",
    file_size: 1048576,
    mime_type: "application/pdf",
    status: "PENDING",
    review_notes: "",
    created_at: new Date().toISOString()
  },
  {
    id: "doc-2",
    application_id: "app-demo-001",
    document_type: "GOVT_ID_FRONT",
    file_name: "Aadhaar_Card_Front.pdf",
    file_path: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?fm=webp&q=80",
    file_size: 524288,
    mime_type: "image/jpeg",
    status: "PENDING",
    review_notes: "",
    created_at: new Date().toISOString()
  }
];

let memoryInterviews = [];
let memoryNotes = [];
let memoryHistory = [
  {
    id: "hist-1",
    application_id: "app-demo-001",
    from_status: "DRAFT",
    to_status: "SUBMITTED",
    performed_by: "Candidate",
    reason: "Initial submission of onboarding application wizard",
    created_at: new Date().toISOString()
  }
];

// Applications with what customers see now: the live photo (it can differ
// from the photo sent with the application once a change is approved), the
// account status, and whether the astrologer is listed and if not, why.
export async function getApplications() {
  try {
    const { data, error } = await supabase.from("astrologer_applications").select("*").order("created_at", { ascending: false });
    if (!error && data && data.length > 0) {
      const ids = data.map(a => a.astrologer_id || a.id);
      const { data: astros } = await supabase
        .from("astrologers").select("id, avatar_url, status, bio, weekly_slots").in("id", ids);
      const live = new Map((astros || []).map(a => [a.id, a]));
      return data.map(app => {
        const astro = live.get(app.astrologer_id || app.id) || null;
        const listing = listingStatus(astro, app.status);
        return {
          ...app,
          live_avatar_url: astro?.avatar_url || null,
          live_status: astro?.status || null,
          listed: listing.live,
          missing: listing.missing,
        };
      });
    }
  } catch (e) {}
  return memoryApplications;
}

export async function getApplicationById(id) {
  let app = null;
  let docs = [];
  let interviews = [];
  let notes = [];
  let history = [];

  try {
    const { data: dbApp } = await supabase.from("astrologer_applications").select("*").eq("id", id).maybeSingle();
    if (dbApp) {
      app = dbApp;
      const { data: dbDocs } = await supabase.from("astrologer_documents").select("*").eq("application_id", id);
      const { data: dbInterviews } = await supabase.from("astrologer_interviews").select("*").eq("application_id", id);
      const { data: dbNotes } = await supabase.from("astrologer_notes").select("*").eq("application_id", id);
      const { data: dbHist } = await supabase.from("astrologer_history").select("*").eq("application_id", id);

      docs = dbDocs || [];
      interviews = dbInterviews || [];
      notes = dbNotes || [];
      history = dbHist || [];

      // Attach live pricing fields from `astrologers` if a profile row exists.
      try {
        let astroRow = null;
        const { data: byId } = await supabase
          .from("astrologers")
          .select("price_per_min, consultation_fee, is_premium")
          .eq("id", id)
          .maybeSingle();
        if (byId) astroRow = byId;
        else if (dbApp.email) {
          const { data: byEmail } = await supabase
            .from("astrologers")
            .select("price_per_min, consultation_fee, is_premium")
            .ilike("email", dbApp.email)
            .maybeSingle();
          if (byEmail) astroRow = byEmail;
        }
        if (astroRow) {
          app = {
            ...app,
            price_per_min: astroRow.price_per_min ?? app.price_per_min ?? 20,
            consultation_fee: astroRow.consultation_fee ?? app.consultation_fee ?? 500,
            is_premium: !!astroRow.is_premium,
          };
        }
      } catch {}

      return { application: app, documents: docs, interviews, notes, history };
    }
  } catch (e) {}

  app = memoryApplications.find(a => a.id === id);
  if (!app) {
    // If querying by phone or user_id
    app = memoryApplications.find(a => a.mobile === id || a.user_id === id);
  }

  if (app) {
    docs = memoryDocuments.filter(d => d.application_id === app.id);
    interviews = memoryInterviews.filter(i => i.application_id === app.id);
    notes = memoryNotes.filter(n => n.application_id === app.id);
    history = memoryHistory.filter(h => h.application_id === app.id);
    return { application: app, documents: docs, interviews, notes, history };
  }

  return null;
}

// The application as it is now: from the database, or the in-memory demo list.
async function currentApplication(id) {
  try {
    const { data } = await supabase.from("astrologer_applications").select("*").eq("id", id).maybeSingle();
    if (data) return data;
  } catch (e) {}
  return memoryApplications.find(a => a.id === id) || null;
}

// Changes the status and records it in the history. `changed` is false when
// the application already had this status (a double click, or a retry).
async function setApplicationStatus(id, toStatus, reason = "", performedBy = "Admin", extra = {}) {
  const before = await currentApplication(id);
  const fromStatus = before?.status || "UNKNOWN";
  const changed = String(fromStatus).toUpperCase() !== String(toStatus).toUpperCase();
  let row = before;

  try {
    const { data: updatedDb } = await supabase
      .from("astrologer_applications")
      .update({ status: toStatus, updated_at: new Date().toISOString(), ...extra })
      .eq("id", id)
      .select();

    if (updatedDb && updatedDb.length > 0) {
      row = updatedDb[0];
      if (changed) {
        await supabase.from("astrologer_history").insert({
          application_id: id,
          from_status: fromStatus,
          to_status: toStatus,
          performed_by: performedBy,
          reason: reason
        });
      }
    }
  } catch (e) {}

  const mem = memoryApplications.find(a => a.id === id);
  if (mem) {
    mem.status = toStatus;
    mem.updated_at = new Date().toISOString();
  }
  if (changed) {
    memoryHistory.unshift({
      id: `hist-${Date.now()}`,
      application_id: id,
      from_status: fromStatus,
      to_status: toStatus,
      performed_by: performedBy,
      reason: reason,
      created_at: new Date().toISOString()
    });
  }
  return { changed, application: row, fromStatus };
}

// Applies the same patch to the astrologer's live profile, matched by id and,
// for older rows, by email.
async function patchAstrologer(app, patch) {
  if (!app) return;
  if (app.id) await supabase.from("astrologers").update(patch).eq("id", app.astrologer_id || app.id);
  if (app.email) await supabase.from("astrologers").update(patch).ilike("email", app.email);
}

const applicantName = (app) => app?.display_name || app?.full_name || "";

/**
 * Status changes from the review desk. Approving publishes the profile and
 * rejecting needs a reason (see approveApplication / rejectApplication);
 * other statuses (on hold, interview rounds…) only change the status.
 */
export async function updateApplicationStatus(id, toStatus, reason = "", performedBy = "Admin") {
  const status = String(toStatus || "").toUpperCase();
  if (status === "APPROVED" || status === "ACTIVATED") return approveApplication(id, {}, performedBy);
  if (status === "REJECTED") return rejectApplication(id, reason, performedBy);
  const { changed } = await setApplicationStatus(id, status, reason, performedBy);
  return { success: true, status, changed };
}

/**
 * Rejects an application: the astrologer is taken offline and blocked, and
 * gets an email with the reason. The reason is required because they see it.
 */
export async function rejectApplication(id, reason, performedBy = "Admin") {
  const why = String(reason || "").trim().slice(0, 500);
  if (!why) throw new Error("Please give a reason. The astrologer receives it by email.");
  const { changed, application } = await setApplicationStatus(id, "REJECTED", why, performedBy);
  try {
    await patchAstrologer(application || { id }, { status: "BLOCKED", is_online: false });
  } catch (e) {}
  if (changed && application?.email) {
    await sendApplicationDecisionEmail({ decision: "REJECTED", email: application.email, name: applicantName(application), reason: why });
  }
  return { success: true, status: "REJECTED", changed };
}

export async function reviewDocument(appId, docId, status, rejectionReason = "") {
  try {
    await supabase
      .from("astrologer_documents")
      .update({ status, review_notes: rejectionReason, reviewed_at: new Date().toISOString() })
      .eq("id", docId);
  } catch (e) {}

  const doc = memoryDocuments.find(d => d.id === docId);
  if (doc) {
    doc.status = status;
    doc.review_notes = rejectionReason;
    doc.reviewed_at = new Date().toISOString();
  }

  return { success: true, docId, status };
}

export async function addNote(appId, noteText, authorName = "Admin") {
  const newNote = {
    id: `note-${Date.now()}`,
    application_id: appId,
    author_name: authorName,
    note_text: noteText,
    created_at: new Date().toISOString()
  };

  try {
    await supabase.from("astrologer_notes").insert(newNote);
  } catch (e) {}

  memoryNotes.unshift(newNote);
  return { success: true, note: newNote };
}

export async function scheduleInterview(appId, interviewData) {
  const newIv = {
    id: `iv-${Date.now()}`,
    application_id: appId,
    round_number: interviewData.roundNumber || 1,
    round_type: interviewData.roundType || "VIDEO",
    scheduled_date: interviewData.scheduledDate || new Date().toISOString().split("T")[0],
    scheduled_time: interviewData.scheduledTime || "3:00 PM",
    meeting_link: interviewData.meetingLink || "https://meet.google.com/abc-defg-hij",
    interviewer_name: interviewData.interviewerName || "Ishavya Senior Evaluator",
    instructions: interviewData.instructions || "Please join 5 mins before schedule with camera turned on.",
    result: "PENDING",
    created_at: new Date().toISOString()
  };

  try {
    await supabase.from("astrologer_interviews").insert(newIv);
  } catch (e) {}

  memoryInterviews.unshift(newIv);

  // Automatically update status based on round number
  const nextStatus = newIv.round_number === 2 ? "INTERVIEW_ROUND_2" : "INTERVIEW_ROUND_1";
  await updateApplicationStatus(appId, nextStatus, `Interview Round ${newIv.round_number} Scheduled`);

  return { success: true, interview: newIv };
}

export async function evaluateInterview(appId, interviewId, evalData) {
  const updateFields = {
    score_communication: evalData.scoreCommunication,
    score_knowledge: evalData.scoreKnowledge,
    score_confidence: evalData.scoreConfidence,
    score_practical_reading: evalData.scorePracticalReading,
    score_client_handling: evalData.scoreClientHandling,
    result: evalData.result || "PASS",
    evaluator_remarks: evalData.remarks || "",
    evaluated_at: new Date().toISOString()
  };

  try {
    await supabase.from("astrologer_interviews").update(updateFields).eq("id", interviewId);
  } catch (e) {}

  const iv = memoryInterviews.find(i => i.id === interviewId);
  if (iv) {
    Object.assign(iv, updateFields);
  }

  // If passed Round 1, promote to Round 2 or Verification
  if (evalData.result === "PASS") {
    if (iv?.round_number === 1) {
      await updateApplicationStatus(appId, "INTERVIEW_ROUND_2", "Passed Round 1 Evaluation");
    } else if (iv?.round_number === 2) {
      await updateApplicationStatus(appId, "DOCUMENTS_PENDING", "Passed Round 2 Evaluation — Pending Document Verification");
    }
  } else if (evalData.result === "FAIL") {
    await updateApplicationStatus(appId, "REJECTED", `Failed Round ${iv?.round_number || 1} evaluation`);
  }

  return { success: true, interviewId };
}

/**
 * Approves an application in one step: copies what the applicant submitted to
 * the live profile (name, photo, bio, experience, methods, topics, languages),
 * marks the account active, records the approval and emails the astrologer to
 * add weekly slots. Customers see them once they have a bio and at least one
 * weekly slot (backend/services/astrologerProfile.js, listingStatus).
 *
 * Approving an application that is already approved changes nothing, so a
 * second click can't overwrite profile edits approved since.
 */
export async function approveApplication(appId, pricingData = {}, performedBy = "Admin") {
  const app = await currentApplication(appId);
  if (!app) throw new Error("Application not found");
  if (["APPROVED", "ACTIVATED"].includes(String(app.status).toUpperCase())) {
    return { success: true, appId, status: "APPROVED", isLive: true, changed: false };
  }

  // Fee, rating and online status are left alone: the fee was saved on the
  // live profile when the application was submitted. The per-minute price is
  // set only if the admin entered one.
  const profile = {
    id: app.astrologer_id || app.id,
    role: "astrologer",
    status: "ACTIVE",
    full_name: app.display_name || app.full_name,
    ...(app.email ? { email: app.email } : {}),
    ...(app.mobile ? { phone: app.mobile } : {}),
    ...(app.years_experience != null ? { experience_years: app.years_experience } : {}),
    ...(Array.isArray(app.primary_expertise) && app.primary_expertise.length ? { specialties: app.primary_expertise } : {}),
    ...(Array.isArray(app.topics) && app.topics.length ? { topics: app.topics } : {}),
    ...(Array.isArray(app.languages) && app.languages.length ? { languages: app.languages } : {}),
    ...(app.profile_picture_url ? { avatar_url: app.profile_picture_url } : {}),
    ...(app.bio ? { bio: app.bio } : {}),
    ...(Number(pricingData.pricePerMin) > 0 ? { price_per_min: Number(pricingData.pricePerMin) } : {}),
  };
  const { error: syncErr } = await supabase.from("astrologers").upsert(profile);
  if (syncErr) throw new Error("Could not publish the astrologer's profile: " + syncErr.message);

  const { changed, application } = await setApplicationStatus(
    appId, "APPROVED", "Approved and profile published", performedBy, { approved_at: new Date().toISOString() },
  );
  const mem = memoryApplications.find(a => a.id === appId);
  if (mem) {
    mem.is_live = true;
    mem.approved_at = new Date().toISOString();
  }
  const to = application?.email || app.email;
  if (changed && to) {
    await sendApplicationDecisionEmail({ decision: "APPROVED", email: to, name: applicantName(application || app) });
  }
  return { success: true, appId, status: "APPROVED", isLive: true, changed };
}

// Kept for the older "Activate & go live" call: it now does the same as Approve.
export async function activateApplication(appId, pricingData = {}, performedBy = "SuperAdmin") {
  return approveApplication(appId, pricingData, performedBy);
}

export async function submitNewApplication(appPayload) {
  const appNumber = `ASTRO-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
  const newApp = {
    id: appPayload.id || `app-${Date.now()}`,
    application_number: appNumber,
    user_id: appPayload.user_id || `user-${Date.now()}`,
    full_name: appPayload.full_name || "Acharya Applicant",
    display_name: appPayload.display_name || appPayload.full_name,
    email: appPayload.email || "",
    mobile: appPayload.mobile || "",
    gender: appPayload.gender || "MALE",
    date_of_birth: appPayload.date_of_birth || "1990-01-01",
    city: appPayload.city || "",
    state: appPayload.state || "",
    country: appPayload.country || "India",
    years_experience: parseInt(appPayload.years_experience) || 0,
    primary_expertise: Array.isArray(appPayload.primary_expertise) ? appPayload.primary_expertise : [],
    secondary_expertise: Array.isArray(appPayload.secondary_expertise) ? appPayload.secondary_expertise : [],
    languages: Array.isArray(appPayload.languages) ? appPayload.languages : ["Hindi", "English"],
    price_per_min: parseFloat(appPayload.price_per_min) || 20.00,
    consultation_fee: parseInt(appPayload.consultation_fee) || 500,
    daily_availability_hours: parseInt(appPayload.daily_availability_hours) || 4,
    highest_degree: appPayload.highest_degree || "",
    institution_name: appPayload.institution_name || "",
    year_of_passing: parseInt(appPayload.year_of_passing) || 2020,
    learned_from: appPayload.learned_from || "",
    background_description: appPayload.background_description || "",
    govt_id_type: appPayload.govt_id_type || "AADHAAR",
    aadhaar_number: appPayload.aadhaar_number || "",
    pan_number: appPayload.pan_number || "",
    bank_account_holder_name: appPayload.bank_account_holder_name || "",
    bank_account_number: appPayload.bank_account_number || "",
    bank_ifsc: appPayload.bank_ifsc || "",
    bank_name: appPayload.bank_name || "",
    profile_picture_url: appPayload.profile_picture_url || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80&fm=webp",
    intro_video_url: appPayload.intro_video_url || "",
    sample_consultation_url: appPayload.sample_consultation_url || "",
    bio: appPayload.bio || "",
    website_url: appPayload.website_url || "",
    youtube_url: appPayload.youtube_url || "",
    instagram_url: appPayload.instagram_url || "",
    status: "SUBMITTED",
    is_live: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  try {
    await supabase.from("astrologer_applications").insert(newApp);
  } catch (e) {}

  memoryApplications.unshift(newApp);

  const histItem = {
    id: `hist-${Date.now()}`,
    application_id: newApp.id,
    from_status: "DRAFT",
    to_status: "SUBMITTED",
    performed_by: "Candidate",
    reason: "Submitted onboarding application wizard",
    created_at: new Date().toISOString()
  };
  memoryHistory.unshift(histItem);

  return { success: true, application: newApp };
}
