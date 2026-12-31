// Consultation server calls: astrologers, slots, bookings and chats.
import { api } from "@ishavya/shared-api";
import { mergeConsecutiveBookings } from "./slotTime";
import { toAstrologer, toAstrologerList } from "./astrologers";
import type { Astrologer, Slot, SlotBooking } from "./types";

// Render's free plan sleeps; the first call after a quiet spell is slow.
const SLOW = { timeoutMs: 45000 };

export async function listAstrologers(): Promise<Astrologer[]> {
  const res = await api("/consult/astrologers");
  if (!Array.isArray(res?.astrologers)) throw new Error("Could not load astrologers.");
  return toAstrologerList(res.astrologers);
}

/** One astrologer customers can see, or null (not found, or not listed). */
export async function getAstrologer(id: string): Promise<Astrologer | null> {
  try {
    const res = await api(`/consult/astrologers/${encodeURIComponent(id)}`, SLOW);
    return res?.astrologer ? toAstrologer(res.astrologer) : null;
  } catch (e: any) {
    if (/not found/i.test(String(e?.message))) return null;
    throw e;
  }
}

export async function listMyBookings(): Promise<SlotBooking[]> {
  const data = await api("/consult/bookings/mine", SLOW);
  return mergeConsecutiveBookings(data?.bookings || []);
}

export async function listSlots(astrologerId: string): Promise<{ slots: Slot[]; fee: number | null }> {
  const data = await api(`/consult/astrologers/${astrologerId}/slots`, SLOW);
  return { slots: data?.slots || [], fee: Number(data?.fee) || null };
}

export interface SlotBookingOrder {
  bookingId: string;
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  slotStart: string;
  slotEnd: string;
  slots?: Slot[];
}

/** Holds the slots for 15 minutes and opens a Razorpay order for them. */
export function createSlotBooking(astrologerId: string, slotStarts: string[]): Promise<SlotBookingOrder> {
  return api("/consult/bookings", { method: "POST", body: JSON.stringify({ astrologerId, slotStarts }) });
}

/** Frees held slots when the customer backs out of paying. */
export function releaseSlotBooking(bookingId: string): Promise<unknown> {
  return api(`/consult/bookings/${bookingId}/release`, { method: "POST" });
}

export function verifySlotBooking(bookingId: string, payment: Record<string, string>): Promise<unknown> {
  return api(`/consult/bookings/${bookingId}/verify`, { method: "POST", body: JSON.stringify(payment) });
}

/** The chat for a paid slot that is running now (created on first open). */
export async function openBookedChat(slotId: string): Promise<any> {
  const { session } = await api(`/consult/bookings/${slotId}/chat`, { method: "POST" });
  return session;
}

/** Opens (or reuses the customer's lifetime thread with) a per-minute chat. */
export async function createChatSession(session: Record<string, unknown>): Promise<any | null> {
  const res = await api("/consult/sessions", { method: "POST", body: JSON.stringify(session) });
  return res?.session ?? null;
}

export async function listChatSessions(): Promise<any[]> {
  const res = await api("/consult/sessions");
  return Array.isArray(res?.sessions) ? res.sessions : [];
}

export async function getChatSession(sessionId: string): Promise<any | null> {
  const res = await api(`/consult/sessions/${sessionId}`);
  return res?.session ?? null;
}

export async function listChatMessages(sessionId: string): Promise<any[]> {
  const res = await api(`/consult/sessions/${sessionId}/messages`);
  return Array.isArray(res?.messages) ? res.messages : [];
}

export async function sendChatMessage(sessionId: string, text: string): Promise<any | null> {
  const res = await api(`/consult/sessions/${sessionId}/messages`, { method: "POST", body: JSON.stringify({ text }) });
  return res?.message ?? null;
}

export function endChatSession(sessionId: string, endedAt: string): Promise<unknown> {
  return api(`/consult/sessions/${sessionId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "completed", ended_at: endedAt }),
  });
}
