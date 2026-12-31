// The astrologer list: from the server's rows to what the consult page shows.
import type { Astrologer } from "./types";
import { FEATURE_ONLINE_STATUS } from "@/config/features";

/** Reviews needed before a rating shows. Below it the card says "New": the
 *  column defaults to 5.0, which isn't a rating anyone gave. Same rule as the
 *  admin portal (admin/server/services/astrologerService.js). */
export const MIN_REVIEWS = 3;

const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80&fm=webp";

/** An astrologer who hasn't finished onboarding has no bio yet. */
export const hasCompletedProfile = (a: { bio?: string | null }) =>
  !!a.bio && a.bio !== "PENDING_WIZARD_COMPLETION" && a.bio.trim() !== "";

export function toAstrologer(row: any): Astrologer {
  return {
    id: row.id,
    name: row.full_name || row.name || "Acharya Astrologer",
    title: row.title || "Senior Vedic Jyotish Master",
    // No invented figures: missing experience, rating or consultations show
    // as nothing rather than a made-up number.
    experience: Number(row.experience_years) > 0 ? `${Number(row.experience_years)}+ yrs` : "",
    rating: Number(row.reviews_count) >= MIN_REVIEWS ? Number(row.rating) || 0 : 0,
    reviews: Number(row.reviews_count) || 0,
    consultations: Number(row.consultations_count) || 0,
    specialties: [...new Set<string>(
      (row.specialties || ["Vedic Kundali", "Gemstones"])
        .flatMap((s: string) => String(s).split(","))
        .map((s: string) => s.trim())
        .filter(Boolean)
    )],
    topics: Array.isArray(row.topics) ? row.topics.map(String) : [],
    languages: row.languages || ["Hindi", "English"],
    avatar: row.avatar_url || DEFAULT_AVATAR,
    status: row.is_online !== false ? "online" : "offline",
    pricePerMin: Number(row.price_per_min) || 20,
    bio: row.bio,
    lastActiveAt: row.last_active_at,
    isPremium: !!row.is_premium,
    consultationFee: Number(row.consultation_fee) || 500,
  };
}

/** Listed astrologers: onboarded and not blocked. */
export function toAstrologerList(rows: any[]): Astrologer[] {
  return rows.filter(r => hasCompletedProfile(r) && r.status !== "BLOCKED").map(toAstrologer);
}

/** The hero's topic chips and search box. */
/** The consult list's filters, as the sidebar and search box set them. */
export interface AstroFilters {
  q: string;
  online: boolean;
  skills: string[];
  langs: string[];
  sort: "rec" | "rating" | "exp" | "low" | "high";
}
export const NO_FILTERS: AstroFilters = { q: "", online: false, skills: [], langs: [], sort: "rec" };

/** "22+ yrs" → 22. */
export const years = (a: Astrologer) => parseInt(a.experience, 10) || 0;
/** What one 30-minute slot costs. */
export const slotFee = (a: Astrologer, fallback: number) => a.consultationFee || fallback;

const STATUS_ORDER = { online: 0, busy: 1, offline: 2 } as const;

/** Whether any astrologer has a rating yet (else "Highest rated" means nothing). */
export const hasRatings = (list: Astrologer[]) => list.some(a => a.rating > 0);

export function filterAndSortAstrologers(
  list: Astrologer[], f: AstroFilters, defaultFee: number, byStatus: boolean = FEATURE_ONLINE_STATUS,
): Astrologer[] {
  const words = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const kept = list.filter(a => {
    const hay = [a.name, a.title, ...a.specialties, ...(a.topics || []), ...a.languages].join(" ").toLowerCase();
    if (words.some(w => !hay.includes(w))) return false;
    if (byStatus && f.online && a.status !== "online") return false;
    if (f.skills.length && !a.specialties.some(s => f.skills.includes(s))) return false;
    if (f.langs.length && !a.languages.some(l => f.langs.includes(l))) return false;
    return true;
  });
  const fee = (a: Astrologer) => slotFee(a, defaultFee);
  const by = {
    // Online first only while online status is shown (FEATURE_ONLINE_STATUS).
    rec: (a: Astrologer, b: Astrologer) => (byStatus ? STATUS_ORDER[a.status] - STATUS_ORDER[b.status] : 0) || b.rating - a.rating || years(b) - years(a),
    rating: (a: Astrologer, b: Astrologer) => b.rating - a.rating || b.consultations - a.consultations,
    exp: (a: Astrologer, b: Astrologer) => years(b) - years(a),
    low: (a: Astrologer, b: Astrologer) => fee(a) - fee(b),
    high: (a: Astrologer, b: Astrologer) => fee(b) - fee(a),
  }[f.sort];
  return [...kept].sort(by);
}

/** Every value of one field across the list, most common first. */
export function optionsOf(list: Astrologer[], pick: (a: Astrologer) => string[]): { value: string; count: number }[] {
  const counts = new Map<string, number>();
  list.forEach(a => new Set(pick(a)).forEach(v => counts.set(v, (counts.get(v) || 0) + 1)));
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}
