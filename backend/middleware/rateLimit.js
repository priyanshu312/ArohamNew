// middleware/rateLimit.js — shared express-rate-limit configs.
// Render/Vercel sit behind a proxy, so server.js sets `trust proxy` and these
// limiters key on the real client IP. Every limiter returns JSON (never HTML)
// and is a no-op in the test env so unit tests aren't throttled.
const rateLimit = require("express-rate-limit");

const isTest = process.env.NODE_ENV === "test";

function make({ windowMs, max, message, keyGenerator }) {
  return rateLimit({
    windowMs,
    max: isTest ? 0 : max, // max:0 disables limiting entirely under `node --test`
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => isTest,
    ...(keyGenerator ? { keyGenerator, validate: false } : {}),
    handler: (req, res) =>
      res.status(429).json({ error: message || "Too many requests. Please slow down and try again shortly." }),
  });
}

// OTP send: keyed by IP + target (email or phone) so users on shared Wi-Fi/CGNAT
// don't block each other, and email + phone OTPs have separate quotas.
// 5 sends / 15 min per IP+target.
const otpSendLimiter = make({
  windowMs: 15 * 60 * 1000,
  max: 7,
  keyGenerator: (req) => {
    const target = String(req.body?.email || req.body?.phone || "").trim().toLowerCase();
    return `${req.ip}:${target}`;
  },
  message: "Too many OTP requests. Wait a few minutes before requesting another code.",
});

// OTP verify: no SMS cost, but throttle brute-forcing the 6-digit code.
// 12 attempts / 15 min / IP.
const otpVerifyLimiter = make({
  windowMs: 15 * 60 * 1000,
  max: 12,
  message: "Too many attempts. Wait a few minutes before trying again.",
});

// Chat: burns LLM quota. 20 / 5 min / IP.
const chatLimiter = make({
  windowMs: 5 * 60 * 1000,
  max: 20,
  message: "You're sending messages too quickly. Please wait a moment.",
});

// Kundli PDF: heavy (headless Chrome). 10 / 10 min / IP.
const kundliLimiter = make({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: "Too many chart requests. Please wait a few minutes.",
});

// Public order tracking: needs order number + matching email/phone, but throttle
// guessing anyway. 20 / 15 min / IP.
const trackLimiter = make({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Too many tracking attempts. Please wait a few minutes.",
});

// Newsletter sign-ups: 10 / 15 min / IP.
const subscribeLimiter = make({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many sign-up attempts. Please wait a few minutes.",
});

// Everything else under /api — a generous ceiling to blunt scrapers/floods
// without affecting normal browsing. 300 / 5 min / IP.
const apiLimiter = make({
  windowMs: 5 * 60 * 1000,
  max: 300,
  message: "Too many requests. Please slow down.",
});

module.exports = { otpSendLimiter, otpVerifyLimiter, chatLimiter, kundliLimiter, trackLimiter, subscribeLimiter, apiLimiter };
