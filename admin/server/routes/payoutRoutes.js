import express from "express";
import { requireAdminAuth } from "../middleware/adminAuth.js";
import { listPayouts, recordPayout } from "../services/payoutService.js";

const router = express.Router();

// GET /api/admin/payouts — what each astrologer is owed up to Monday 00:00 IST,
// with bank details, plus the latest payouts.
router.get("/", requireAdminAuth, async (req, res) => {
  try {
    res.json({ success: true, ...(await listPayouts()) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/payouts — record a bank transfer.
// body: { astrologerId, utr, transactionIds, commissionIds }
router.post("/", requireAdminAuth, async (req, res) => {
  try {
    res.json({ success: true, payout: await recordPayout(req.body || {}, req.admin) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
