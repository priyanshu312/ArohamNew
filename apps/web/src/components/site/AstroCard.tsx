// The agency astrologer card, for booked slots: photo with presence dot,
// rating, specialties, languages and experience, the slot fee, and
// "Book a slot". Props only: the page decides what booking and profile do.
import { DEFAULT_SLOT_FEE, type Astrologer } from "@/features/consult";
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
  onProfile?: (a: Astrologer) => void;
  /** Per-minute chat (FEATURE_LIVE_CHAT); shown only while they're online. */
  onChat?: (a: Astrologer) => void;
}

export function AstroCard({ astrologer: a, index, onBook, onProfile, onChat }: AstroCardProps) {
  const reveal = useReveal(index);
  const status = STATUS[a.status] ?? STATUS.offline;
  const chat = onChat && a.status === "online";
  const alone = !chat && !onProfile;
  return (
    <article ref={reveal.ref} className={`astro ${reveal.className}`} style={reveal.style} data-id={a.id}>
      <div className="astro-top">
        <span className={`mono ${status.cls}`.trim()}><img src={a.avatar} alt={a.name} loading="lazy" /></span>
        {a.rating > 0 && (
          <div className="rating">
            <b>{a.rating.toFixed(1)} <i>★</i></b>
            {a.consultations > 0 && `${a.consultations.toLocaleString("en-IN")} consultations`}
          </div>
        )}
      </div>
      <h4>{a.name}</h4>
      {a.specialties.length > 0 && <div className="skills">{a.specialties.slice(0, 3).join(" · ")}</div>}
      <div className="langs">{[a.languages.join(", "), a.experience].filter(Boolean).join(" · ")}</div>
      <div className="row">
        <span className="price"><b>{inr(a.consultationFee || DEFAULT_SLOT_FEE)}</b> / 30 min</span>
        <span className={`status ${status.cls}`.trim()}>{status.label}</span>
      </div>
      <div className="acts">
        <button type="button" className="pri" style={alone ? { gridColumn: "1 / -1" } : undefined} onClick={() => onBook(a)}>Book a slot</button>
        {chat ? (
          <button type="button" onClick={() => onChat!(a)}>Chat now</button>
        ) : onProfile ? (
          <button type="button" onClick={() => onProfile(a)}>Profile</button>
        ) : null}
      </div>
    </article>
  );
}
