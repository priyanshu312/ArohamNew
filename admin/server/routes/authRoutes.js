import express from "express";
import { createRequire } from "module";
import { loginAdmin, registerAdmin, signupAllowed } from "../services/authService.js";
import { sendOtp } from "../services/otpService.js";
import { requireAdminAuth } from "../middleware/adminAuth.js";

const require = createRequire(import.meta.url);
const { otpSendLimiter, otpVerifyLimiter } = require("../../../backend/middleware/rateLimit.js");

const router = express.Router();
const status = (err) => err.status || 400;

// POST /api/admin/auth/send-otp
// Only for sign-up, so it needs the invite code first: otherwise anyone could
// make the server send paid SMS to any number.
router.post("/send-otp", otpSendLimiter, async (req, res) => {
  try {
    const { mobileNumber, signupCode, inviteCode } = req.body || {};
    signupAllowed(signupCode || inviteCode);
    const result = await sendOtp(mobileNumber);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(status(err)).json({ error: err.message });
  }
});

// POST /api/admin/auth/login  { mobileNumber, password }  (mpin still accepted)
router.post("/login", otpVerifyLimiter, async (req, res) => {
  try {
    const { mobileNumber } = req.body || {};
    const password = req.body?.password ?? req.body?.mpin;
    const result = await loginAdmin(mobileNumber, password, req.ip);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(status(err)).json({ error: err.message });
  }
});

// POST /api/admin/auth/register
router.post("/register", otpVerifyLimiter, async (req, res) => {
  try {
    const result = await registerAdmin(req.body || {});
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(status(err)).json({ error: err.message });
  }
});

// GET /api/admin/auth/me
router.get("/me", requireAdminAuth, (req, res) => {
  res.json({ success: true, admin: req.admin });
});

export default router;
