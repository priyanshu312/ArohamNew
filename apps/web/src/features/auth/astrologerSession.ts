// What the astrologer side of the app expects after an astrologer signs in.
// Moved here unchanged from AuthPage; the astrologer dashboard still reads these keys.
import { localStore } from "@/lib/storage";

export function astrologerProfileFrom(astro: any) {
  return {
    id: astro.id,
    name: astro.full_name || astro.name || "Acharya Astrologer",
    title: astro.title || "Senior Vedic Jyotish Master",
    experience: `${astro.experience_years || 5}+ Years Exp`,
    rating: Number(astro.rating) || 5.0,
    consultations: astro.consultations_count || 0,
    specialties: astro.specialties || ["Vedic Kundali"],
    languages: astro.languages || ["Hindi", "English"],
    avatar: astro.avatar_url || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80&fm=webp",
    status: astro.is_online ? "online" : "offline",
    pricePerMin: Number(astro.price_per_min) || 20,
    bio: astro.bio || "",
  };
}

export function rememberAstrologer(astro: any, profile: ReturnType<typeof astrologerProfileFrom>) {
  try {
    const list: any[] = localStore.getJSON<any[]>("Ishavya_registered_astrologers") || [];
    const idx = list.findIndex((a) => a.id === astro.id);
    if (idx !== -1) list[idx] = { ...list[idx], ...profile };
    else list.unshift(profile);
    localStore.set("Ishavya_registered_astrologers", list);
    window.dispatchEvent(new Event("storage"));
  } catch {
    /* the dashboard reloads it from the server anyway */
  }
  if (profile.bio && profile.bio !== "PENDING_WIZARD_COMPLETION" && profile.bio.trim() !== "") {
    localStore.set(`Ishavya_astro_wizard_done_${astro.id}`, "true");
  }
}

/** Whether this astrologer's onboarding was approved, as last seen on this device. */
export function isAstrologerApproved(userId: string): boolean {
  const app: any =
    localStore.getJSON(`Ishavya_astro_onboarding_app_${userId}`) ||
    localStore.getJSON("Ishavya_astro_onboarding_app_current");
  if (!app) return false;
  const st = String(app.status || "").toUpperCase();
  return st === "APPROVED" || st === "ACTIVATED" || app.is_live === true;
}
