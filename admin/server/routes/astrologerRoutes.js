import express from "express";
import { getAllAstrologers, getAstrologerSummary, updateAstrologerStatus, updateAstrologerPremium, deleteAstrologer } from "../services/astrologerService.js";
import { requireAdminAuth, requireSuperAdmin } from "../middleware/adminAuth.js";
import { listProfileChanges, approveProfileChange, rejectProfileChange } from "../services/profileChangeService.js";
import { listContactAttempts } from "../services/contactFlagService.js";

const router = express.Router();

// GET /api/admin/astrologers
router.get("/", requireAdminAuth, async (req, res) => {
  try {
    const astrologers = await getAllAstrologers();
    res.json({ success: true, astrologers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/astrologers/summary — counts for the tab badges.
router.get("/summary", requireAdminAuth, async (req, res) => {
  try {
    res.json({ success: true, summary: await getAstrologerSummary() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/astrologers/profile-changes?status=PENDING
// Astrologers' profile changes waiting for review (or other statuses).
router.get("/profile-changes", requireAdminAuth, async (req, res) => {
  try {
    const status = String(req.query.status || "PENDING").toUpperCase();
    res.json({ success: true, changes: await listProfileChanges(status) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/astrologers/profile-changes/:changeId/approve
router.post("/profile-changes/:changeId/approve", requireAdminAuth, async (req, res) => {
  try {
    res.json({ success: true, change: await approveProfileChange(req.params.changeId, req.admin) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/admin/astrologers/profile-changes/:changeId/reject  body: { reason }
router.post("/profile-changes/:changeId/reject", requireAdminAuth, async (req, res) => {
  try {
    res.json({ success: true, change: await rejectProfileChange(req.params.changeId, req.body?.reason, req.admin) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/admin/astrologers/contact-attempts
// Astrologers' attempts to share phone numbers, emails or social media in
// chats, grouped per astrologer (last 30 days and total).
router.get("/contact-attempts", requireAdminAuth, async (req, res) => {
  try {
    res.json({ success: true, astrologers: await listContactAttempts() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/admin/astrologers/:id/status
router.patch("/:id/status", requireAdminAuth, async (req, res) => {
  try {
    const { status, reason } = req.body || {};
    const astrologer = await updateAstrologerStatus(req.params.id, status, reason, req.admin);
    res.json({ success: true, astrologer, message: `Astrologer status updated to ${status}` });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/admin/astrologers/:id/premium  body: { isPremium: boolean }
router.patch("/:id/premium", requireAdminAuth, async (req, res) => {
  try {
    if (typeof req.body?.isPremium !== "boolean") return res.status(400).json({ error: "isPremium must be true or false" });
    const astrologer = await updateAstrologerPremium(req.params.id, req.body.isPremium);
    res.json({ success: true, astrologer, message: req.body.isPremium ? "Marked as Premium" : "Premium removed" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/admin/astrologers/:id
router.delete("/:id", requireSuperAdmin, async (req, res) => {
  try {
    await deleteAstrologer(req.params.id);
    res.json({ success: true, message: "Astrologer deleted from database successfully" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
