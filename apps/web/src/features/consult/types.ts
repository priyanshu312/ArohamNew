// Shapes the consult screens share.
export type { SlotBooking } from "./slotTime";

export interface Astrologer {
  id: string;
  name: string;
  title: string;
  experience: string;
  /** 0 until they have enough reviews (MIN_REVIEWS); cards then say "New". */
  rating: number;
  /** How many customer reviews the rating is based on. */
  reviews?: number;
  consultations: number;
  specialties: string[];
  /** Life areas they help with (Marriage, Career & Job, …). */
  topics: string[];
  languages: string[];
  avatar: string;
  status: "online" | "busy" | "offline";
  pricePerMin: number;
  bio?: string;
  lastActiveAt?: string | null;
  workingHours?: { enabled: boolean; start: string; end: string } | null;
  // Premium astrologers are booked by paid 30-minute slot instead of "chat now".
  isPremium?: boolean;
  consultationFee?: number;
}

/** One message in a consultation chat, as the screens show it. */
export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  timestamp: string;
  created_at: string;
  recommendedProduct?: any;
  /** Kept when the recommended product is no longer sold (recommendedProduct is then null). */
  recommendedSlug?: string | null;
}

export interface Slot { start: string; end: string }
