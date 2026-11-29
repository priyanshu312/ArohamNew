import express from "express";
import {
  getApplications,
  getApplicationById,
  updateApplicationStatus,
  reviewDocument,
  addNote,
  scheduleInterview,
  evaluateInterview,
  activateApplication,
  submitNewApplication
} from "../services/onboardingService.js";
import { requireAdminAuth } from "../middleware/adminAuth.js";

const router = express.Router();

// Two of these are used by the website itself: an astrologer submits an
// application (POST /applications) and then watches its progress
// (GET /applications/:id). Everything else is the review desk and needs a
// signed-in admin — it used to be open to anyone who knew the address.

// GET /api/admin/onboarding/applications
router.get("/applications", requireAdminAuth, async (req, res) => {
  try {
    const applications = await getApplications();
    res.json({ success: true, applications });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/onboarding/applications (Candidate Submit)
router.post("/applications", async (req, res) => {
  try {
    const result = await submitNewApplication(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/admin/onboarding/applications/:id
router.get("/applications/:id", async (req, res) => {
  try {
    const data = await getApplicationById(req.params.id);
    if (!data) return res.status(404).json({ error: "Application dossier not found" });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/admin/onboarding/applications/:id/status
router.patch("/applications/:id/status", requireAdminAuth, async (req, res) => {
  try {
    const { toStatus, reason } = req.body;
    const result = await updateApplicationStatus(req.params.id, toStatus, reason);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/admin/onboarding/applications/:id/documents/:docId/review
router.post("/applications/:id/documents/:docId/review", requireAdminAuth, async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    const result = await reviewDocument(req.params.id, req.params.docId, status, rejectionReason);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/admin/onboarding/applications/:id/notes
router.post("/applications/:id/notes", requireAdminAuth, async (req, res) => {
  try {
    const { note, authorName } = req.body;
    const result = await addNote(req.params.id, note, authorName);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/admin/onboarding/applications/:id/interviews
router.post("/applications/:id/interviews", requireAdminAuth, async (req, res) => {
  try {
    const result = await scheduleInterview(req.params.id, req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/admin/onboarding/applications/:id/interviews/:interviewId
router.patch("/applications/:id/interviews/:interviewId", requireAdminAuth, async (req, res) => {
  try {
    const result = await evaluateInterview(req.params.id, req.params.interviewId, req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/admin/onboarding/applications/:id/activate
router.post("/applications/:id/activate", requireAdminAuth, async (req, res) => {
  try {
    const result = await activateApplication(req.params.id, req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
