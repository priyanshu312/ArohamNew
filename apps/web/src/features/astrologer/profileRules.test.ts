import { describe, expect, it } from "vitest";
import { changedFields, profileFormError } from "./profileRules";
import type { ProfileForm } from "./useProfileEditor";

const BIO = "I learned Vedic astrology from my guru in Varanasi and have practised for twelve years. I focus on career and marriage questions and explain your chart in simple words.";
const base: ProfileForm = {
  avatar_url: "https://cdn/a.jpg", full_name: "Acharya Ram", bio: BIO, title: "",
  experience_years: "10", specialties: ["Vedic Kundali"], topics: ["Career & Job"], languages: ["Hindi"],
  consultation_fee: "800",
};

describe("changedFields", () => {
  it("lists only what the astrologer changed, ignoring order in lists and outer spaces", () => {
    const form = { ...base, consultation_fee: "900", languages: ["Hindi"], bio: `${BIO}  ` };
    expect(changedFields(form, base)).toEqual(["consultation_fee"]);
    expect(changedFields({ ...base, topics: ["Health", "Career & Job"] }, { ...base, topics: ["Career & Job", "Health"] })).toEqual([]);
  });
});

describe("profileFormError", () => {
  it("doesn't block a fee change because of an old gap in another field", () => {
    const form = { ...base, consultation_fee: "900" };
    expect(profileFormError(form, changedFields(form, base))).toBe("");
  });

  it("asks for a 150-character bio and counts what was written", () => {
    expect(profileFormError({ ...base, bio: "Short bio" }, ["bio"])).toMatch(/at least 150 characters \(9 so far\)/);
  });

  it("checks the fee, experience, title and empty lists", () => {
    expect(profileFormError({ ...base, consultation_fee: "50" }, ["consultation_fee"])).toMatch(/₹100/);
    expect(profileFormError({ ...base, consultation_fee: "" }, ["consultation_fee"])).toMatch(/₹100/);
    expect(profileFormError({ ...base, experience_years: "2.5" }, ["experience_years"])).toMatch(/whole number/);
    expect(profileFormError({ ...base, title: "AB" }, ["title"])).toMatch(/3 to 120/);
    expect(profileFormError({ ...base, languages: [] }, ["languages"])).toMatch(/language/);
  });
});
