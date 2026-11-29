// routes/consult.js — booking paid 30-minute slots with premium astrologers.
// The slot logic and the double-booking guard live in services/slotBookings.js.
const router = require("express").Router();
const requireAuth = require("../middleware/auth");
const supabase = require("../config/supabase");
const { sendToUser } = require("../services/wsHub");
const razorpay = require("../config/razorpay");
const { verifyPaymentSignature } = require("../services/paymentService");
const {
  SLOT_MINUTES, istParts, isOfferedSlot, isBookableTime, listOpenSlots,
  getBookableAstrologer, takenSlotStarts, holdSlot, confirmSlotBooking,
} = require("../services/slotBookings");

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatIst(iso) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
  });
}

const DURATION_PREFIX = "Consultation ended · Duration: ";

function formatDurationSecs(totalSecs) {
  const secs = Math.max(1, Math.round(totalSecs));
  if (secs < 60) return `${secs}s`;
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem ? `${hrs}h ${rem}m` : `${hrs}h`;
}

function formatDurationMs(ms) {
  return formatDurationSecs(Math.max(1, Math.round(ms / 1000)));
}

function parseDurationSecs(text) {
  const raw = String(text || "");
  const body = raw.startsWith(DURATION_PREFIX) ? raw.slice(DURATION_PREFIX.length) : raw;
  const roundPart = body.split("(")[0].trim();
  let total = 0;
  const h = roundPart.match(/(\d+)\s*h/);
  const m = roundPart.match(/(\d+)\s*min/);
  const s = roundPart.match(/(\d+)\s*s/);
  if (h) total += parseInt(h[1], 10) * 3600;
  if (m) total += parseInt(m[1], 10) * 60;
  if (s) total += parseInt(s[1], 10);
  return total;
}

function formatIstWindow(startIso, endIso) {
  const startStr = formatIst(startIso);
  const endStr = new Date(endIso).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit",
  });
  return `${startStr} – ${endStr}`;
}

function mergeBookedWindows(rows) {
  const sorted = [...(rows || [])].sort(
    (a, b) => new Date(a.slot_start).getTime() - new Date(b.slot_start).getTime()
  );
  const windows = [];
  for (const r of sorted) {
    const uid = String(r.user_id);
    const aid = String(r.astrologer_id);
    const sMs = new Date(r.slot_start).getTime();
    const eMs = new Date(r.slot_end).getTime();
    const match = [...windows].reverse().find(
      (w) => w.userId === uid && w.astrologerId === aid && Math.abs(w.endMs - sMs) < 1000
    );
    if (match) {
      match.end = r.slot_end;
      match.endMs = eMs;
      match.label = formatIstWindow(match.start, match.end);
    } else {
      windows.push({
        userId: uid,
        astrologerId: aid,
        start: r.slot_start,
        end: r.slot_end,
        startMs: sMs,
        endMs: eMs,
        label: formatIstWindow(r.slot_start, r.slot_end),
      });
    }
  }
  return windows;
}

function findSlotWindow(windows, userId, astrologerId, atMs) {
  const uid = String(userId);
  const aid = String(astrologerId);
  // Allow 2-minute grace after slot end for rounds ending right at boundary
  return (windows || []).find(
    (w) => w.userId === uid && w.astrologerId === aid && atMs >= w.startMs && atMs <= w.endMs + 120000
  ) || null;
}

// GET /api/consult/astrologers — public directory of active/completed astrologers.
router.get("/astrologers", async (req, res) => {
  try {
    const { data, error } = await supabase.from("astrologers").select("*");
    if (error) throw new Error(error.message);
    const safeList = (data || []).map(({ email, phone, password_hash, ...rest }) => rest);
    res.json({ astrologers: safeList });
  } catch (e) {
    console.error("[Consult] astrologers list failed:", e.message);
    res.status(500).json({ error: "Could not load astrologers" });
  }
});

// ---- Live Consultation Sessions & Messages (service-role backed, bypasses client RLS) ----
// Single lifetime chat thread per (user_id, astrologer_id), like WhatsApp.
async function findOrCreateLifetimeSession({ userId, astrologerId, topic, id, createdAt }) {
  const uid = String(userId);
  const aid = String(astrologerId);
  const { data: existing, error: findErr } = await supabase
    .from("chat_sessions")
    .select("*")
    .eq("user_id", uid)
    .eq("astrologer_id", aid)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (findErr) throw new Error(findErr.message);

  if (existing) {
    const updates = {
      status: "pending",
      topic: topic || existing.topic || "Vedic Kundali & Horoscope",
      ended_at: null,
    };
    let { data: updated, error: upErr } = await supabase
      .from("chat_sessions")
      .update(updates)
      .eq("id", existing.id)
      .select()
      .single();
    if (upErr && "ended_at" in updates) {
      const { ended_at: _ea, ...withoutEndedAt } = updates;
      ({ data: updated, error: upErr } = await supabase
        .from("chat_sessions")
        .update(withoutEndedAt)
        .eq("id", existing.id)
        .select()
        .single());
    }
    if (upErr) throw new Error(upErr.message);
    sendToUser(updated.astrologer_id, "session:new", { session: updated });
    return updated;
  }

  const row = {
    ...(id ? { id } : {}),
    user_id: uid,
    astrologer_id: aid,
    status: "pending",
    topic: topic || "Vedic Kundali & Horoscope",
    created_at: createdAt || new Date().toISOString(),
  };
  const { data: created, error: insErr } = await supabase
    .from("chat_sessions")
    .insert(row)
    .select()
    .single();
  if (insErr) throw new Error(insErr.message);
  sendToUser(created.astrologer_id, "session:new", { session: created });
  return created;
}

router.post("/sessions", requireAuth, async (req, res) => {
  try {
    const b = req.body || {};
    const session = await findOrCreateLifetimeSession({
      userId: req.user.id,
      astrologerId: b.astrologer_id,
      topic: b.topic,
      id: b.id,
      createdAt: b.created_at,
    });
    res.json({ session });
  } catch (e) {
    console.error("[Consult] create session failed:", e.message);
    res.status(500).json({ error: "Could not start consultation session" });
  }
});

router.get("/sessions", requireAuth, async (req, res) => {
  try {
    const me = String(req.user.id);
    const isAstro = req.user.appRole === "astrologer";
    const col = isAstro ? "astrologer_id" : "user_id";
    const { data, error } = await supabase
      .from("chat_sessions")
      .select("*")
      .eq(col, me)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const sessions = data || [];
    if (isAstro && sessions.length > 0) {
      const userIds = [...new Set(sessions.map((s) => s.user_id).filter(Boolean))];
      const sessionIds = sessions.map((s) => s.id).filter(Boolean);
      const [{ data: users }, { data: bookings }, durLogsRes, { data: durMsgs }] = await Promise.all([
        userIds.length
          ? supabase.from("users").select("id, full_name, email").in("id", userIds)
          : Promise.resolve({ data: [] }),
        userIds.length
          ? supabase
              .from("slot_bookings")
              .select("user_id, astrologer_id, slot_start, slot_end")
              .eq("astrologer_id", me)
              .eq("status", "CONFIRMED")
              .in("user_id", userIds)
          : Promise.resolve({ data: [] }),
        sessionIds.length
          ? supabase
              .from("chat_duration_logs")
              .select("session_id, slot_start, slot_end, ended_at, duration_secs")
              .in("session_id", sessionIds)
              .order("ended_at", { ascending: false })
          : Promise.resolve({ data: [] }),
        sessionIds.length
          ? supabase
              .from("chat_messages")
              .select("session_id, text, created_at")
              .in("session_id", sessionIds)
              .ilike("text", `${DURATION_PREFIX}%`)
              .order("created_at", { ascending: false })
          : Promise.resolve({ data: [] }),
      ]);

      const byId = new Map((users || []).map((u) => [String(u.id), u]));
      const windows = mergeBookedWindows(bookings || []);
      const logsAvailable = !durLogsRes?.error && Array.isArray(durLogsRes?.data) && durLogsRes.data.length > 0;

      for (const s of sessions) {
        const u = byId.get(String(s.user_id));
        if (u) {
          s.user_name = u.full_name || u.email?.split("@")[0] || null;
          s.user_email = u.email || null;
        }

        const groups = new Map();
        const addEntry = (slotStart, slotEnd, endedAtMs, secs) => {
          const win = slotStart && slotEnd
            ? { start: slotStart, end: slotEnd, label: formatIstWindow(slotStart, slotEnd) }
            : findSlotWindow(windows, s.user_id, s.astrologer_id, endedAtMs);
          const key = win ? `${win.start}_${win.end}` : `adhoc_${endedAtMs}`;
          const label = win ? win.label : formatIst(new Date(endedAtMs).toISOString());
          const existingGroup = groups.get(key);
          if (existingGroup) {
            existingGroup.totalSecs += secs;
            existingGroup.rounds += 1;
          } else {
            groups.set(key, {
              label,
              slotStart: win?.start || null,
              slotEnd: win?.end || null,
              totalSecs: secs,
              rounds: 1,
              latestMs: endedAtMs,
            });
          }
        };

        if (logsAvailable) {
          for (const l of durLogsRes.data.filter((x) => x.session_id === s.id)) {
            addEntry(l.slot_start, l.slot_end, new Date(l.ended_at).getTime(), Number(l.duration_secs) || 0);
          }
        }
        if (groups.size === 0) {
          for (const m of (durMsgs || []).filter((x) => x.session_id === s.id)) {
            const secs = parseDurationSecs(m.text);
            if (secs > 0) addEntry(null, null, new Date(m.created_at).getTime(), secs);
          }
        }

        const logList = [...groups.values()]
          .sort((a, b) => b.latestMs - a.latestMs)
          .map((g) => ({
            label: g.label,
            slotStart: g.slotStart,
            slotEnd: g.slotEnd,
            totalDuration: formatDurationSecs(g.totalSecs),
            rounds: g.rounds,
          }));

        s.duration_logs = logList;
        if (logList.length > 0) {
          s.last_duration = logList[0].rounds > 1
            ? `${logList[0].totalDuration} (${logList[0].rounds} chats)`
            : logList[0].totalDuration;
        }
      }
    }

    res.json({ sessions });
  } catch (e) {
    console.error("[Consult] list sessions failed:", e.message);
    res.status(500).json({ error: "Could not load sessions" });
  }
});

router.get("/sessions/:id", requireAuth, async (req, res) => {
  try {
    const me = String(req.user.id);
    const { data, error } = await supabase
      .from("chat_sessions")
      .select("*")
      .eq("id", req.params.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return res.status(404).json({ error: "Session not found" });
    if (String(data.user_id) !== me && String(data.astrologer_id) !== me) {
      return res.status(403).json({ error: "Forbidden" });
    }
    res.json({ session: data });
  } catch (e) {
    res.status(500).json({ error: "Could not load session" });
  }
});

router.patch("/sessions/:id/status", requireAuth, async (req, res) => {
  try {
    const me = String(req.user.id);
    const { data: existing } = await supabase
      .from("chat_sessions")
      .select("id, user_id, astrologer_id, created_at")
      .eq("id", req.params.id)
      .maybeSingle();
    if (!existing) return res.status(404).json({ error: "Session not found" });
    if (String(existing.user_id) !== me && String(existing.astrologer_id) !== me) {
      return res.status(403).json({ error: "Forbidden" });
    }
    const status = String(req.body?.status || "").trim();
    if (!["pending", "active", "declined", "completed", "ended"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }
    const isEnding = status === "completed" || status === "ended";
    const updateFields = { status };
    if (isEnding) {
      updateFields.ended_at = req.body?.ended_at || new Date().toISOString();
    }
    let { data, error } = await supabase
      .from("chat_sessions")
      .update(updateFields)
      .eq("id", req.params.id)
      .select()
      .single();
    if (error && updateFields.ended_at) {
      ({ data, error } = await supabase
        .from("chat_sessions")
        .update({ status })
        .eq("id", req.params.id)
        .select()
        .single());
    }
    if (error) throw new Error(error.message);

    if (isEnding) {
      let startMs = req.body?.started_at ? new Date(req.body.started_at).getTime() : NaN;
      if (!Number.isFinite(startMs)) {
        const { data: joinMsg } = await supabase
          .from("chat_messages")
          .select("created_at")
          .eq("session_id", req.params.id)
          .eq("text", "Astrologer is here to help you.")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        startMs = joinMsg?.created_at
          ? new Date(joinMsg.created_at).getTime()
          : new Date(existing.created_at || Date.now()).getTime();
      }
      const endMs = new Date(updateFields.ended_at).getTime();
      const roundSecs = Math.max(1, Math.round((endMs - startMs) / 1000));
      const durationLabel = formatDurationSecs(roundSecs);

      const { data: userBookings } = await supabase
        .from("slot_bookings")
        .select("user_id, astrologer_id, slot_start, slot_end")
        .eq("user_id", String(existing.user_id))
        .eq("astrologer_id", String(existing.astrologer_id))
        .eq("status", "CONFIRMED");
      const windows = mergeBookedWindows(userBookings || []);
      const activeWin = findSlotWindow(windows, existing.user_id, existing.astrologer_id, endMs);

      // Persist structured duration log if table exists (gracefully ignored if not migrated yet)
      try {
        await supabase.from("chat_duration_logs").insert({
          session_id: req.params.id,
          user_id: String(existing.user_id),
          astrologer_id: existing.astrologer_id,
          slot_start: activeWin?.start || null,
          slot_end: activeWin?.end || null,
          started_at: new Date(startMs).toISOString(),
          ended_at: updateFields.ended_at,
          duration_secs: roundSecs,
        });
      } catch {}

      let totalForSlotLabel = durationLabel;
      let roundsCount = 1;
      if (activeWin) {
        const { data: winLogs, error: winLogErr } = await supabase
          .from("chat_duration_logs")
          .select("duration_secs")
          .eq("session_id", req.params.id)
          .eq("slot_start", activeWin.start)
          .eq("slot_end", activeWin.end);
        if (!winLogErr && Array.isArray(winLogs) && winLogs.length > 0) {
          const sumSecs = winLogs.reduce((acc, r) => acc + (Number(r.duration_secs) || 0), 0);
          totalForSlotLabel = formatDurationSecs(sumSecs);
          roundsCount = winLogs.length;
        } else {
          const { data: winMsgs } = await supabase
            .from("chat_messages")
            .select("text, created_at")
            .eq("session_id", req.params.id)
            .ilike("text", `${DURATION_PREFIX}%`)
            .gte("created_at", activeWin.start)
            .lte("created_at", new Date(activeWin.endMs + 120000).toISOString());
          const prevSecs = (winMsgs || []).reduce((acc, m) => acc + parseDurationSecs(m.text), 0);
          totalForSlotLabel = formatDurationSecs(prevSecs + roundSecs);
          roundsCount = (winMsgs || []).length + 1;
        }
      }

      data.last_duration = roundsCount > 1 ? `${totalForSlotLabel} (${roundsCount} chats)` : totalForSlotLabel;

      const summaryText = activeWin && roundsCount > 1
        ? `${DURATION_PREFIX}${durationLabel} (Slot Total: ${totalForSlotLabel} · ${roundsCount} chats)`
        : `${DURATION_PREFIX}${durationLabel}`;
      const { data: summaryMsg } = await supabase
        .from("chat_messages")
        .insert({
          session_id: req.params.id,
          sender: "astrologer",
          sender_type: "astrologer",
          text: summaryText,
          message_text: summaryText,
        })
        .select()
        .single();
      if (summaryMsg) {
        sendToUser(data.user_id, "chat:message", { sessionId: req.params.id, message: summaryMsg });
        sendToUser(data.astrologer_id, "chat:message", { sessionId: req.params.id, message: summaryMsg });
      }

      // Record or settle astrologer earnings on the server (bypasses browser RLS)
      try {
        if (activeWin) {
          const { data: slotRows } = await supabase
            .from("slot_bookings")
            .select("id, amount")
            .eq("user_id", String(existing.user_id))
            .eq("astrologer_id", String(existing.astrologer_id))
            .eq("status", "CONFIRMED")
            .gte("slot_start", activeWin.start)
            .lte("slot_end", activeWin.end);
          const bookingIds = (slotRows || []).map((r) => r.id);
          if (bookingIds.length > 0) {
            const { data: existingTxns } = await supabase
              .from("astrologer_transactions")
              .select("id")
              .in("session_id", bookingIds);
            if (existingTxns && existingTxns.length > 0) {
              await supabase
                .from("astrologer_transactions")
                .update({ status: "Settled", created_at: updateFields.ended_at })
                .in("id", existingTxns.map((t) => t.id));
            } else {
              const { data: seeker } = await supabase
                .from("users").select("full_name, email").eq("id", String(existing.user_id)).maybeSingle();
              const userName = seeker?.full_name || seeker?.email?.split("@")[0] || "Devotee";
              const rows = (slotRows || []).map((sr) => {
                const rupees = Math.round(Number(sr.amount || 0) / 100);
                return {
                  astrologer_id: existing.astrologer_id,
                  session_id: sr.id,
                  user_name: userName,
                  session_type: "Slot Booking (30 min)",
                  duration_mins: SLOT_MINUTES,
                  rate_per_min: Math.round(rupees / SLOT_MINUTES),
                  amount: rupees,
                  status: "Settled",
                  created_at: updateFields.ended_at,
                };
              });
              if (rows.length) await supabase.from("astrologer_transactions").insert(rows);
            }
          }
        } else {
          const [{ data: seeker }, { data: astro }] = await Promise.all([
            supabase.from("users").select("full_name, email").eq("id", String(existing.user_id)).maybeSingle(),
            supabase.from("astrologers").select("price_per_min").eq("id", String(existing.astrologer_id)).maybeSingle(),
          ]);
          const userName = seeker?.full_name || seeker?.email?.split("@")[0] || "Devotee";
          const ratePerMin = Number(astro?.price_per_min) || 20;
          const durationMins = Math.max(1, Math.round(roundSecs / 60));
          const { error: liveTxnErr } = await supabase.from("astrologer_transactions").insert({
            astrologer_id: existing.astrologer_id,
            session_id: req.params.id,
            user_name: userName,
            session_type: "Live Chat",
            duration_mins: durationMins,
            rate_per_min: ratePerMin,
            amount: durationMins * ratePerMin,
            status: "Settled",
            created_at: updateFields.ended_at,
          });
          if (liveTxnErr) console.error("[Consult] Live Chat earning insert failed:", liveTxnErr.message);
        }
      } catch (txnErr) {
        console.error("[Consult] settle earning failed:", txnErr.message);
      }
    }

    sendToUser(data.user_id, "session:status", { session: data });
    sendToUser(data.astrologer_id, "session:status", { session: data });
    res.json({ session: data });
  } catch (e) {
    res.status(500).json({ error: "Could not update session status" });
  }
});

router.get("/sessions/:id/messages", requireAuth, async (req, res) => {
  try {
    const me = String(req.user.id);
    const { data: existing } = await supabase
      .from("chat_sessions")
      .select("id, user_id, astrologer_id")
      .eq("id", req.params.id)
      .maybeSingle();
    if (!existing) return res.status(404).json({ error: "Session not found" });
    if (String(existing.user_id) !== me && String(existing.astrologer_id) !== me) {
      return res.status(403).json({ error: "Forbidden" });
    }
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 500, 1), 1000);
    const { data, error } = await supabase
      .from("chat_messages")
      .select("*")
      .eq("session_id", req.params.id)
      .order("created_at", { ascending: true })
      .limit(limit);
    if (error) throw new Error(error.message);
    res.json({ messages: data || [] });
  } catch (e) {
    res.status(500).json({ error: "Could not load messages" });
  }
});

router.post("/sessions/:id/messages", requireAuth, async (req, res) => {
  try {
    const me = String(req.user.id);
    const { data: existing } = await supabase
      .from("chat_sessions")
      .select("id, user_id, astrologer_id, status")
      .eq("id", req.params.id)
      .maybeSingle();
    if (!existing) return res.status(404).json({ error: "Session not found" });
    if (String(existing.user_id) !== me && String(existing.astrologer_id) !== me) {
      return res.status(403).json({ error: "Forbidden" });
    }
    if (["completed", "ended", "declined"].includes(existing.status)) {
      return res.status(403).json({ error: "This consultation has ended. Chat is read-only." });
    }
    const sender = req.user.appRole === "astrologer" ? "astrologer" : "user";
    const text = String(req.body?.text || "").trim();
    const { data, error } = await supabase
      .from("chat_messages")
      .insert({
        session_id: req.params.id,
        sender,
        sender_type: sender,
        text,
        message_text: text,
        recommended_product_slug: req.body?.recommended_product_slug || null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    sendToUser(existing.user_id, "chat:message", { sessionId: req.params.id, message: data });
    sendToUser(existing.astrologer_id, "chat:message", { sessionId: req.params.id, message: data });
    res.json({ message: data });
  } catch (e) {
    res.status(500).json({ error: "Could not send message" });
  }
});

// GET /api/consult/astrologers/:id/slots — open slots for the booking picker. Public.
router.get("/astrologers/:id/slots", async (req, res) => {
  try {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: "Astrologer not found" });
    const astro = await getBookableAstrologer(req.params.id);
    if (!astro) return res.status(404).json({ error: "This astrologer does not take slot bookings." });
    const slots = listOpenSlots(astro.weekly_slots, await takenSlotStarts(astro.id));
    res.json({ fee: astro.consultation_fee, slotMinutes: SLOT_MINUTES, slots });
  } catch (e) {
    console.error("[Slots] slot list failed:", e.message);
    res.status(500).json({ error: "Could not load slots" });
  }
});

// GET /api/consult/astrologers/:id/bookings — the astrologer portal's list of
// upcoming booked slots. The portal has no server session, so this is public
// and returns only times and the seeker's first name.
router.get("/astrologers/:id/bookings", async (req, res) => {
  try {
    if (!UUID_RE.test(req.params.id)) return res.json({ bookings: [] });
    const { data, error } = await supabase.from("slot_bookings")
      .select("id, user_id, slot_start, slot_end")
      .eq("astrologer_id", req.params.id)
      .eq("status", "CONFIRMED")
      .gte("slot_end", new Date().toISOString())
      .order("slot_start", { ascending: true });
    if (error) throw new Error(error.message);

    const userIds = [...new Set((data || []).map((b) => b.user_id))];
    const names = {};
    if (userIds.length) {
      const { data: users } = await supabase.from("users").select("id, full_name").in("id", userIds);
      for (const u of users || []) names[u.id] = String(u.full_name || "").trim().split(/\s+/)[0] || "";
    }
    res.json({
      bookings: (data || []).map((b) => ({
        id: b.id, userId: b.user_id, slotStart: b.slot_start, slotEnd: b.slot_end, seekerName: names[b.user_id] || "Seeker",
      })),
    });
  } catch (e) {
    console.error("[Slots] astrologer bookings failed:", e.message);
    res.status(500).json({ error: "Could not load bookings" });
  }
});

// GET /api/consult/earnings/mine — astrologer's settled earnings & transactions.
router.get("/earnings/mine", requireAuth, async (req, res) => {
  try {
    const me = String(req.user.id);
    const nowIso = new Date().toISOString();
    const [{ data: txns, error: txnErr }, { data: bookings, error: bookErr }] = await Promise.all([
      supabase
        .from("astrologer_transactions")
        .select("*")
        .eq("astrologer_id", me)
        .order("created_at", { ascending: false }),
      supabase
        .from("slot_bookings")
        .select("id, user_id, amount, slot_start, slot_end, paid_at, created_at, chat_session_id")
        .eq("astrologer_id", me)
        .eq("status", "CONFIRMED")
        .lte("slot_end", nowIso)
        .order("slot_start", { ascending: false }),
    ]);
    if (txnErr && bookErr) throw new Error(txnErr.message);

    const list = [...(txns || [])];
    const recordedIds = new Set(list.map((t) => String(t.session_id || "")));
    const missingBookings = (bookings || []).filter((b) => !recordedIds.has(String(b.id)));

    if (missingBookings.length > 0) {
      const userIds = [...new Set(missingBookings.map((b) => b.user_id).filter(Boolean))];
      const names = {};
      if (userIds.length > 0) {
        const { data: users } = await supabase.from("users").select("id, full_name, email").in("id", userIds);
        for (const u of users || []) {
          names[String(u.id)] = u.full_name || u.email?.split("@")[0] || "Devotee";
        }
      }
      for (const b of missingBookings) {
        const rupees = Math.round(Number(b.amount || 0) / 100);
        list.push({
          id: b.id,
          astrologer_id: me,
          session_id: b.chat_session_id || b.id,
          user_name: names[String(b.user_id)] || "Devotee",
          session_type: "Slot Booking (30 min)",
          duration_mins: SLOT_MINUTES,
          rate_per_min: Math.round(rupees / SLOT_MINUTES),
          amount: rupees,
          status: "Settled",
          created_at: b.slot_end || b.paid_at || b.created_at,
        });
      }
    }

    list.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
    res.json({ transactions: list });
  } catch (e) {
    console.error("[Consult] earnings fetch failed:", e.message);
    res.status(500).json({ error: "Could not load earnings" });
  }
});

// GET /api/consult/bookings/mine — the user's paid slots that haven't ended yet.
router.get("/bookings/mine", requireAuth, async (req, res) => {
  const { data, error } = await supabase.from("slot_bookings")
    .select("id, astrologer_id, slot_start, slot_end, status, chat_session_id")
    .eq("user_id", String(req.user.id))
    .eq("status", "CONFIRMED")
    .gte("slot_end", new Date().toISOString())
    .order("slot_start", { ascending: true });
  if (error) return res.status(500).json({ error: "Could not load your bookings" });
  res.json({
    serverTime: new Date().toISOString(),
    bookings: (data || []).map((b) => ({
      id: b.id, astrologerId: b.astrologer_id, slotStart: b.slot_start, slotEnd: b.slot_end, chatSessionId: b.chat_session_id,
    })),
  });
});

async function saveBookingOrderIds(heldBookings, orderId) {
  // `slot_bookings.razorpay_order_id` has a UNIQUE constraint in Postgres, so
  // row 0 stores the exact orderId and extra slots in the batch store `${orderId}#${idx}`.
  const results = await Promise.all(
    heldBookings.map((b, idx) =>
      supabase.from("slot_bookings")
        .update({ razorpay_order_id: idx === 0 ? orderId : `${orderId}#${idx}` })
        .eq("id", b.id)
    )
  );
  return results.find((r) => r.error)?.error || null;
}

// POST /api/consult/bookings  body: { astrologerId, slotStart?, slotStarts? }
// Holds one or more slots and creates the Razorpay order for the total fee.
router.post("/bookings", requireAuth, async (req, res) => {
  try {
    const { astrologerId, slotStart, slotStarts } = req.body || {};
    if (!UUID_RE.test(String(astrologerId || ""))) return res.status(400).json({ error: "astrologerId is required" });

    const rawStarts = Array.isArray(slotStarts) && slotStarts.length ? slotStarts : (slotStart ? [slotStart] : []);
    const uniqueIsoStarts = [...new Set(rawStarts.map((s) => new Date(s)).filter((d) => !Number.isNaN(d.getTime())).map((d) => d.toISOString()))];
    if (!uniqueIsoStarts.length) return res.status(400).json({ error: "Please select at least one slot." });
    if (uniqueIsoStarts.length > 10) return res.status(400).json({ error: "You can book up to 10 slots at once." });

    const astro = await getBookableAstrologer(astrologerId);
    if (!astro) return res.status(404).json({ error: "This astrologer does not take slot bookings." });

    // Validate each requested slot against the astrologer's open slots.
    // We re-generate the open slot list (same logic as the GET /slots endpoint)
    // so the check is always consistent with what the user saw in the UI.
    const taken = await takenSlotStarts(astrologerId);
    const openSlots = listOpenSlots(astro.weekly_slots, taken);
    const openSet = new Set(openSlots.map((s) => s.start));
    for (const iso of uniqueIsoStarts) {
      if (!openSet.has(iso)) {
        // Slot not in open list — check why to give a helpful error
        const start = new Date(iso);
        if (!isOfferedSlot(astro.weekly_slots, start)) {
          const parts = istParts(start);
          console.warn(`[Slots] slot ${iso} (IST ${parts.day} ${parts.hhmm}) not in weekly_slots for astrologer ${astrologerId}`);
          return res.status(400).json({ error: `Slot ${formatIst(iso)} (${parts.day} ${parts.hhmm} IST) isn't offered by this astrologer.` });
        }
        if (!isBookableTime(start)) {
          return res.status(400).json({ error: `Slot ${formatIst(iso)} can no longer be booked. Please pick another.` });
        }
        // Slot is offered and bookable time — it must be taken
        return res.status(409).json({ error: `Slot ${formatIst(iso)} was just taken. Please pick another.` });
      }
    }

    const perSlotAmount = Math.round(Number(astro.consultation_fee) * 100);
    if (!Number.isFinite(perSlotAmount) || perSlotAmount < 100) return res.status(400).json({ error: "This astrologer's fee isn't set up correctly." });

    const heldBookings = [];
    for (const iso of uniqueIsoStarts) {
      const held = await holdSlot({ astrologerId, userId: req.user.id, start: new Date(iso), amount: perSlotAmount });
      if (held.taken) {
        if (heldBookings.length) {
          await supabase.from("slot_bookings").update({ status: "EXPIRED" }).in("id", heldBookings.map((b) => b.id));
        }
        return res.status(409).json({ error: `Slot ${formatIst(iso)} was just taken. Please pick another.` });
      }
      heldBookings.push(held.booking);
    }

    const totalAmount = perSlotAmount * heldBookings.length;
    const heldIds = heldBookings.map((b) => b.id);
    const dummyAllowed = process.env.NODE_ENV !== "production" || process.env.ALLOW_DUMMY_SLOT_PAYMENT === "true";
    const isDummy = Boolean(req.body?.dummy) && dummyAllowed;

    if (isDummy) {
      const dummyOrderId = `dummy_order_${heldBookings[0].id.slice(0, 8)}_${Date.now()}`;
      const upErr = await saveBookingOrderIds(heldBookings, dummyOrderId);
      if (upErr) {
        await supabase.from("slot_bookings").update({ status: "EXPIRED" }).in("id", heldIds);
        throw new Error("Could not record the dummy order: " + upErr.message);
      }

      const result = await confirmSlotBooking(dummyOrderId, {
        razorpay_payment_id: `dummy_pay_${Date.now()}`,
      });
      if (result !== "CONFIRMED") {
        return res.status(409).json({ error: "Could not confirm the slot(s). Please try again." });
      }

      return res.json({
        dummy: true,
        confirmed: true,
        bookingId: heldBookings[0].id,
        bookingIds: heldIds,
        amount: totalAmount,
        currency: "INR",
        slots: heldBookings.map((b) => ({ start: b.slot_start, end: b.slot_end })),
        slotStart: heldBookings[0].slot_start,
        slotEnd: heldBookings[0].slot_end,
        astrologerName: astro.full_name,
      });
    }

    let rzpOrder;
    try {
      rzpOrder = await razorpay.orders.create({
        amount: totalAmount, currency: "INR", receipt: `slot_${heldBookings[0].id}`.slice(0, 40),
        notes: { kind: "slot_booking", booking_id: heldBookings[0].id, slot_count: heldBookings.length, astrologer_id: astrologerId, slot_start: heldBookings[0].slot_start },
      });
    } catch (rzpErr) {
      const detail = (rzpErr && rzpErr.error && (rzpErr.error.description || rzpErr.error.reason)) || (rzpErr && rzpErr.message) || "Razorpay order creation failed";
      console.error("[Slots] Razorpay orders.create failed:", rzpErr && rzpErr.statusCode, detail);
      await supabase.from("slot_bookings").update({ status: "EXPIRED" }).in("id", heldIds);
      return res.status(502).json({ error: "Payment gateway error", details: detail });
    }

    const upErr = await saveBookingOrderIds(heldBookings, rzpOrder.id);
    if (upErr) {
      await supabase.from("slot_bookings").update({ status: "EXPIRED" }).in("id", heldIds);
      throw new Error("Could not record the payment order: " + upErr.message);
    }

    res.json({
      bookingId: heldBookings[0].id,
      bookingIds: heldIds,
      razorpayOrderId: rzpOrder.id,
      amount: totalAmount, currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID,
      slots: heldBookings.map((b) => ({ start: b.slot_start, end: b.slot_end })),
      slotStart: heldBookings[0].slot_start,
      slotEnd: heldBookings[0].slot_end,
      holdExpiresAt: heldBookings[0].hold_expires_at,
      astrologerName: astro.full_name,
    });
  } catch (e) {
    console.error("[Slots] booking failed:", e.message);
    res.status(500).json({ error: "Could not book the slot. Please try again." });
  }
});

// Load a booking that belongs to the signed-in user.
async function ownBooking(req) {
  if (!UUID_RE.test(req.params.id)) return null;
  const { data } = await supabase.from("slot_bookings")
    .select("*").eq("id", req.params.id).eq("user_id", String(req.user.id)).maybeSingle();
  return data || null;
}

// POST /api/consult/bookings/:id/verify — browser path after Razorpay checkout.
// The webhook confirms the same payment independently; either can win.
router.post("/bookings/:id/verify", requireAuth, async (req, res) => {
  try {
    const booking = await ownBooking(req);
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (razorpay_order_id !== booking.razorpay_order_id
      || !verifyPaymentSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature })) {
      return res.status(400).json({ error: "Invalid payment signature" });
    }
    const result = await confirmSlotBooking(booking.razorpay_order_id, { razorpay_payment_id });
    if (result === "CONFIRMED") {
      return res.json({ success: true, status: "CONFIRMED", slotStart: booking.slot_start, slotEnd: booking.slot_end });
    }
    if (result === "SLOT_LOST") {
      return res.status(409).json({ success: false, status: result, error: "Your payment arrived after the slot was taken. We will refund it in full." });
    }
    res.status(409).json({ success: false, status: result, error: "This booking could not be confirmed." });
  } catch (e) {
    console.error("[Slots] verify failed:", e.message);
    res.status(500).json({ success: false, error: "Could not confirm the booking" });
  }
});

// POST /api/consult/bookings/:id/release — the user closed the payment window;
// free the slot now instead of waiting out the hold. If the payment completes
// anyway, confirmSlotBooking still takes the slot back while it's free.
router.post("/bookings/:id/release", requireAuth, async (req, res) => {
  if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: "Booking not found" });
  const booking = await ownBooking(req);
  if (booking?.razorpay_order_id) {
    const baseOrderId = String(booking.razorpay_order_id).split("#")[0];
    await supabase.from("slot_bookings")
      .update({ status: "EXPIRED" })
      .or(`razorpay_order_id.eq.${baseOrderId},razorpay_order_id.like.${baseOrderId}#%`)
      .eq("user_id", String(req.user.id))
      .eq("status", "PENDING_PAYMENT");
  } else {
    await supabase.from("slot_bookings")
      .update({ status: "EXPIRED" })
      .eq("id", req.params.id)
      .eq("user_id", String(req.user.id))
      .eq("status", "PENDING_PAYMENT");
  }
  res.json({ success: true });
});

// POST /api/consult/bookings/:id/chat — open the chat for a booked slot, only
// while the slot is running. Reuses the chat session if one is still open.
router.post("/bookings/:id/chat", requireAuth, async (req, res) => {
  try {
    const booking = await ownBooking(req);
    if (!booking || booking.status !== "CONFIRMED") return res.status(404).json({ error: "Booking not found" });
    const now = Date.now();
    if (now < new Date(booking.slot_start).getTime()) {
      return res.status(403).json({ error: `Your slot starts ${formatIst(booking.slot_start)}. Chat opens then.` });
    }
    if (now >= new Date(booking.slot_end).getTime()) return res.status(403).json({ error: "This slot has ended." });

    if (booking.chat_session_id) {
      const { data: sess } = await supabase.from("chat_sessions")
        .select("*").eq("id", booking.chat_session_id).maybeSingle();
      if (sess && ["pending", "active"].includes(sess.status)) return res.json({ session: sess });
    }

    const session = await findOrCreateLifetimeSession({
      userId: req.user.id,
      astrologerId: booking.astrologer_id,
      topic: `Booked slot · ${formatIst(booking.slot_start)}`,
    });
    await supabase.from("slot_bookings").update({ chat_session_id: session.id }).eq("id", booking.id);
    res.json({ session });
  } catch (e) {
    console.error("[Slots] chat open failed:", e.message);
    res.status(500).json({ error: "Could not open the chat" });
  }
});

module.exports = router;
