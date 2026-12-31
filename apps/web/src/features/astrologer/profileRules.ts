// The limits on an astrologer's profile, checked before saving so the
// astrologer sees the problem at once. The backend checks the same limits
// (LIMITS in backend/services/astrologerProfile.js): keep the two in step.
import type { ProfileForm } from "./useProfileEditor";

export const PROFILE_LIMITS = {
  name: [2, 80],
  title: [3, 120],
  bio: [150, 2000],
  experience: [0, 80],
  fee: [100, 100000],
} as const;

const LIST_KEYS = ["specialties", "topics", "languages"] as const;
type Key = keyof ProfileForm;

const same = (k: Key, a: ProfileForm, b: ProfileForm) =>
  (LIST_KEYS as readonly string[]).includes(k)
    ? [...(a[k] as string[])].sort().join("\u0000") === [...(b[k] as string[])].sort().join("\u0000")
    : String(a[k] ?? "").trim() === String(b[k] ?? "").trim();

/** The fields the astrologer changed since the profile was loaded. */
export function changedFields(form: ProfileForm, base: ProfileForm): Key[] {
  return (Object.keys(form) as Key[]).filter((k) => !same(k, form, base));
}

const outside = (n: number, [lo, hi]: readonly [number, number]) => n < lo || n > hi;

/** The first problem with the changed fields, or "" when they can be saved. */
export function profileFormError(form: ProfileForm, fields: Key[]): string {
  const has = (k: Key) => fields.includes(k);
  const len = (k: Key) => String(form[k] ?? "").trim().length;
  const L = PROFILE_LIMITS;

  if (has("full_name") && outside(len("full_name"), L.name)) return `Your display name must be ${L.name[0]} to ${L.name[1]} characters.`;
  if (has("title") && outside(len("title"), L.title)) return `Your title must be ${L.title[0]} to ${L.title[1]} characters, e.g. "Vedic Astrologer".`;
  if (has("bio")) {
    const n = len("bio");
    if (n < L.bio[0]) return `Please write a bio of at least ${L.bio[0]} characters (${n} so far). Customers read it before booking.`;
    if (n > L.bio[1]) return `Your bio can be up to ${L.bio[1].toLocaleString("en-IN")} characters (${n} now).`;
  }
  if (has("experience_years")) {
    const raw = form.experience_years.trim();
    const n = Number(raw);
    if (raw === "" || !Number.isInteger(n) || outside(n, L.experience)) {
      return `Experience must be a whole number of years from ${L.experience[0]} to ${L.experience[1]}.`;
    }
  }
  if (has("consultation_fee")) {
    const n = Number(form.consultation_fee.trim());
    if (!Number.isInteger(n) || outside(n, L.fee)) return "Your fee must be between ₹100 and ₹1,00,000 per 30-minute slot.";
  }
  if (has("specialties") && form.specialties.length === 0) return "Please select at least one method you practise.";
  if (has("topics") && form.topics.length === 0) return "Please select at least one topic you help with.";
  if (has("languages") && form.languages.length === 0) return "Please select at least one language.";
  return "";
}
