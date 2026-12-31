// Astrologer profile review (services/astrologerProfile.js): what changes now,
// what waits for an admin, and who customers can see.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { createFakeSupabase } = require("./helpers/fakeSupabase");

const fake = createFakeSupabase();
const file = path.join(__dirname, "../config/supabase.js");
require.cache[require.resolve(file)] = { id: file, filename: file, loaded: true, exports: fake.client };

const {
  splitProfileUpdate, sameValue, submitReviewChanges, listOwnChanges, isListable,
  listingStatus, profileUpdateError, weeklySlotCount,
} = require("../services/astrologerProfile");

const ASTRO = "11111111-1111-1111-1111-111111111111";
const live = {
  id: ASTRO, full_name: "Acharya Ram", bio: "Old bio", title: "Vedic Astrologer",
  experience_years: 10, specialties: ["Vedic Kundali", "Numerology"], topics: ["Career & Job"],
  languages: ["Hindi"], avatar_url: "https://cdn.test/a.jpg",
};
const rows = () => fake.state.db.astrologer_profile_changes || [];

test.beforeEach(() => fake.reset({ astrologer_profile_changes: [] }));

test("fee, slots, hours and online status change now; profile fields wait for review", () => {
  const { instant, review } = splitProfileUpdate({
    consultation_fee: "1200", is_online: true, weekly_slots: { mon: ["10:00"] },
    working_hours: { enabled: true, start: "10:00", end: "18:00" },
    bio: "New bio", full_name: "Acharya Ram Sharma", experience_years: "12",
    specialties: ["Tarot Reading"], topics: ["Health"], languages: ["Hindi", "English"],
    avatar_url: "https://cdn.test/b.jpg", title: "Tarot Reader",
    status: "ACTIVE", rating: 5, is_premium: true, // never editable by the astrologer
  });
  assert.deepEqual(Object.keys(instant).sort(), ["consultation_fee", "is_online", "weekly_slots", "working_hours"]);
  assert.equal(instant.consultation_fee, 1200);
  assert.deepEqual(Object.keys(review).sort(),
    ["avatar_url", "bio", "experience_years", "full_name", "languages", "specialties", "title", "topics"]);
  assert.equal(review.experience_years, 12);
});

test("out-of-range fees and blank or placeholder values are ignored", () => {
  const { instant, review } = splitProfileUpdate({
    consultation_fee: 50, bio: "PENDING_WIZARD_COMPLETION", full_name: "   ", specialties: [], experience_years: -3,
  });
  assert.deepEqual(instant, {});
  assert.deepEqual(review, {});
});

test("list order doesn't count as a change", () => {
  assert.ok(sameValue("specialties", ["Numerology", "Vedic Kundali"], ["Vedic Kundali", "Numerology"]));
  assert.ok(!sameValue("specialties", ["Numerology"], ["Vedic Kundali", "Numerology"]));
  assert.ok(sameValue("experience_years", "10", 10));
});

test("only fields that differ from the live profile go to review", async () => {
  const { review } = splitProfileUpdate({ ...live, bio: "New bio", specialties: ["Numerology", "Vedic Kundali"] });
  const pending = await submitReviewChanges(ASTRO, live, review);
  assert.equal(rows().length, 1);
  assert.equal(rows()[0].field, "bio");
  assert.equal(rows()[0].old_value, "Old bio");
  assert.equal(rows()[0].new_value, "New bio");
  assert.equal(rows()[0].status, "PENDING");
  assert.equal(pending.length, 1);
});

test("a newer change replaces the pending one for the same field", async () => {
  await submitReviewChanges(ASTRO, live, { bio: "First try" });
  await submitReviewChanges(ASTRO, live, { bio: "Second try" });
  const statuses = rows().map((r) => `${r.new_value}:${r.status}`);
  assert.deepEqual(statuses, ["First try:REPLACED", "Second try:PENDING"]);
});

test("saving the same pending value again doesn't duplicate it", async () => {
  await submitReviewChanges(ASTRO, live, { bio: "New bio" });
  await submitReviewChanges(ASTRO, live, { bio: "New bio" });
  assert.equal(rows().filter((r) => r.status === "PENDING").length, 1);
});

test("changing a field back to its live value withdraws the pending change", async () => {
  await submitReviewChanges(ASTRO, live, { title: "Tarot Reader" });
  const pending = await submitReviewChanges(ASTRO, live, { title: "Vedic Astrologer" });
  assert.equal(rows()[0].status, "REPLACED");
  assert.equal(pending.length, 0);
});

test("the astrologer sees pending changes and recent rejections with the reason", async () => {
  fake.reset({
    astrologer_profile_changes: [
      { id: "a", astrologer_id: ASTRO, field: "bio", new_value: "x", status: "PENDING", created_at: "2026-12-17T10:00:00Z" },
      { id: "b", astrologer_id: ASTRO, field: "avatar_url", new_value: "y", status: "REJECTED", reason: "Blurry photo",
        created_at: "2026-12-16T10:00:00Z", reviewed_at: new Date().toISOString() },
      { id: "c", astrologer_id: ASTRO, field: "title", new_value: "z", status: "REJECTED", reason: "old",
        created_at: "2026-01-01T10:00:00Z", reviewed_at: "2026-01-02T10:00:00Z" },
      { id: "d", astrologer_id: "someone-else", field: "bio", new_value: "w", status: "PENDING", created_at: "2026-12-17T11:00:00Z" },
    ],
  });
  const mine = await listOwnChanges(ASTRO);
  assert.deepEqual(mine.map((c) => c.id), ["a", "b"]);
  assert.equal(mine[1].reason, "Blurry photo");
});

test("customers only see approved astrologers who aren't blocked or suspended", () => {
  const ready = { status: "ACTIVE", bio: "Twenty years of Vedic practice.", weekly_slots: { mon: ["10:00"] } };
  assert.ok(isListable(ready, "APPROVED"));
  assert.ok(isListable(ready, "ACTIVATED"));
  assert.ok(!isListable(ready, "SUBMITTED"));
  assert.ok(!isListable(ready, undefined));
  assert.ok(!isListable({ ...ready, status: "BLOCKED" }, "APPROVED"));
  assert.ok(!isListable({ ...ready, status: "SUSPENDED" }, "APPROVED"));
  assert.ok(!isListable(null, "APPROVED"));
});

test("an approved astrologer stays hidden until they have a bio and at least one weekly slot", () => {
  const approved = { status: "ACTIVE", bio: "Twenty years of Vedic practice.", weekly_slots: { mon: ["10:00"] } };
  assert.deepEqual(listingStatus(approved, "APPROVED"), { live: true, missing: [] });
  assert.deepEqual(listingStatus({ ...approved, bio: null }, "APPROVED").missing, ["bio"]);
  assert.deepEqual(listingStatus({ ...approved, bio: "PENDING_WIZARD_COMPLETION" }, "APPROVED").missing, ["bio"]);
  assert.deepEqual(listingStatus({ ...approved, weekly_slots: {} }, "APPROVED").missing, ["slots"]);
  // Malformed times don't count as slots.
  assert.deepEqual(listingStatus({ ...approved, weekly_slots: { mon: ["10:15", "25:00"] } }, "APPROVED").missing, ["slots"]);
  assert.deepEqual(listingStatus({ status: "BLOCKED", bio: "", weekly_slots: null }, "SUBMITTED").missing,
    ["approval", "blocked", "bio", "slots"]);
  assert.equal(weeklySlotCount({ mon: ["10:00", "10:30"], tue: ["09:00"], xyz: ["10:00"] }), 3);
});

test("a profile update with a missing or invalid field is refused with a clear message", () => {
  const bio = "A".repeat(150);
  assert.equal(profileUpdateError({ weekly_slots: { mon: ["10:00"] } }), null);
  assert.equal(profileUpdateError({ full_name: "Acharya Ram", title: "Vedic Astrologer", bio, experience_years: "12",
    consultation_fee: 800, specialties: ["Tarot Reading"], topics: ["Health"], languages: ["Hindi"] }), null);
  assert.match(profileUpdateError({ bio: "" }), /bio of at least 150 characters/);
  assert.match(profileUpdateError({ bio: "PENDING_WIZARD_COMPLETION" }), /bio of at least 150/);
  assert.match(profileUpdateError({ bio: "A".repeat(2001) }), /up to 2,000 characters/);
  assert.match(profileUpdateError({ title: "  " }), /title must be/);
  assert.match(profileUpdateError({ full_name: "A" }), /display name/);
  assert.match(profileUpdateError({ experience_years: "" }), /whole number of years/);
  assert.match(profileUpdateError({ experience_years: "4.5" }), /whole number of years/);
  assert.match(profileUpdateError({ consultation_fee: 50 }), /between ₹100 and ₹1,00,000/);
  assert.match(profileUpdateError({ topics: [] }), /at least one topic/);
  assert.match(profileUpdateError({ weekly_slots: {} }), /at least one slot a week/);
  assert.match(profileUpdateError({ weekly_slots: { mon: ["7pm"] } }), /at least one slot a week/);
});
