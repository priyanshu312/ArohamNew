// Astrologer chat: swapping the optimistic copy of a sent message for the one
// the server saved. The saved copy can differ: contact details are hidden by
// the database (see config/chatSafety.ts), so the optimistic copy must never
// stay on screen or in local storage.

interface HasId { id: string }

/**
 * Replaces the optimistic message `tempId` with `saved`, keeping its place.
 * If the saved message already arrived (realtime or socket), that copy is
 * replaced instead, so it never shows twice.
 */
export function settleSentMessage<T extends HasId>(list: T[], tempId: string, saved: T): T[] {
  const out: T[] = [];
  let placed = false;
  for (const m of list) {
    if (m.id === tempId || m.id === saved.id) {
      if (!placed) {
        out.push(saved);
        placed = true;
      }
      continue;
    }
    out.push(m);
  }
  if (!placed) out.push(saved);
  return out;
}
