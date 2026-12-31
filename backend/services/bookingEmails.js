// Emails sent when a slot booking is paid: one to the customer, one to the
// astrologer. Called from confirmSlotBooking only on the actual change to
// CONFIRMED, so a booking never sends twice even though both the browser and
// Razorpay's webhook confirm it. Sent in the background: a failed email is
// logged and the booking is unaffected.
const supabase = require("../config/supabase");
const { sendEmail } = require("./notify");

const SLOT_MINUTES = 30;
const SITE = (process.env.SITE_URL || "https://ishavya.com").replace(/\/+$/, "");

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inr = (paise) => "₹" + (Number(paise || 0) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const firstName = (name) => String(name || "").trim().split(/\s+/)[0] || "a customer";

const dateFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true });

/** "Friday, 18 December 2026, 10:00 am – 11:00 am IST" for one or more back-to-back slots. */
function describeSlots(bookings) {
  const starts = bookings.map((b) => new Date(b.slot_start).getTime()).sort((a, b) => a - b);
  const start = new Date(starts[0]);
  const end = new Date(starts[starts.length - 1] + SLOT_MINUTES * 60000);
  return `${dateFmt.format(start)}, ${timeFmt.format(start)} – ${timeFmt.format(end)} IST`;
}

function layout(title, bodyHtml) {
  return `<!doctype html><html><body style="margin:0;background:#FAF6F0;font-family:Arial,Helvetica,sans-serif;color:#2B1B12">
<div style="max-width:520px;margin:0 auto;padding:24px">
<p style="font-size:20px;font-weight:bold;color:#5B1F24;margin:0 0 16px">Ishavya</p>
<div style="background:#fff;border-radius:16px;padding:24px;border:1px solid #E8DCC8">
<h1 style="font-size:18px;margin:0 0 12px;color:#5B1F24">${esc(title)}</h1>
${bodyHtml}
</div>
<p style="font-size:12px;color:#8A7A66;margin-top:16px">Questions? Write to support@ishavya.com.</p>
</div></body></html>`;
}

/** Subject, HTML and text for both emails. Pure, so it is tested. */
function bookingEmailContent({ bookings, customerName, astrologerName }) {
  const when = describeSlots(bookings);
  const paid = inr(bookings.reduce((s, b) => s + Number(b.amount || 0), 0));
  const slots = bookings.length === 1 ? "1 slot of 30 minutes" : `${bookings.length} slots of 30 minutes`;
  const astro = astrologerName || "your astrologer";

  const customerJoin = `${SITE}/consult?bookings=1`;
  const customer = {
    subject: `Your consultation with ${astro} is booked`,
    text: `Namaste${customerName ? " " + firstName(customerName) : ""},\n\nYour chat consultation with ${astro} is confirmed.\n\nWhen: ${when}\nLength: ${slots}\nPaid: ${paid}\n\nAt the booked time, open ${customerJoin} and tap "Open chat".\n\nIshavya`,
    html: layout(`Your consultation with ${astro} is booked`, `
<p>Namaste${customerName ? " " + esc(firstName(customerName)) : ""},</p>
<p>Your chat consultation is confirmed.</p>
<table style="font-size:14px;line-height:1.6">
<tr><td style="color:#8A7A66;padding-right:12px">Astrologer</td><td><b>${esc(astro)}</b></td></tr>
<tr><td style="color:#8A7A66;padding-right:12px">When</td><td><b>${esc(when)}</b></td></tr>
<tr><td style="color:#8A7A66;padding-right:12px">Length</td><td>${esc(slots)}</td></tr>
<tr><td style="color:#8A7A66;padding-right:12px">Paid</td><td>${esc(paid)}</td></tr>
</table>
<p>At the booked time, open Ishavya and tap <b>Open chat</b>.</p>
<p><a href="${esc(customerJoin)}" style="display:inline-block;background:#5B1F24;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:bold">View my booking</a></p>`),
  };

  const dashboard = `${SITE}/astrologer`;
  const name = firstName(customerName);
  const astrologer = {
    subject: `New booking: ${when}`,
    text: `Namaste${astrologerName ? " " + astrologerName : ""},\n\n${name} has booked a chat consultation with you.\n\nWhen: ${when}\nLength: ${slots}\n\nOpen your dashboard at the booked time: ${dashboard}\n\nIshavya`,
    html: layout("You have a new booking", `
<p>Namaste${astrologerName ? " " + esc(astrologerName) : ""},</p>
<p><b>${esc(name)}</b> has booked a chat consultation with you.</p>
<table style="font-size:14px;line-height:1.6">
<tr><td style="color:#8A7A66;padding-right:12px">When</td><td><b>${esc(when)}</b></td></tr>
<tr><td style="color:#8A7A66;padding-right:12px">Length</td><td>${esc(slots)}</td></tr>
</table>
<p>Please be on your dashboard at the booked time.</p>
<p><a href="${esc(dashboard)}" style="display:inline-block;background:#5B1F24;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:bold">Open dashboard</a></p>`),
  };

  return { customer, astrologer };
}

/** Sends both emails for bookings confirmed by one payment. Never throws. */
async function sendBookingEmails(bookings) {
  try {
    if (!bookings || !bookings.length) return;
    const { user_id: userId, astrologer_id: astrologerId } = bookings[0];
    const [{ data: user }, { data: astro }] = await Promise.all([
      supabase.from("users").select("full_name, email").eq("id", String(userId)).maybeSingle(),
      supabase.from("astrologers").select("full_name, email").eq("id", String(astrologerId)).maybeSingle(),
    ]);
    const content = bookingEmailContent({
      bookings,
      customerName: user?.full_name || "",
      astrologerName: astro?.full_name || "",
    });
    const results = await Promise.allSettled([
      user?.email ? sendEmail({ to: user.email, ...content.customer }) : null,
      astro?.email ? sendEmail({ to: astro.email, ...content.astrologer }) : null,
    ]);
    for (const r of results) {
      if (r.status === "rejected") console.error("[bookings] booking email failed:", r.reason?.message || r.reason);
    }
  } catch (e) {
    console.error("[bookings] booking emails failed:", e.message);
  }
}

module.exports = { bookingEmailContent, sendBookingEmails, describeSlots, layout, esc, SITE };
