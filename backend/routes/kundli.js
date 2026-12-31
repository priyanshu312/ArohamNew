// Free Kundli PDF. Signed-in users only, one per account (services/kundli/reports.js).
//
//   GET  /api/kundli/status    → { status: "done" | "pending" | null }
//   POST /api/kundli/generate  { name, gender, location, date: DD/MM/YYYY, time: HH:MM, lat?, lon? }
//        lat/lon: the place the person picked, found by their browser (free
//        geocoders refuse Render's servers). Without them the server looks the
//        place up itself.
//                              → the PDF, or JSON { error }:
//        400 bad details or unknown place · 401 not signed in
//        409 already had one (code KUNDLI_USED) or one is being made (KUNDLI_PENDING)
//        502 VedAstro failed · 503 too many being made (Retry-After)
//
// Birth details are sent to VedAstro to calculate the chart and are not stored
// or logged.
const express = require("express");
const moment = require("moment-timezone");

const GENDERS = ["Male", "Female"];
const MAX_NAME = 60;
const MAX_PLACE = 120;

/** → { birth } or { error }. */
function validateBirth(body = {}, now = moment()) {
  const { name, gender = "Male", location, date, time } = body;
  if (!location || !date || !time) {
    return { error: "location, date (DD/MM/YYYY), and time (HH:MM) are required" };
  }
  // Validate ranges, not just presence — "45/13/2000" or "25:99" used to sail
  // past the format check and 502 the whole request (VedAstro / puppeteer hang).
  const d = moment(String(date), "DD/MM/YYYY", true);
  if (!d.isValid()) return { error: "date must be a real calendar date in DD/MM/YYYY" };
  if (d.isAfter(now)) return { error: "date of birth can't be in the future" };
  if (d.year() < 1900) return { error: "date of birth must be on or after 1900" };
  if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(String(time))) {
    return { error: "time must be a 24-hour HH:MM between 00:00 and 23:59" };
  }
  const place = String(location).trim();
  if (!place || place.length > MAX_PLACE) return { error: "place of birth must be a city name" };
  if (!GENDERS.includes(gender)) return { error: "gender must be Male or Female" };
  const cleanName = String(name || "").trim().slice(0, MAX_NAME) || "Devotee";
  const birth = { name: cleanName, gender, location: place, date: String(date), time: String(time) };
  const { lat, lon } = body;
  if (lat !== undefined || lon !== undefined) {
    const la = Number(lat);
    const lo = Number(lon);
    if (!Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180 || (la === 0 && lo === 0)) {
      return { error: "the place of birth's coordinates aren't valid" };
    }
    birth.coords = { lat: la, lon: lo };
  }
  return { birth };
}

function fileNameFor(name) {
  return `Kundli-${name.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;
}

/**
 * Dependencies are injected so the tests can run without Supabase, VedAstro
 * or Chrome.
 */
function createKundliRouter({ db, requireAuth, limiter, fetchChartData, compilePdf, queue, reports, log = console }) {
  const router = express.Router();

  router.get("/status", requireAuth, async (req, res) => {
    try {
      res.json({ status: await reports.reportStatus(db, req.user.id) });
    } catch (e) {
      log.error("[Kundli] status failed:", e.message);
      res.status(500).json({ error: "Couldn't check your Kundli right now. Please try again." });
    }
  });

  router.post("/generate", limiter, requireAuth, async (req, res) => {
    const { birth, error } = validateBirth(req.body);
    if (error) return res.status(400).json({ error });

    const userId = req.user.id;
    let claim;
    try {
      claim = await reports.claimReport(db, userId);
    } catch (e) {
      log.error("[Kundli] claim failed:", e.message);
      return res.status(500).json({ error: "Couldn't start your Kundli right now. Please try again." });
    }
    if (!claim.ok) {
      return claim.reason === "done"
        ? res.status(409).json({ code: "KUNDLI_USED", error: "You've already made your free Kundli. Each account gets one." })
        : res.status(409).json({ code: "KUNDLI_PENDING", error: "Your Kundli is already being made. Please wait a minute." });
    }

    // Listen from the start: if the browser gives up during the render, the
    // connection has already closed by the time the PDF is ready.
    // Whether the response had finished is read at the moment it closes.
    const closed = new Promise((resolve) => res.once("close", () => resolve(res.writableFinished)));
    const started = Date.now();
    let pdf;
    try {
      const { chart, time } = await fetchChartData(birth);
      pdf = await queue.run(() => compilePdf(chart, time, birth.date, birth.name, "", birth.gender));
    } catch (e) {
      await reports.releaseReport(db, userId).catch((err) => log.error("[Kundli] release failed:", err.message));
      if (e.code === "PLACE_NOT_FOUND") return res.status(400).json({ code: e.code, error: e.message });
      if (e.code === "CHART_UNAVAILABLE") return res.status(502).json({ code: e.code, error: e.message });
      if (e.code === "KUNDLI_BUSY") {
        res.setHeader("Retry-After", "30");
        return res.status(503).json({ code: e.code, error: "Lots of people are making their Kundli right now. Please try again in a minute." });
      }
      log.error(`[Kundli] failed for user ${userId} after ${Date.now() - started}ms:`, e.message);
      return res.status(500).json({ error: "Couldn't make your Kundli right now. Please try again." });
    }

    // The report counts as used only once the PDF has gone out. If the
    // browser gave up first (closed the tab, timed out), the claim is dropped
    // so they can try again.
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fileNameFor(birth.name)}"`);
    res.setHeader("Access-Control-Expose-Headers", "Content-Disposition");
    res.send(Buffer.from(pdf));

    if (await closed) {
      log.log(`[Kundli] sent to user ${userId} in ${Date.now() - started}ms`);
      // If this fails they still have the PDF; the claim stays 'pending' and goes stale.
      await reports.completeReport(db, userId).catch((e) => log.error("[Kundli] complete failed:", e.message));
    } else {
      log.log(`[Kundli] user ${userId} left before the PDF was sent`);
      await reports.releaseReport(db, userId).catch((e) => log.error("[Kundli] release failed:", e.message));
    }
  });

  return router;
}

// The real router. Built on first use so the tests can require this file
// without Supabase or Chrome.
let realRouter = null;
function realKundliRouter(req, res, next) {
  if (!realRouter) {
    const { createRenderQueue } = require("../services/kundli/renderQueue");
    realRouter = createKundliRouter({
      db: require("../config/supabase"),
      requireAuth: require("../middleware/auth"),
      limiter: require("../middleware/rateLimit").kundliLimiter,
      fetchChartData: require("../services/kundli/chartData").fetchChartData,
      compilePdf: require("../services/kundli/pdfService").compileAstrologyPdf,
      queue: createRenderQueue({ maxWaiting: 3 }),
      reports: require("../services/kundli/reports"),
    });
  }
  return realRouter(req, res, next);
}

module.exports = realKundliRouter;
module.exports.createKundliRouter = createKundliRouter;
module.exports.validateBirth = validateBirth;
