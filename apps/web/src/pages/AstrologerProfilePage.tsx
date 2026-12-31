// An astrologer's public profile (/astrologers/:id): photo, bio, methods,
// topics, languages, fee and the next open slot, with "Book a slot". If the
// customer has booked them, the button follows the booking (as on the card).
// Data and actions come from useAstrologerProfile.
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import "@/styles/agency/pages/astrologers.css";
import { inr } from "@/components/site/format";
import { BookSlotModal } from "@/components/consult/BookSlotModal";
import { DEFAULT_SLOT_FEE, bookingPhase, mmss, useAstrologerProfile } from "@/features/consult";
import { formatSlotDay, formatSlotTime } from "@/features/consult/slotTime";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { useSeo } from "@/seo";

function useSecondTick() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function AstrologerProfilePage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const p = useAstrologerProfile(id);
  const a = p.astrologer;
  const now = useSecondTick();

  useSeo(a ? {
    title: `${a.name}, astrologer | Ishavya`,
    description: (a.bio || `${a.name}: ${a.specialties.slice(0, 3).join(", ")}. Book a 30-minute consultation on Ishavya.`).slice(0, 155),
    path: `/astrologers/${a.id}`,
    image: a.avatar,
  } : null);

  if (p.notFound) return <NotFoundPage />;
  if (!a) {
    return (
      <div className="ish pg-astrologers">
        <div className="wrap" style={{ padding: "80px 0", textAlign: "center" }}>
          <p className="muted" role="status">{p.failed ? "We couldn't load this astrologer. Please try again." : "Loading…"}</p>
        </div>
      </div>
    );
  }

  const fee = a.consultationFee || DEFAULT_SLOT_FEE;
  const state = p.booking ? bookingPhase(p.booking, now) : null;
  const toBookings = () => navigate("/consult?bookings=1");

  return (
    <div className="ish pg-astrologers pg-astro-profile">
      <div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span><Link to="/consult">Astrologers</Link></span><span>{a.name}</span>
        </nav>

        <div className="ap-grid">
          <aside className="card ap-side">
            <img className="ap-photo" src={a.avatar} alt={a.name} />
            <h1>{a.name}</h1>
            {a.title && <p className="muted ap-title">{a.title}</p>}
            <p className="ap-rating">
              {a.rating > 0 ? <><b>{a.rating.toFixed(1)} ★</b>{a.reviews ? ` · ${a.reviews} reviews` : ""}</> : <b>New on Ishavya</b>}
            </p>
            <dl className="ap-facts">
              {a.experience && <><dt>Experience</dt><dd>{a.experience}</dd></>}
              <dt>Languages</dt><dd>{a.languages.join(", ")}</dd>
              <dt>Fee</dt><dd><b>{inr(fee)}</b> / 30-minute chat</dd>
            </dl>

            {p.booking && state ? (
              <div className="ap-booked" role="status">
                <span className="up-tag">Upcoming session</span>
                <p><b>{formatSlotDay(p.booking.slotStart)}, {formatSlotTime(p.booking.slotStart)}</b> IST</p>
                <button type="button" className={state.phase === "live" ? "btn btn-dark ap-cta live" : "btn btn-light ap-cta"} onClick={toBookings}>
                  {state.phase === "live" ? (p.booking.chatOngoing ? "Continue chat" : "Chat now")
                    : state.phase === "soon" ? `Starts in ${mmss(state.msToStart)}` : "See your booking"}
                </button>
                <button type="button" className="link ap-again" onClick={p.openBook}>Book another slot</button>
              </div>
            ) : (
              <>
                <button type="button" className="btn btn-dark ap-cta" onClick={p.openBook}>Book a slot</button>
                <p className="muted ap-next">
                  {p.slotsLoading ? "Checking open times…"
                    : p.nextSlot ? <>Next open: <b>{formatSlotDay(p.nextSlot.start)}, {formatSlotTime(p.nextSlot.start)}</b> IST</>
                    : "No open slots in the next two weeks."}
                </p>
              </>
            )}
          </aside>

          <div className="ap-main">
            <section className="card">
              <h2>About</h2>
              <p className="ap-bio">{a.bio}</p>
            </section>
            {a.specialties.length > 0 && (
              <section className="card">
                <h2>Methods</h2>
                <div className="ap-chips">{a.specialties.map(s => <span key={s} className="chip">{s}</span>)}</div>
              </section>
            )}
            {a.topics.length > 0 && (
              <section className="card">
                <h2>Helps with</h2>
                <div className="ap-chips">{a.topics.map(s => <span key={s} className="chip">{s}</span>)}</div>
              </section>
            )}
            <section className="card ap-how">
              <h2>How it works</h2>
              <p>Pick a 30-minute slot and pay to confirm. When your slot starts, open the chat from <Link className="link" to="/consult?bookings=1">Your bookings</Link>. Your birth details are shared only with {a.name}, for your session.</p>
            </section>
          </div>
        </div>
      </div>
      <BookSlotModal astrologer={p.bookOpen ? a : null} onClose={p.closeBook} onBooked={p.onBooked} />
    </div>
  );
}
