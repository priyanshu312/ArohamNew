// Free Kundli PDF (backend/routes/kundli.js): signed-in users, one per account.
import { api, apiBlob } from "@ishavya/shared-api";

/** "done": had their free report. "pending": one is being made. null: can make one. */
export type KundliStatus = "done" | "pending" | null;

export type Gender = "Male" | "Female";

/** A place the person picked from the suggestions. */
export interface PlaceMatch {
  label: string;
  lat: number;
  lon: number;
}

export interface BirthDetails {
  name: string;
  gender: Gender;
  /** As the date input gives it: YYYY-MM-DD. */
  date: string;
  /** As the time input gives it: HH:MM, 24-hour. */
  time: string;
  /** What they typed in the place box. */
  place: string;
  /** The suggestion they picked. Required: a wrong town means a wrong chart. */
  pick: PlaceMatch | null;
}

export const EMPTY_BIRTH: BirthDetails = { name: "", gender: "Male", date: "", time: "", place: "", pick: null };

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
  if (!d.pick) return "Please pick your place of birth from the list.";
  return null;
}

/** The body the backend expects (date as DD/MM/YYYY, and the picked place's coordinates). */
export function toRequest(d: BirthDetails) {
  const [y, m, day] = d.date.split("-");
  const place = d.pick ? { location: d.pick.label, lat: d.pick.lat, lon: d.pick.lon } : { location: d.place.trim() };
  return { name: d.name.trim(), gender: d.gender, ...place, date: `${day}/${m}/${y}`, time: d.time };
}

// ── Place suggestions ────────────────────────────────────────────────────────
// Looked up from the customer's browser: the free OpenStreetMap geocoders
// refuse Render's servers. Photon first, Nominatim if Photon fails.
const PHOTON = "https://photon.komoot.io/api/";
const NOMINATIM = "https://nominatim.openstreetmap.org/search";
// Settlements first, then districts and other areas, then anything else.
const PLACE_RANK: Record<string, number> = { city: 0, town: 0, village: 1, hamlet: 2, suburb: 2, county: 3, district: 3, state_district: 3, administrative: 3 };

interface RawPlace { lat: number; lon: number; kind?: string; name?: string; state?: string; country?: string }

/** Ranked, labelled, without repeats, at most 5. */
export function toMatches(raw: RawPlace[]): PlaceMatch[] {
  const seen = new Set<string>();
  return raw
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => Number.isFinite(p.lat) && Number.isFinite(p.lon) && p.name)
    .sort((a, b) => (PLACE_RANK[a.p.kind ?? ""] ?? 4) - (PLACE_RANK[b.p.kind ?? ""] ?? 4) || a.i - b.i)
    .map(({ p }) => ({ label: [...new Set([p.name, p.state, p.country].filter(Boolean))].join(", "), lat: p.lat, lon: p.lon }))
    .filter(m => (seen.has(m.label) ? false : (seen.add(m.label), true)))
    .slice(0, 5);
}

async function photon(q: string, signal?: AbortSignal): Promise<RawPlace[]> {
  const res = await fetch(`${PHOTON}?q=${encodeURIComponent(q)}&limit=8&lang=en`, { signal });
  if (!res.ok) throw new Error(`Photon ${res.status}`);
  const data = await res.json();
  return (data?.features || []).map((f: any) => ({
    lon: Number(f?.geometry?.coordinates?.[0]), lat: Number(f?.geometry?.coordinates?.[1]),
    kind: f?.properties?.osm_value || f?.properties?.type, name: f?.properties?.name, state: f?.properties?.state, country: f?.properties?.country,
  }));
}

async function nominatim(q: string, signal?: AbortSignal): Promise<RawPlace[]> {
  const res = await fetch(`${NOMINATIM}?q=${encodeURIComponent(q)}&format=jsonv2&limit=8&accept-language=en&addressdetails=1`, { signal });
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);
  const data = await res.json();
  return (Array.isArray(data) ? data : []).map((r: any) => ({
    lat: Number(r.lat), lon: Number(r.lon), kind: r.addresstype || r.type, name: r.name, state: r.address?.state, country: r.address?.country,
  }));
}

/** Suggestions for what they've typed. Throws only if both lookups fail. */
export async function searchPlaces(q: string, signal?: AbortSignal): Promise<PlaceMatch[]> {
  try {
    return toMatches(await photon(q, signal));
  } catch (e: any) {
    if (e?.name === "AbortError") throw e;
    return toMatches(await nominatim(q, signal));
  }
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
