// The account's "Consultations" list: the customer's booked slots (back-to-back
// slots with one astrologer shown as one session), with who and when.
import { useAstrologers } from "./useAstrologers";
import { useMyBookings, useNow } from "./useMyBookings";
import { formatSlotRange, mergeConsecutiveBookings } from "./slotTime";

export interface ConsultationRow {
  id: string;
  astrologerName: string;
  avatar: string;
  when: string;
  state: "live" | "upcoming" | "done";
}

export function useMyConsultations() {
  const { bookings } = useMyBookings();
  const { astrologers } = useAstrologers();
  const now = useNow(30_000);

  const rows: ConsultationRow[] = mergeConsecutiveBookings(bookings)
    .map(b => {
      const a = astrologers.find(x => x.id === b.astrologerId);
      const start = new Date(b.slotStart).getTime();
      const end = new Date(b.slotEnd).getTime();
      return {
        id: b.id,
        astrologerName: a?.name || "Your astrologer",
        avatar: a?.avatar || "",
        when: formatSlotRange(b.slotStart, b.slotEnd),
        state: (now >= end ? "done" : now >= start || b.chatOngoing ? "live" : "upcoming") as ConsultationRow["state"],
        start,
      };
    })
    .sort((x, y) => x.start - y.start)
    .map(({ start: _s, ...row }) => row);

  return { rows, upcoming: rows.filter(r => r.state !== "done").length };
}
