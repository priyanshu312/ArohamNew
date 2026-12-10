// Book one or more 30-minute slots with an astrologer, in the agency modal
// style: pick a day, pick times, review, pay. Logic is in useSlotBooking.
import { createPortal } from "react-dom";
import { useSlotBooking, type Astrologer } from "@/features/consult";
import { formatSlotDay, formatSlotTime, formatSlotRange, mergeConsecutiveSlots } from "@/features/consult/slotTime";
import { inr } from "@/components/site/format";

interface BookSlotModalProps {
  astrologer: Astrologer | null;
  onClose: () => void;
  onBooked: () => void;
}

const label: React.CSSProperties = { fontSize: 12, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--muted)", margin: "18px 0 10px" };

export function BookSlotModal({ astrologer: a, onClose, onBooked }: BookSlotModalProps) {
  const {
    fee, pricePerSlot, isLoading: loading, error, days, day, setDay, daySlots, pickedSlots, toggleSlot,
    reviewing, startReview, backToSlots, paying, pay, confirmedSlots,
  } = useSlotBooking(a, onBooked);

  if (!a) return null;
  const total = pricePerSlot * pickedSlots.length;

  return createPortal(
    <div className="ish">
      <div className="modal open" onClick={() => !paying && onClose()}>
        <div className="modal-box" role="dialog" aria-modal="true" aria-labelledby="book-title" onClick={e => e.stopPropagation()}>
          <button type="button" className="x" aria-label="Close" onClick={onClose} disabled={paying}>✕</button>
          <div style={{ display: "flex", gap: 14, alignItems: "center", paddingRight: 44 }}>
            {a.avatar && <img src={a.avatar} alt="" style={{ width: 54, height: 54, borderRadius: "50%", objectFit: "cover" }} />}
            <div>
              <h3 id="book-title" style={{ fontSize: 26 }}>Book <em>{a.name}</em></h3>
              <p className="muted" style={{ fontSize: 14 }}>30-minute chat consultation{fee ? ` · ${inr(fee)} per slot` : ""}</p>
            </div>
          </div>

          {confirmedSlots ? (
            <div style={{ textAlign: "center", padding: "26px 0 6px" }} role="status">
              <div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(30,158,90,.12)", color: "var(--ok)", display: "grid", placeItems: "center", margin: "0 auto 14px", fontSize: 30 }}>✓</div>
              <b style={{ fontFamily: "var(--serif)", fontSize: 24, fontWeight: 500 }}>
                {confirmedSlots.length > 1 ? `${confirmedSlots.length} slots booked` : "Your slot is booked"}
              </b>
              {mergeConsecutiveSlots(confirmedSlots).map(c => (
                <p key={c.start} style={{ marginTop: 6 }}>{formatSlotRange(c.start, c.end)} (IST){c.count > 1 ? ` · ${c.count * 30} min` : ""}</p>
              ))}
              <p className="muted" style={{ fontSize: 13.5, marginTop: 10 }}>At your slot time, open the chat from "Your bookings" on this page or in My account.</p>
              <button type="button" className="btn btn-dark" style={{ marginTop: 18 }} onClick={onClose}>Done</button>
            </div>
          ) : loading ? (
            <p className="muted" style={{ padding: "30px 0", textAlign: "center" }}>Loading open slots…</p>
          ) : reviewing ? (
            <>
              <p style={label}>Review before you pay</p>
              <div className="card" style={{ padding: "6px 18px" }}>
                {mergeConsecutiveSlots(pickedSlots).map(s => (
                  <div key={s.start} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "12px 0", borderBottom: "1px dashed var(--line-strong)", fontSize: 14.5 }}>
                    <span>{formatSlotRange(s.start, s.end)} (IST){s.count > 1 ? ` · ${s.count * 30} min` : ""}</span>
                    <b>{inr(pricePerSlot * s.count)}</b>
                  </div>
                ))}
                <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", fontWeight: 700 }}>
                  <span>Total ({pickedSlots.length} × 30 min)</span><span>{inr(total)}</span>
                </div>
              </div>
              <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>Your slots are held for 15 minutes while you pay.</p>
              {error && <p className="form-err" role="alert" style={{ marginTop: 12 }}>{error}</p>}
              <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                <button type="button" className="btn btn-light" onClick={backToSlots} disabled={paying}>← Edit</button>
                <button type="button" className="btn btn-primary" style={{ flex: 1, justifyContent: "center" }} onClick={pay} disabled={paying}>
                  {paying ? "Processing…" : `Pay ${inr(total)}`}
                </button>
              </div>
            </>
          ) : days.length === 0 ? (
            <div className="empty" style={{ marginTop: 20, padding: "40px 20px" }}>
              <b style={{ fontSize: 20 }}>No open slots in the next two weeks</b>
              <p className="muted">Please check back soon.</p>
            </div>
          ) : (
            <>
              <p style={label}>Pick a day</p>
              <div className="chips-row" role="group" aria-label="Days" style={{ flexWrap: "nowrap", overflowX: "auto", paddingBottom: 4 }}>
                {days.map(([k, list]) => (
                  <button key={k} type="button" className={day === k ? "chip active" : "chip"} aria-pressed={day === k} onClick={() => setDay(k)} style={{ flex: "none" }}>
                    {formatSlotDay(list[0].start)}
                  </button>
                ))}
              </div>
              <p style={label}>Pick one or more times (IST)</p>
              <div className="chips-row" role="group" aria-label="Times">
                {daySlots.map(s => {
                  const on = pickedSlots.some(x => x.start === s.start);
                  return (
                    <button key={s.start} type="button" className={on ? "chip active" : "chip"} aria-pressed={on} onClick={() => toggleSlot(s)}>
                      {formatSlotTime(s.start)}
                    </button>
                  );
                })}
              </div>
              {pickedSlots.length > 0 && (
                <>
                  <p style={label}>Selected ({pickedSlots.length})</p>
                  <div className="chips-row">
                    {pickedSlots.map(s => (
                      <span key={s.start} className="pill">
                        {formatSlotRange(s.start, s.end)}{" "}
                        <button type="button" aria-label={`Remove ${formatSlotRange(s.start, s.end)}`} onClick={() => toggleSlot(s)}>✕</button>
                      </span>
                    ))}
                  </div>
                </>
              )}
              {error && <p className="form-err" role="alert" style={{ marginTop: 12 }}>{error}</p>}
              <button type="button" className="btn btn-primary btn-block" style={{ marginTop: 22 }} onClick={startReview} disabled={!pickedSlots.length}>
                {pickedSlots.length ? `Review ${pickedSlots.length} slot${pickedSlots.length > 1 ? "s" : ""} · ${inr(total)}` : "Select a time"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
