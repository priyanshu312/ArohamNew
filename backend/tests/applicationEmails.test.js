// The email an astrologer gets when their application is decided
// (services/applicationEmails.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const { applicationEmailContent } = require("../services/applicationEmails");

test("an approved astrologer is told to add weekly slots to appear to customers", () => {
  const mail = applicationEmailContent({ decision: "APPROVED", name: "Dr. Vandana" });
  assert.match(mail.subject, /approved/i);
  assert.match(mail.text, /Namaste Dr\. Vandana/);
  assert.match(mail.text, /mark your weekly slots/);
  assert.match(mail.html, /Add my slots/);
  assert.match(mail.html, /\/astrologer"/);
});

test("a rejected astrologer gets the reason, escaped in the HTML", () => {
  const mail = applicationEmailContent({ decision: "REJECTED", name: "Ram", reason: "Photo <unclear>" });
  assert.match(mail.text, /Reason: Photo <unclear>/);
  assert.match(mail.html, /Photo &lt;unclear&gt;/);
  assert.doesNotMatch(mail.html, /<unclear>/);
});
