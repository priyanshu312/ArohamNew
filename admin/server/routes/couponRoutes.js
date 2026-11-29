import express from "express";
import { getAllCoupons, createCoupon, updateCoupon, deleteCoupon } from "../services/couponService.js";
import { requireAdminAuth, requireSuperAdmin } from "../middleware/adminAuth.js";

const router = express.Router();

// GET /api/admin/coupons
router.get("/", requireAdminAuth, async (req, res) => {
  try {
    const coupons = await getAllCoupons();
    res.json({ success: true, coupons });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/coupons
router.post("/", requireAdminAuth, async (req, res) => {
  try {
    const coupon = await createCoupon(req.body);
    res.json({ success: true, coupon, message: `Coupon ${coupon.code} is live on the website` });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/admin/coupons/:id
router.patch("/:id", requireAdminAuth, async (req, res) => {
  try {
    const coupon = await updateCoupon(req.params.id, req.body);
    res.json({ success: true, coupon });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/admin/coupons/:id
router.delete("/:id", requireSuperAdmin, async (req, res) => {
  try {
    await deleteCoupon(req.params.id);
    res.json({ success: true, message: "Coupon deleted" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
