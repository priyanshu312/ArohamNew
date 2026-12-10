// The split hero: consult on the left, shop on the right.
import { Link } from "react-router";
import { inr } from "@/components/site/format";
import type { HomeModel } from "@/features/home";

export function Hero({ astrologerFaces, onlineCount, lowestPrice }: HomeModel["hero"]) {
  return (
    <section className="split">
      <Link to="/consult" className="side consult">
        <img src="/brand/hero-consult.jpg" alt="A smiling Vedic astrologer at his desk with a kundli chart and a lit diya" {...{ fetchpriority: "high" }} />
        <div className="shade"></div>
        <div className="side-in">
          <h1>Guidance from someone who <em>reads the sky</em>.</h1>
          <p>Book a 30-minute session with Vedic, KP and tarot astrologers we've interviewed in person. Pay once for your slot, by UPI or card.</p>
          <div className="row-cta">
            <span className="btn btn-primary">Book an astrologer <span className="arr">→</span></span>
            {astrologerFaces.length > 0 && (
              <span className="stack">
                <span className="faces">{astrologerFaces.map((src, i) => <img key={i} src={src} alt="" />)}</span>
                {onlineCount > 0 && <span><span>{onlineCount} online now</span></span>}
              </span>
            )}
          </div>
        </div>
      </Link>
      <Link to="/shop" className="side shop">
        <img src="/brand/hero-shop.jpg" alt="Rudraksha mala, blue and yellow sapphires and a copper Shree Yantra beside a lit brass diya" {...{ fetchpriority: "high" }} />
        <div className="shade"></div>
        <div className="side-in">
          <h2>Remedies you can <em>hold</em>.</h2>
          <div className="row-cta">
            <span className="btn btn-primary">Shop sacred goods <span className="arr">→</span></span>
            {lowestPrice != null && <span className="price-chips"><span>From {inr(lowestPrice)}</span></span>}
          </div>
        </div>
      </Link>
    </section>
  );
}
