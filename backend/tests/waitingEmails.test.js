const test = require("node:test");
const assert = require("node:assert");
const { waitingEmailContent, shouldSend, GAP_MS } = require("../services/waitingEmails");

test("waiting email names the customer by first name and links to the dashboard", () => {
  const c = waitingEmailContent({ astrologerName: "Acharya Ram", customerName: "Priya Sharma", slotLabel: "Fri 2 Jan, 6:00 pm", again: true });
  assert.match(c.subject, /^Priya is waiting in chat/);
  assert.match(c.text, /opened the chat for their booked slot again/);
  assert.match(c.html, /\/astrologer/);
  assert.doesNotMatch(c.text, /Sharma/);
});

test("waiting email escapes names", () => {
  const c = waitingEmailContent({ astrologerName: "<b>x</b>", customerName: "", slotLabel: "" });
  assert.doesNotMatch(c.html, /<b>x<\/b>/);
  assert.match(c.subject, /^Your customer is waiting in chat$/);
});

test("at most one waiting email per booking every 5 minutes", () => {
  const t0 = 1_000_000;
  assert.equal(shouldSend("b1", t0), true);
  assert.equal(shouldSend("b1", t0 + 60_000), false);
  assert.equal(shouldSend("b2", t0 + 60_000), true);
  assert.equal(shouldSend("b1", t0 + GAP_MS), true);
});
