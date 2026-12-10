// "Trusted by people like you": the newest real reviews. Hidden until there are some.
import { Link } from "react-router";
import { Reveal } from "@/components/site/Reveal";
import type { HomeModel } from "@/features/home";

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join("");

export function Reviews({ reviews, score }: Pick<HomeModel, "reviews" | "score">) {
  if (!reviews.length) return null;
  return (
    <section className="sec" id="reviews">
      <div className="wrap">
        <Reveal className="sec-head">
          <div><h2>Trusted by people <em>like you</em>.</h2></div>
          {score && (
            <div className="rev-score">
              <span className="big">{score.average.toFixed(1)}<i>★</i></span>
              <span>Average from {score.count.toLocaleString("en-IN")}<br />{score.count === 1 ? "review" : "reviews"}</span>
            </div>
          )}
        </Reveal>
        <div className="rev-grid">
          {reviews.map((r, i) => (
            <Reveal as="article" className="rev" key={r.id} index={i}>
              <div className="rev-stars" aria-label={`${r.stars} out of 5`}>{"★".repeat(r.stars)}{"☆".repeat(5 - r.stars)}</div>
              <p>“{r.text}”</p>
              <Link to={r.productHref} className="used">{r.product}</Link>
              <div className="who">
                {r.photo
                  ? <img src={r.photo} alt="" loading="lazy" />
                  : <span aria-hidden="true" style={{ width: 52, height: 52, borderRadius: "50%", display: "grid", placeItems: "center", background: "var(--peach)", fontFamily: "var(--serif)", fontWeight: 600, fontSize: 18 }}>{initials(r.name)}</span>}
                <div><b>{r.name}</b>{(r.role || r.city) && <small>{[r.role, r.city].filter(Boolean).join(" · ")}</small>}{r.verified && <small className="vf">✓ Verified buyer</small>}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
