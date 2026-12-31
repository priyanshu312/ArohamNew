// Free Kundli PDF (backend/routes/kundli.js): signed-in users, one per account.
import { api, apiBlob } from "@ishavya/shared-api";

/** "done": had their free report. "pending": one is being made. null: can make one. */
export type KundliStatus = "done" | "pending" | null;

export type Gender = "Male" | "Female";

export interface BirthDetails {
  name: string;
  gender: Gender;
  /** As the date input gives it: YYYY-MM-DD. */
  date: string;
  /** As the time input gives it: HH:MM, 24-hour. */
  time: string;
  place: string;
}

export const EMPTY_BIRTH: BirthDetails = { name: "", gender: "Male", date: "", time: "", place: "" };

/** The same checks the backend makes, so most mistakes are caught before the wait. */
export function checkBirth(d: BirthDetails, today = new Date()): string | null {
  if (!d.date || !d.time || !d.place.trim()) return "Please fill in your date, time and place of birth.";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d.date);
  if (!m) return "Please choose your date of birth.";
  const [y, mo, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dob = new Date(y, mo - 1, day);
  if (dob.getFullYear() !== y || dob.getMonth() !== mo - 1 || dob.getDate() !== day) return "Please choose a real date.";
  if (y < 1900) return "The date of birth must be in 1900 or later.";
  if (dob > today) return "The date of birth can't be in the future.";
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.time)) return "Please enter the time as hours and minutes.";
  if (d.place.trim().length > 120) return "Please enter just the city and country.";
  return null;
}

/** The body the backend expects (date as DD/MM/YYYY). */
export function toRequest(d: BirthDetails) {
  const [y, m, day] = d.date.split("-");
  return { name: d.name.trim(), gender: d.gender, location: d.place.trim(), date: `${day}/${m}/${y}`, time: d.time };
}

export async function fetchKundliStatus(): Promise<KundliStatus> {
  const res = await api("/kundli/status", { timeoutMs: 20000 });
  return res?.status ?? null;
}

/** The PDF. Up to about a minute when others are making theirs too. */
export function generateKundli(d: BirthDetails): Promise<Blob> {
  return apiBlob("/kundli/generate", { method: "POST", body: JSON.stringify(toRequest(d)), timeoutMs: 120000 });
}

export function kundliFileName(name: string): string {
  return `Kundli-${name.trim().replace(/[^a-zA-Z0-9]+/g, "_") || "Ishavya"}.pdf`;
}

export function kundliErrorMessage(e: any): string {
  const status = e?.status;
  if (status === 401) return "Please sign in again to make your Kundli.";
  // The server's own words for these: wrong details, unknown place, already
  // made, busy, too many tries.
  if ([400, 409, 429, 502, 503].includes(status) && e?.message) return e.message;
  // Our own timeout has no HTTP status (the server's errors all do).
  if (!status && /timed out/i.test(String(e?.message))) return "It's taking longer than usual. Please try again in a minute.";
  return "Couldn't make your Kundli right now. Please try again.";
}
