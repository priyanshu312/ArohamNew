import express from "express";
import {
  getApplications,
  getApplicationById,
  updateApplicationStatus,
  reviewDocument,
  addNote,
  scheduleInterview,
  evaluateInterview,
  activateApplication
} from "../services/onboardingService.js";
import { requireAdminAuth } from "../middleware/adminAuth.js";

const router = express.Router();

// The review desk. Every route needs a signed-in admin: applications hold
// Aadhaar, PAN and bank numbers in full. Astrologers submit and read their own
// application through backend/routes/astrologerOnboarding.js instead, which
// checks their login and masks those numbers.

// GET /api/admin/onboarding/applications
router.get("/applications", requireAdminAuth, async (req, res) => {
  try {
    const applications = await getApplications();
    res.json({ success: true, applications });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/onboarding/applications/:id
router.get("/applications/:id", requireAdminAuth, async (req, res) => {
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
    const result = await updateApplicationStatus(req.params.id, toStatus, reason, req.admin?.name || "Admin");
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
    const result = await activateApplication(req.params.id, req.body, req.admin?.name || "Admin");
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
