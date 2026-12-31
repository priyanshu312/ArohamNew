// The agency astrologer card, for booked slots: photo, rating (or "New"),
// specialties, languages and experience, the slot fee, and "Book a slot".
// When the customer has booked this astrologer, the button follows the
// booking instead: "Booked" with the time, a countdown in the last 30
// minutes, then "Chat now" (or "Continue chat"). Props only: the page decides
// what booking, joining and the profile do.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { DEFAULT_SLOT_FEE, bookingPhase, mmss, type Astrologer, type SlotBooking } from "@/features/consult";
import { formatSlotDay, formatSlotTime } from "@/features/consult/slotTime";
import { FEATURE_ONLINE_STATUS } from "@/config/features";
import { inr } from "./format";
import { useReveal } from "./useReveal";

const STATUS: Record<Astrologer["status"], { cls: string; label: string }> = {
  online: { cls: "", label: "● Online now" },
  busy: { cls: "busy", label: "● In a session" },
  offline: { cls: "off", label: "● Book ahead" },
};

export interface AstroCardProps {
  astrologer: Astrologer;
  index?: number;
  onBook: (a: Astrologer) => void;
  /** The astrologer's profile page. Makes the photo and name links. */
  profileHref?: string;
  onProfile?: (a: Astrologer) => void;
  /** Per-minute chat (FEATURE_LIVE_CHAT); shown only while they're online. */
  onChat?: (a: Astrologer) => void;
  /** The customer's next booking with this astrologer, if any. */
  booking?: SlotBooking | null;
  /** Opens the chat of a booking that is running now. */
  onJoin?: (a: Astrologer, booking: SlotBooking) => void;
  /** Shows the customer's bookings (the "Booked" button before the slot). */
  onViewBooking?: (a: Astrologer, booking: SlotBooking) => void;
}

/** The current time, every second while `active`, else every 30 seconds. */
function useTick(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), active ? 1000 : 30_000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

export function AstroCard({ astrologer: a, index, onBook, profileHref, onProfile, onChat, booking, onJoin, onViewBooking }: AstroCardProps) {
  const reveal = useReveal(index);
  const now = useTick(!!booking);
  const state = booking ? bookingPhase(booking, now) : null;
  const status = STATUS[a.status] ?? STATUS.offline;
  const chat = onChat && a.status === "online" && FEATURE_ONLINE_STATUS;
  const profile = profileHref || onProfile;
  const alone = !chat && !profile;

  const photo = <img src={a.avatar} alt={a.name} loading="lazy" />;
  const mono = `mono ${FEATURE_ONLINE_STATUS ? status.cls : "no-dot"}`.trim();

  let primary = (
    <button type="button" className="pri" style={alone ? { gridColumn: "1 / -1" } : undefined} onClick={() => onBook(a)}>Book a slot</button>
  );
  if (booking && state) {
    const label = state.phase === "live"
      ? (booking.chatOngoing ? "Continue chat" : "Chat now")
      : state.phase === "soon" ? `Starts in ${mmss(state.msToStart)}` : "Booked";
    const go = () => (state.phase === "live" ? onJoin?.(a, booking) : onViewBooking?.(a, booking));
    primary = (
      <button type="button" className={state.phase === "live" ? "pri live" : "pri booked"}
        style={alone ? { gridColumn: "1 / -1" } : undefined} onClick={go}
        aria-label={state.phase === "live" ? `${label} with ${a.name}` : `${label}: your session with ${a.name}, ${formatSlotDay(booking.slotStart)} ${formatSlotTime(booking.slotStart)}`}>
        {label}
      </button>
    );
  }

  return (
    <article ref={reveal.ref} className={`astro ${booking ? "has-booking " : ""}${reveal.className}`} style={reveal.style} data-id={a.id}>
      <div className="astro-top">
        <span className={mono}>{profileHref ? <Link to={profileHref} tabIndex={-1} aria-hidden="true">{photo}</Link> : photo}</span>
        {a.rating > 0 ? (
          <div className="rating">
            <b>{a.rating.toFixed(1)} <i>★</i></b>
            {a.consultations > 0 && `${a.consultations.toLocaleString("en-IN")} consultations`}
          </div>
        ) : (
          <div className="rating new"><b>New</b></div>
        )}
      </div>
      {booking && <span className="up-tag">Upcoming session</span>}
      <h4>{profileHref ? <Link to={profileHref}>{a.name}</Link> : a.name}</h4>
      {a.specialties.length > 0 && <div className="skills">{a.specialties.slice(0, 3).join(" · ")}</div>}
      <div className="langs">{[a.languages.join(", "), a.experience].filter(Boolean).join(" · ")}</div>
      <div className="row">
        <span className="price"><b>{inr(a.consultationFee || DEFAULT_SLOT_FEE)}</b> / 30 min</span>
        {booking ? (
          <span className="status booked">{formatSlotDay(booking.slotStart)}, {formatSlotTime(booking.slotStart)}</span>
        ) : FEATURE_ONLINE_STATUS ? (
          <span className={`status ${status.cls}`.trim()}>{status.label}</span>
        ) : null}
      </div>
      <div className="acts">
        {primary}
        {chat ? (
          <button type="button" onClick={() => onChat!(a)}>Chat now</button>
        ) : profileHref ? (
          <Link to={profileHref} className="sec-btn">Profile</Link>
        ) : onProfile ? (
          <button type="button" onClick={() => onProfile(a)}>Profile</button>
        ) : null}
      </div>
    </article>
  );
}
