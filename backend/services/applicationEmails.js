// Emails to an astrologer when an admin decides on their application.
// Approved: they're told to add weekly slots, because customers only see an
// astrologer who has at least one (services/astrologerProfile.js,
// listingStatus). Rejected: they get the admin's reason. Called by the admin
// review desk only on an actual change of status, so a double click never
// sends twice. Never throws: a failed email is logged and the decision stands.
const { sendEmail } = require("./notify");
const { layout, esc, SITE } = require("./bookingEmails");

const button = (href, label) =>
  `<p><a href="${esc(href)}" style="display:inline-block;background:#5B1F24;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:bold">${esc(label)}</a></p>`;

/** Subject, HTML and text for the decision email. Pure, so it is tested. */
function applicationEmailContent({ decision, name, reason }) {
  const hi = `Namaste${name ? " " + name : ""},`;
  const dashboard = `${SITE}/astrologer`;
  if (decision === "APPROVED") {
    return {
      subject: "You're approved as an Ishavya astrologer: add your slots to go live",
      text: `${hi}\n\nYour application to consult on Ishavya has been approved.\n\nOne step left: customers can find and book you only once you mark your weekly slots. Open your dashboard, go to Booking Slots, and mark the half-hour slots you are available each week (IST).\n\n${dashboard}\n\nIshavya`,
      html: layout("You're approved", `
<p>${esc(hi)}</p>
<p>Your application to consult on Ishavya has been <b>approved</b>.</p>
<p><b>One step left:</b> customers can find and book you only once you mark your weekly slots. Open your dashboard, go to <b>Booking Slots</b>, and mark the half-hour slots you are available each week (IST).</p>
${button(dashboard, "Add my slots")}`),
    };
  }
  const why = String(reason || "").trim();
  return {
    subject: "Your Ishavya astrologer application",
    text: `${hi}\n\nThank you for applying to consult on Ishavya. We are not able to approve your application at this time.${why ? `\n\nReason: ${why}` : ""}\n\nIf you have questions, reply to support@ishavya.com.\n\nIshavya`,
    html: layout("About your application", `
<p>${esc(hi)}</p>
<p>Thank you for applying to consult on Ishavya. We are not able to approve your application at this time.</p>
${why ? `<p><b>Reason:</b> ${esc(why)}</p>` : ""}
<p>If you have questions, write to support@ishavya.com.</p>`),
  };
}

/** Sends the decision email for one application. Never throws. */
async function sendApplicationDecisionEmail({ decision, email, name, reason }) {
  try {
    if (!email || !["APPROVED", "REJECTED"].includes(decision)) return;
    await sendEmail({ to: email, ...applicationEmailContent({ decision, name, reason }) });
  } catch (e) {
    console.error("[onboarding] decision email failed:", e.message);
  }
}

module.exports = { applicationEmailContent, sendApplicationDecisionEmail };
