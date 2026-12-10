import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, CalendarClock, Clock, MessageSquare, Lock } from "lucide-react";
import { MAROON, SERIF, SANS } from "@ishavya/shared-config/theme";
import type { Astrologer } from "@visual/components/consult/AstrologerCard";
import { formatSlotRange, mergeConsecutiveBookings, type SlotBooking } from "@visual/components/consult/slotTime";

interface YourBookingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookings: SlotBooking[];
  astrologers: Astrologer[];
  onStartChat: (astro: Astrologer, booking: SlotBooking) => void;
}

function formatCountdown(ms: number) {
  const totalSecs = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function YourBookingsModal({
  isOpen,
  onClose,
  bookings,
  astrologers,
  onStartChat,
}: YourBookingsModalProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isOpen) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const ONE_HOUR_MS = 60 * 60 * 1000;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      style={{ fontFamily: SANS }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#FCFAF7] rounded-3xl border border-amber-900/15 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-4 flex items-center justify-between text-white shrink-0"
          style={{ background: `linear-gradient(135deg, ${MAROON}, #4D1418)` }}
        >
          <div className="flex items-center gap-2.5">
            <CalendarClock size={18} className="text-amber-300" />
            <div>
              <h2 className="text-base font-bold leading-tight" style={{ fontFamily: SERIF }}>
                Your Bookings
              </h2>
              <p className="text-[11px] text-amber-100/80">
                Confirmed 30-minute consultation slots (IST)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3.5">
          {bookings.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-amber-900/10 space-y-2">
              <CalendarClock size={28} className="mx-auto text-amber-900/30" />
              <p className="text-sm font-bold text-[#5B1F24]">No Upcoming Bookings</p>
              <p className="text-xs text-amber-900/60">
                Select any astrologer and click Book Slot to schedule your consultation.
              </p>
            </div>
          ) : (
            mergeConsecutiveBookings(bookings).map((b) => {
              const slotCount = b.slots?.length || 1;
              const astro = astrologers.find((a) => a.id === b.astrologerId);
              const startMs = new Date(b.slotStart).getTime();
              const endMs = new Date(b.slotEnd).getTime();
              const msLeft = startMs - now;
              const slotLive = msLeft <= 0 && now < endMs;
              const withinOneHour = msLeft > 0 && msLeft <= ONE_HOUR_MS;
              const countdown = formatCountdown(msLeft);

              return (
                <div
                  key={b.id}
                  className="p-4 rounded-2xl bg-white border border-amber-900/15 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={
                          astro?.avatar ||
                          "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80&fm=webp"
                        }
                        alt={astro?.name || "Astrologer"}
                        className="w-11 h-11 rounded-2xl object-cover border border-amber-900/15 shrink-0" loading="lazy" decoding="async"
                      />
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#5B1F24] truncate" style={{ fontFamily: SERIF }}>
                          {astro?.name || "Vedic Scholar"}
                        </h4>
                        <p className="text-[11px] font-semibold text-amber-900/60">
                          {formatSlotRange(b.slotStart, b.slotEnd)} IST
                          {slotCount > 1 ? ` · ${slotCount * 30} min (${slotCount} slots)` : ""}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                        slotLive
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                          : "bg-amber-50 text-amber-900 border border-amber-200"
                      }`}
                    >
                      {slotLive ? "Live Now" : "Scheduled"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-amber-900/10">
                    <div className="text-[11px] font-semibold text-amber-900/75 flex items-center gap-1.5">
                      {slotLive ? (
                        <>
                          <Clock size={13} className="text-amber-600 shrink-0" />
                          <span className="text-emerald-700 font-bold">Slot is active now — join your chat!</span>
                        </>
                      ) : withinOneHour ? (
                        <>
                          <Clock size={13} className="text-amber-600 shrink-0" />
                          <span className="text-[#5B1F24] font-bold font-mono">
                            Starts in {countdown}
                          </span>
                        </>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      disabled={!slotLive}
                      onClick={() => {
                        if (!slotLive || !astro) return;
                        onClose();
                        onStartChat(astro, b);
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 ${
                        slotLive
                          ? "bg-[#5B1F24] text-white hover:bg-[#78282E] shadow-md active:scale-95 cursor-pointer"
                          : "bg-stone-200 text-stone-500 cursor-not-allowed opacity-70"
                      }`}
                    >
                      {slotLive ? (
                        <>
                          <MessageSquare size={13} />
                          <span>Start Chat</span>
                        </>
                      ) : (
                        <>
                          <Lock size={13} />
                          <span>{withinOneHour ? `Wait ${countdown}` : "Chat Locked"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
