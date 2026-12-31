// Chat messages: from server rows to screen messages, and merging live and
// optimistic messages without showing one twice.
import type { ChatMessage } from "./types";

/** Sent by the server when a chat opens; the past-chats view leaves it out. */
export const WELCOME_TEXT = "Namaste! Astrologer will join your chat soon.";

const clock = (iso?: string) =>
  new Date(iso || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export function toChatMessage(m: any, findProduct: (slug: string) => any): ChatMessage {
  return {
    id: m.id,
    sender: m.sender || m.sender_type || "user",
    text: m.text || m.message_text || "",
    timestamp: clock(m.created_at),
    created_at: m.created_at || new Date().toISOString(),
    recommendedProduct: m.recommended_product_slug ? findProduct(m.recommended_product_slug) || null : null,
    recommendedSlug: m.recommended_product_slug || null,
  };
}

/** A message typed here and not yet saved. Its id starts with "msg-". */
export function pendingMessage(text: string): ChatMessage {
  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sender: "user",
    text,
    timestamp: clock(),
    created_at: new Date().toISOString(),
  };
}

const isPending = (m: ChatMessage) => String(m.id).startsWith("msg-");
const sameText = (a: ChatMessage, b: ChatMessage) => a.sender === b.sender && a.text?.trim() === b.text?.trim();

/** Adds a saved message, replacing the pending copy it confirms (if any). */
export function upsertMessage(prev: ChatMessage[], incoming: ChatMessage, tempId?: string): ChatMessage[] {
  if (prev.some(x => x.id === incoming.id)) {
    return tempId ? prev.filter(x => x.id !== tempId) : prev;
  }
  const matchIdx = prev.findIndex(x => (tempId && x.id === tempId) || (isPending(x) && sameText(x, incoming)));
  if (matchIdx !== -1) {
    const copy = [...prev];
    copy[matchIdx] = incoming;
    return copy;
  }
  return [...prev, incoming];
}

/** The server's messages, plus any typed here that it hasn't saved yet. */
export function withPending(saved: ChatMessage[], prev: ChatMessage[]): ChatMessage[] {
  const pending = prev.filter(x => isPending(x) && !saved.some(f => sameText(f, x)));
  return [...saved, ...pending];
}
