// "Your bookings": paid slots, a countdown in the last hour, and "Chat now"
// once a slot is running ("Continue chat" if the chat already started).
// Agency modal style.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Astrologer } from "@/features/consult/types";
import { formatSlotRange, mergeConsecutiveBookings, type SlotBooking } from "@/features/consult/slotTime";

interface YourBookingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookings: SlotBooking[];
  astrologers: Astrologer[];
  onStartChat: (astro: Astrologer, booking: SlotBooking) => void;
}

const HOUR = 60 * 60 * 1000;
function countdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function YourBookingsModal({ isOpen, onClose, bookings, astrologers, onStartChat }: YourBookingsModalProps) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!isOpen) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [isOpen]);

  if (!isOpen) return null;
  const rows = mergeConsecutiveBookings(bookings);

  return createPortal(
    <div className="ish">
      <div className="modal open" onClick={onClose}>
        <div className="modal-box" role="dialog" aria-modal="true" aria-labelledby="bk-title" onClick={e => e.stopPropagation()}>
          <button type="button" className="x" aria-label="Close" onClick={onClose}>✕</button>
          <h3 id="bk-title">Your <em>bookings</em></h3>
          <p className="muted" style={{ fontSize: 14, margin: "6px 0 18px" }}>Your confirmed 30-minute slots (IST).</p>
          {!rows.length ? (
            <div className="empty" style={{ padding: "40px 20px" }}>
              <b style={{ fontSize: 20 }}>No upcoming bookings</b>
              <p className="muted">Choose an astrologer and book a slot.</p>
            </div>
          ) : rows.map(b => {
            const astro = astrologers.find(x => x.id === b.astrologerId);
            const start = new Date(b.slotStart).getTime();
            const end = new Date(b.slotEnd).getTime();
            const msLeft = start - now;
            const live = msLeft <= 0 && now < end;
            const soon = msLeft > 0 && msLeft <= HOUR;
            const count = b.slots?.length || 1;
            return (
              <div key={b.id} className="card" style={{ padding: 16, marginBottom: 10 }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  {astro?.avatar
                    ? <img src={astro.avatar} alt="" style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover", flex: "none" }} />
                    : <span className="avatar" style={{ width: 48, height: 48, fontSize: 18 }} aria-hidden="true">{(astro?.name || "A").charAt(0)}</span>}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <b style={{ display: "block" }}>{astro?.name || "Your astrologer"}</b>
                    <small className="muted">{formatSlotRange(b.slotStart, b.slotEnd)} IST{count > 1 ? ` · ${count * 30} min` : ""}</small>
                  </div>
                  <span className={live ? "pill ok" : "pill"}>{live ? "Live now" : "Scheduled"}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginTop: 12 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>
                    {live ? "Your slot is running. Join the chat." : soon ? `Starts in ${countdown(msLeft)}` : ""}
                  </span>
                  <button type="button" className={live ? "btn btn-dark btn-sm" : "btn btn-light btn-sm"} disabled={!live || !astro}
                    onClick={() => { if (!live || !astro) return; onClose(); onStartChat(astro, b); }}>
                    {live ? (b.chatOngoing ? "Continue chat" : "Chat now") : soon ? `Opens in ${countdown(msLeft)}` : "Opens at slot time"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );
}
