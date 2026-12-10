// "What's on your mind?": pick a life area, see who can help and what usually does.
import { Link } from "react-router";
import { Reveal } from "@/components/site/Reveal";
import { inr } from "@/components/site/format";
import type { HomeModel } from "@/features/home";

type Props = Pick<HomeModel, "concerns" | "concernId" | "setConcernId" | "match">;

export function ConcernPicker({ concerns, concernId, setConcernId, match }: Props) {
  return (
    <section className="sec" id="start" style={{ paddingTop: "100px" }}>
      <div className="wrap">
        <Reveal className="sec-head">
          <div><h2>What's on your <em>mind</em>?</h2></div>
          <p>Pick what you're going through. We'll show who can help, and what usually helps.</p>
        </Reveal>
        <Reveal className="concerns" role="group" aria-label="Concerns">
          {concerns.map(c => (
            <button key={c.id} type="button" className={c.id === concernId ? "concern active" : "concern"} aria-pressed={c.id === concernId} onClick={() => setConcernId(c.id)}>
              <img src={c.image} alt="" />
              <span className="lbl"><b>{c.label}</b><span>{c.hindi}</span></span>
            </button>
          ))}
        </Reveal>
        <Reveal className="match" aria-live="polite">
          {match.astrologers.length > 0 && (
            <div className="mbox">
              <h5>Astrologers who can help</h5>
              {match.astrologers.map(a => (
                <div className="mrow" key={a.id}>
                  <img src={a.avatar} alt="" />
                  <div><b>{a.name}</b><small>{[a.specialties[0], a.experience].filter(Boolean).join(" · ")}</small></div>
                  <Link className="mchat" to={`/consult?book=${encodeURIComponent(a.id)}`}>Book</Link>
                </div>
              ))}
              <Link to="/consult" className="go">All astrologers →</Link>
            </div>
          )}
          {match.product && (
            <div className="mbox">
              <h5>Often recommended</h5>
              <div className="mitem">
                <img src={match.product.img} alt="" />
                <div><b>{match.product.name}</b>{match.product.subtitle && <small>{match.product.subtitle}</small>}<span className="pr">{inr(match.product.price)}</span></div>
              </div>
              <Link to={`/shop/${match.product.slug}`} className="go">See the remedy →</Link>
            </div>
          )}
          <div className="mbox">
            <h5>More for {match.concern.label.toLowerCase()}</h5>
            <p style={{ color: "var(--ink-2)", fontSize: 14.5 }}>Everything in the shop chosen for this, from beginner remedies to certified stones.</p>
            <Link to={match.shopHref} className="go">Shop for {match.concern.label.toLowerCase()} →</Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
