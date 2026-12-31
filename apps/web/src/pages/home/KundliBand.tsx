// Home: the free Kundli invitation, between the concern picker and the
// astrologers. Not in the agency design; styled in blocks.css (.kd-band).
import { Link } from "react-router";
import { Reveal } from "@/components/site/Reveal";

/** A North Indian chart: the square, its diagonals and the inner diamond. */
function ChartMark() {
  return (
    <svg className="kd-band-chart" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <rect x="6" y="6" width="108" height="108" rx="3" />
      <path d="M6 6l108 108M114 6L6 114" />
      <path d="M60 6l54 54-54 54L6 60z" />
      <circle cx="60" cy="33" r="2.6" fill="currentColor" stroke="none" />
      <circle cx="87" cy="60" r="2.6" fill="currentColor" stroke="none" />
      <circle cx="33" cy="78" r="2.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function KundliBand() {
  return (
    <section className="kd-band-sec" aria-labelledby="kdBandTitle">
      <div className="wrap">
        <Reveal className="kd-band">
          <div>
            <span className="kd-band-tag">Free · one per account</span>
            <h2 id="kdBandTitle">Your free <em>Kundli</em>, in under a minute.</h2>
            <p>Your Lagna and divisional charts, planet positions, dashas and more, as a detailed PDF made from your date, time and place of birth.</p>
            <Link to="/kundli" className="btn btn-primary">Make my Kundli <span className="arr">→</span></Link>
          </div>
          <ChartMark />
        </Reveal>
      </div>
    </section>
  );
}
