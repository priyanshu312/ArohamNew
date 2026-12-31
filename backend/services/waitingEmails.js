// "Your customer is waiting in chat": emailed to the astrologer when a
// customer opens (or reopens) the chat of a booked slot and the astrologer
// hasn't joined. The dashboard also rings over the WebSocket, but only if it
// is open; the email reaches an astrologer who isn't looking at it.
// At most one email per booking every 5 minutes, so a customer pressing
// "Chat now" again and again doesn't flood the astrologer. The limit is kept
// in memory: a restart can let one extra email through, which is fine.
const supabase = require("../config/supabase");
const { sendEmail } = require("./notify");
const { layout, esc, SITE } = require("./bookingEmails");

const GAP_MS = 5 * 60 * 1000;
const lastSent = new Map(); // bookingId -> ms

/** True when an email for this booking may go now (and records it). */
function shouldSend(bookingId, now = Date.now()) {
  const last = lastSent.get(bookingId);
  if (last && now - last < GAP_MS) return false;
  lastSent.set(bookingId, now);
  if (lastSent.size > 5000) {
    for (const [k, t] of lastSent) if (now - t >= GAP_MS) lastSent.delete(k);
  }
  return true;
}

const firstName = (full) => String(full || "").trim().split(/\s+/)[0] || "";

/** Subject, HTML and text. Pure, so it is tested. */
function waitingEmailContent({ astrologerName, customerName, slotLabel, again }) {
  const hi = `Namaste${astrologerName ? " " + astrologerName : ""},`;
  const who = firstName(customerName) || "Your customer";
  const link = `${SITE}/astrologer`;
  const line = again
    ? `${who} opened the chat for their booked slot again and is waiting for you.`
    : `${who} has opened the chat for their booked slot and is waiting for you.`;
  return {
    subject: `${who} is waiting in chat${slotLabel ? ` (${slotLabel})` : ""}`,
    text: `${hi}\n\n${line}${slotLabel ? `\nSlot: ${slotLabel} IST` : ""}\n\nJoin from your dashboard: ${link}\n\nIshavya`,
    html: layout("Your customer is waiting", `
<p>${esc(hi)}</p>
<p>${esc(line)}</p>
${slotLabel ? `<p><b>Slot:</b> ${esc(slotLabel)} IST</p>` : ""}
<p><a href="${esc(link)}" style="display:inline-block;background:#5B1F24;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:bold">Join the chat</a></p>`),
  };
}

/** Emails the astrologer, at most once per booking every 5 minutes. Never throws. */
async function notifyAstrologerWaiting({ booking, slotLabel, again = false }) {
  try {
    if (!booking?.id || !shouldSend(booking.id)) return false;
    const [{ data: astro }, { data: user }] = await Promise.all([
      supabase.from("astrologers").select("full_name, email").eq("id", String(booking.astrologer_id)).maybeSingle(),
      supabase.from("users").select("full_name").eq("id", String(booking.user_id)).maybeSingle(),
    ]);
    if (!astro?.email) return false;
    await sendEmail({
      to: astro.email,
      ...waitingEmailContent({ astrologerName: astro.full_name, customerName: user?.full_name, slotLabel, again }),
    });
    return true;
  } catch (e) {
    console.error("[bookings] waiting email failed:", e.message);
    return false;
  }
}

module.exports = { waitingEmailContent, notifyAstrologerWaiting, shouldSend, GAP_MS };
