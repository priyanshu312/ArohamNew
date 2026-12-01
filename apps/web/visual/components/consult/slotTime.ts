// Slots are published in IST, so they are always shown in IST whatever the
// visitor's own timezone is.
const IST = "Asia/Kolkata";

export interface SlotBooking {
  id: string;
  astrologerId: string;
  slotStart: string;
  slotEnd: string;
  chatSessionId?: string | null;
  chatOngoing?: boolean;
  slots?: SlotBooking[];
}

export function mergeConsecutiveSlots<T extends { start: string; end: string }>(
  slots: T[],
  sameGroup: (a: T, b: T) => boolean = () => true,
): Array<T & { count: number }> {
  if (!slots.length) return [];
  const sorted = [...slots].sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  const out: Array<T & { count: number }> = [];
  for (const s of sorted) {
    const match = [...out].reverse().find(
      (prev) =>
        sameGroup(prev, s) &&
        Math.abs(new Date(prev.end).getTime() - new Date(s.start).getTime()) < 1000,
    );
    if (match) {
      match.end = s.end;
      match.count += 1;
    } else {
      out.push({ ...s, count: 1 });
    }
  }
  return out;
}

export function mergeConsecutiveBookings(bookings: SlotBooking[]): SlotBooking[] {
  if (!bookings.length) return [];
  const sorted = [...bookings].sort(
    (a, b) => new Date(a.slotStart).getTime() - new Date(b.slotStart).getTime(),
  );
  const out: SlotBooking[] = [];
  for (const b of sorted) {
    const match = [...out].reverse().find(
      (prev) =>
        prev.astrologerId === b.astrologerId &&
        Math.abs(new Date(prev.slotEnd).getTime() - new Date(b.slotStart).getTime()) < 1000,
    );
    if (match) {
      match.slotEnd = b.slotEnd;
      match.chatSessionId = match.chatSessionId || b.chatSessionId;
      match.chatOngoing = Boolean(match.chatOngoing || b.chatOngoing);
      match.slots = [...(match.slots || []), b];
    } else {
      out.push({ ...b, slots: [b] });
    }
  }
  return out;
}

export const istDayKey = (iso: string) =>
  new Date(iso).toLocaleDateString("en-CA", { timeZone: IST }); // 2026-09-25

export const formatSlotDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { timeZone: IST, weekday: "short", day: "numeric", month: "short" });

export const formatSlotTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit" });

export const formatSlotRange = (start: string, end: string) =>
  `${formatSlotDay(start)}, ${formatSlotTime(start)} – ${formatSlotTime(end)}`;
