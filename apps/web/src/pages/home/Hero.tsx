// The split hero: consult on the left, shop on the right.
import { Link } from "react-router";
import { inr } from "@/components/site/format";
import type { HomeModel } from "@/features/home";
import { TRUST_FIGURES } from "@/config/brandFacts";

export function Hero({ astrologerFaces, onlineCount, lowestPrice, lowestSlotFee }: HomeModel["hero"]) {
  return (
    <section className="split">
      <Link to="/consult" className="side consult">
        <img src="/brand/hero-consult.jpg" srcSet="/brand/hero-consult-800.webp 800w, /brand/hero-consult-1536.webp 1536w" sizes="(max-width: 1080px) 100vw, 65vw" width={1536} height={1024} alt="A smiling Vedic astrologer at his desk with a kundli chart and a lit diya" {...{ fetchpriority: "high" }} />
        <div className="shade"></div>
        <div className="side-in">
          <h1>Guidance from someone who <em>reads the sky</em>.</h1>
          <p>Book a 30-minute session with Vedic, KP and tarot astrologers we've interviewed in person. Pay once for your slot, by UPI or card.</p>
          <div className="row-cta">
            <span className="btn btn-primary">Talk to an astrologer <span className="arr">→</span></span>
            {astrologerFaces.length > 0 && (
              <span className="stack">
                <span className="faces">{astrologerFaces.map((src, i) => <img key={i} src={src} alt="" />)}</span>
                <span>
                  {onlineCount > 0 && <><span>{onlineCount} online now</span><br /></>}
                  {lowestSlotFee != null && <b className="free5">30-min slots from {inr(lowestSlotFee)}</b>}
                </span>
              </span>
            )}
          </div>
        </div>
      </Link>
      <Link to="/shop" className="side shop">
        <img src="/brand/hero-shop.jpg" srcSet="/brand/hero-shop-600.webp 600w, /brand/hero-shop-1024.webp 1024w" sizes="(max-width: 1080px) 100vw, 35vw" width={1024} height={1536} alt="Rudraksha mala, blue and yellow sapphires and a copper Shree Yantra beside a lit brass diya" {...{ fetchpriority: "high" }} />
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

export function TrustBar() {
  return (
    <div className="trustbar">
      {TRUST_FIGURES.map(f => (
        <div className="t" key={f.label.join(" ")}>
          <span className="n">{f.n}<sup>{f.sup}</sup></span>
          <span className="l">{f.label[0]}<br />{f.label[1]}</span>
        </div>
      ))}
    </div>
  );
}
