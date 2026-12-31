// Where a customer's booking with an astrologer stands, for the card's button:
// booked for later, starting soon (a countdown in the last 30 minutes), or
// running now ("Chat now", or "Continue chat" once the chat has started).
import type { SlotBooking } from "./slotTime";

export const SOON_MS = 30 * 60 * 1000;

export type BookingPhase = "later" | "soon" | "live";

const startOf = (b: SlotBooking) => new Date(b.slotStart).getTime();
const endOf = (b: SlotBooking) => new Date(b.slotEnd).getTime();

/** The customer's next booking with this astrologer that hasn't ended. */
export function nextBookingFor(bookings: SlotBooking[], astrologerId: string, now = Date.now()): SlotBooking | null {
  return bookings
    .filter(b => b.astrologerId === astrologerId && endOf(b) > now)
    .sort((a, b) => startOf(a) - startOf(b))[0] || null;
}

export function bookingPhase(b: SlotBooking, now = Date.now()): { phase: BookingPhase; msToStart: number } {
  const msToStart = startOf(b) - now;
  if (msToStart <= 0 && now < endOf(b)) return { phase: "live", msToStart: 0 };
  if (msToStart <= SOON_MS) return { phase: "soon", msToStart };
  return { phase: "later", msToStart };
}

/** 754000 → "12:34". */
export function mmss(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
