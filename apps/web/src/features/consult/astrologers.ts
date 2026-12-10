// The astrologer list: from the server's rows to what the consult page shows.
import type { Astrologer } from "./types";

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
    rating: Number(row.rating) || 0,
    consultations: Number(row.consultations_count) || 0,
    specialties: [...new Set<string>(
      (row.specialties || ["Vedic Kundali", "Gemstones"])
        .flatMap((s: string) => String(s).split(","))
        .map((s: string) => s.trim())
        .filter(Boolean)
    )],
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
export function filterAstrologers(list: Astrologer[], topic: string, query: string): Astrologer[] {
  const q = query.trim().toLowerCase();
  return list.filter(a => {
    const matchesTopic =
      topic === "All" ? true
      : topic === "Online Now" ? a.status === "online"
      : a.specialties.some(s => s.toLowerCase().includes(topic.toLowerCase()));
    const matchesSearch = !q || a.name.toLowerCase().includes(q) || a.title.toLowerCase().includes(q);
    return matchesTopic && matchesSearch;
  });
}
