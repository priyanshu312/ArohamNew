// routes/subscribers.js: POST /api/subscribers { email } from the footer form.
const router = require("express").Router();
const supabase = require("../config/supabase");
const { subscribeLimiter } = require("../middleware/rateLimit");
const { normaliseEmail, addSubscriber } = require("../services/subscriberService");

router.post("/", subscribeLimiter, async (req, res) => {
  const email = normaliseEmail(req.body?.email);
  if (!email) return res.status(400).json({ error: "Please enter a valid email address." });
  try {
    await addSubscriber(supabase, email);
    res.json({ success: true });
  } catch (err) {
    console.error("[subscribers] save failed:", err?.message || err);
    res.status(500).json({ error: "We couldn't save your email. Please try again." });
  }
});

module.exports = router;
