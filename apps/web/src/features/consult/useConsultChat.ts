// The open consultation chat: opening a paid slot's chat, live messages over
// the WebSocket, sending, and ending the session.
import { useEffect, useState } from "react";
import { useAuth } from "@ishavya/shared-auth";
import { useProducts } from "@ishavya/shared-hooks/useProducts";
import { generateUUID } from "@ishavya/shared-utils/uuid";
import { useConsultSocket } from "@/hooks/useConsultSocket";
import { localStore } from "@/lib/storage";
import { createChatSession, endChatSession, getChatSession, listChatMessages, openBookedChat, sendChatMessage } from "./api";
import { pendingMessage, toChatMessage, upsertMessage, withPending } from "./chatMessages";
import type { Astrologer, ChatMessage, SlotBooking } from "./types";

/** The slot of a (possibly merged) booking that is running now. */
export function activeSlotOf(booking: SlotBooking, now = Date.now()): SlotBooking {
  return (
    booking.slots?.find(s => now >= new Date(s.slotStart).getTime() && now < new Date(s.slotEnd).getTime()) ||
    booking
  );
}

export type OpenChatOutcome = { ok: true } | { ok: false; message: string };

export function useConsultChat({ onBookingsChanged }: { onBookingsChanged: () => void }) {
  const { isLoggedIn, user } = useAuth();
  const { products } = useProducts();
  const findProduct = (slug: string) => products.find(p => p.slug === slug);
  const format = (m: any) => toChatMessage(m, findProduct);

  const [session, setSession] = useState<any>(null);
  const [astrologer, setAstrologer] = useState<Astrologer | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  // When the booked slot running now ends (ISO), for the chat's countdown.
  const [slotEndsAt, setSlotEndsAt] = useState<string | null>(null);

  // The server checks the slot is running and creates (or reuses) its chat.
  const openForBooking = async (astro: Astrologer, booking: SlotBooking): Promise<OpenChatOutcome> => {
    try {
      const slot = activeSlotOf(booking);
      const opened = await openBookedChat(slot.id);
      // A merged booking runs to its last back-to-back slot.
      setSlotEndsAt(booking.slotEnd || slot.slotEnd);
      setAstrologer(astro);
      setSession(opened);
      setMessages([]);
      return { ok: true };
    } catch (e: any) {
      return { ok: false, message: e?.message || "Could not open the chat. Please try again." };
    } finally {
      onBookingsChanged();
    }
  };

  // Per-minute "chat now" with an online astrologer, without a booked slot.
  // Not offered at launch (FEATURE_LIVE_CHAT); kept so it can come back.
  const startLiveChat = async (astro: Astrologer) => {
    if (!user?.id) return;
    const draft = {
      id: generateUUID(),
      user_id: user.id,
      astrologer_id: astro.id,
      status: "pending",
      topic: "Vedic Kundali & Horoscope",
      created_at: new Date().toISOString(),
    };
    setSlotEndsAt(null);
    setAstrologer(astro);
    setSession(draft);
    setMessages([]);
    let active: any = draft;
    try {
      const saved = await createChatSession(draft);
      if (saved) { active = saved; setSession(saved); }
    } catch (e) {
      console.error("Could not start the chat", e);
    }
    // The astrologer dashboard on this device picks up the newest chat from here.
    localStore.set("Ishavya_latest_live_session", active);
    window.dispatchEvent(new Event("storage"));
  };

  const send = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || !session || !astrologer) return;
    const pending = pendingMessage(text);
    setMessages(prev => [...prev, pending]);
    if (!textToSend) setInput("");
    try {
      const saved = await sendChatMessage(session.id, text);
      if (saved) setMessages(prev => upsertMessage(prev, format(saved), pending.id));
    } catch (e) {
      // The message stays on screen as typed; the next load of the chat
      // shows whether the server has it.
      console.error("Chat message failed", e);
    }
  };

  useConsultSocket(Boolean(isLoggedIn && user?.id), (type, data) => {
    if (type === "session:status" && data?.session?.id && data.session.id === session?.id) {
      setSession((prev: any) => (prev ? { ...prev, ...data.session } : prev));
    }
    if (type === "chat:message" && data?.sessionId === session?.id && data?.message) {
      setMessages(prev => upsertMessage(prev, format(data.message)));
    }
  });

  // When a chat opens: its current status and history. Live updates then
  // arrive over the socket.
  useEffect(() => {
    if (!session?.id) return;
    let cancelled = false;
    (async () => {
      try {
        const latest = await getChatSession(session.id);
        if (!cancelled && latest && latest.status !== session.status) {
          setSession((prev: any) => (prev ? { ...prev, status: latest.status } : null));
        }
      } catch { /* the socket will bring status changes */ }
      try {
        const rows = await listChatMessages(session.id);
        if (!cancelled) setMessages(prev => withPending(rows.map(format), prev));
      } catch { /* shown empty; new messages still arrive */ }
    })();
    return () => { cancelled = true; };
  }, [session?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const end = async () => {
    if (!session?.id) return;
    const endedAt = new Date().toISOString();
    setSession((prev: any) => (prev ? { ...prev, status: "completed", ended_at: endedAt } : null));
    try {
      await endChatSession(session.id, endedAt);
    } catch (e) {
      console.error("Ending the chat failed", e);
    }
    onBookingsChanged();
  };

  const close = () => { setSession(null); setAstrologer(null); };

  return { session, astrologer, messages, input, setInput, send, end, close, openForBooking, startLiveChat, slotEndsAt };
}
