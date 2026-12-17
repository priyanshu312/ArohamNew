import { describe, expect, it } from "vitest";
import { withPending, type ProfileChange, type ProfileForm } from "./useProfileEditor";
import { ASTROLOGY_METHODS, CONSULTATION_LANGUAGES, CONSULTATION_TOPICS } from "@/config/astrologyServices";

const live: ProfileForm = {
  avatar_url: "https://cdn/a.jpg", full_name: "Acharya Ram", bio: "Old", title: "Vedic Astrologer",
  experience_years: "10", specialties: ["Vedic Kundali"], topics: ["Career & Job"], languages: ["Hindi"],
  consultation_fee: "800",
};
const change = (field: ProfileChange["field"], new_value: unknown, status: ProfileChange["status"] = "PENDING"): ProfileChange =>
  ({ id: field, field, new_value, status, created_at: "2026-12-17T10:00:00Z" });

describe("withPending", () => {
  it("shows the submitted value for fields waiting for review", () => {
    const f = withPending(live, [change("bio", "New bio"), change("topics", ["Health", "Marriage"]), change("experience_years", 12)]);
    expect(f.bio).toBe("New bio");
    expect(f.topics).toEqual(["Health", "Marriage"]);
    expect(f.experience_years).toBe("12");
    expect(f.full_name).toBe("Acharya Ram");
  });

  it("ignores rejected changes", () => {
    expect(withPending(live, [change("avatar_url", "https://cdn/b.jpg", "REJECTED")]).avatar_url).toBe("https://cdn/a.jpg");
  });
});

describe("astrology service lists", () => {
  it("have no duplicates and include the new methods and topics", () => {
    for (const list of [ASTROLOGY_METHODS, CONSULTATION_TOPICS, CONSULTATION_LANGUAGES]) {
      expect(new Set(list).size).toBe(list.length);
    }
    expect(ASTROLOGY_METHODS).toContain("Kundli Matching (Gun Milan)");
    expect(ASTROLOGY_METHODS).toContain("Lal Kitab");
    expect(CONSULTATION_TOPICS).toContain("Love & Relationships");
  });
});
