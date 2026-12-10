// The right-hand column: name, rating, price, options, quantity, add to cart,
// buy now and the delivery check.
import { useNavigate } from "react-router";
import type { IshavyaProduct } from "@ishavya/shared-types";
import { inr } from "@/components/site/format";
import { Stars } from "@/components/site/Stars";
import { isCertified, type BuyBox as BuyBoxModel } from "@/features/product";
import type { useDeliveryCheck } from "@/features/product";

interface Props {
  product: IshavyaProduct;
  options: IshavyaProduct[];
  rating: { average: number; count: number };
  buy: BuyBoxModel;
  delivery: ReturnType<typeof useDeliveryCheck>;
  onShowReviews: () => void;
}

export function BuyBox({ product: p, options, rating, buy, delivery, onShowReviews }: Props) {
  const navigate = useNavigate();
  const off = p.original > p.price ? Math.round((1 - p.price / p.original) * 100) : 0;
  const tagline = [p.category, p.purpose].filter(Boolean).join(" · ");
  const res = delivery.result;

  return (
    <div className="pd-info">
      {tagline && <div className="tagline">{tagline}</div>}
      <h1>{p.name}</h1>
      {rating.count > 0 && (
        <div className="pd-rate">
          <Stars value={rating.average} />
          <b>{rating.average.toFixed(1)}</b>
          <button type="button" onClick={onShowReviews} style={{ textDecoration: "underline" }}>
            {rating.count.toLocaleString("en-IN")} {rating.count === 1 ? "review" : "reviews"}
          </button>
        </div>
      )}
      <div className="pd-price">
        <b>{inr(p.price)}</b>
        {off > 0 && <><s>{inr(p.original)}</s><span className="off">{off}% off</span></>}
      </div>
      <div className="pd-sub">{p.subtitle ? `${p.subtitle} · ` : ""}inclusive of all taxes</div>
      <div className="facts">
        {isCertified(p) && <span>✓ Lab-certified</span>}
        <span>✓ Energised in your name</span>
        <span>✓ Free chart check</span>
        <span>✓ Free shipping</span>
      </div>

      {options.length > 1 && (
        <div className="blk">
          <h6>Choose type{p.variantLabel ? `: ${p.variantLabel}` : ""}</h6>
          <div className="settings opt-cards" role="radiogroup" aria-label="Choose type">
            {options.map(o => {
              const on = o.id === p.id;
              return (
                <label key={o.id} className={on ? "opt on" : "opt"}>
                  <input type="radio" name="option" checked={on} onChange={() => navigate(`/shop/${o.slug}`, { replace: true })} />
                  <b>{o.variantLabel || o.name}</b>
                  <small>{o.stock === 0 ? "Out of stock" : inr(o.price)}</small>
                </label>
              );
            })}
          </div>
        </div>
      )}

      <div className="blk">
        <div className="buy-row">
          <div className="qty">
            <button type="button" aria-label="Decrease quantity" onClick={buy.decrease} disabled={!buy.inStock || buy.qty <= 1}>−</button>
            <span aria-live="polite">{buy.qty}</span>
            <button type="button" aria-label="Increase quantity" onClick={buy.increase} disabled={!buy.inStock || buy.atLimit}>+</button>
          </div>
          <button type="button" className="btn btn-dark" onClick={buy.add} disabled={!buy.inStock}>
            {buy.inStock ? "Add to cart" : "Out of stock"}
          </button>
          <button type="button" className="btn btn-primary" onClick={buy.buyNow} disabled={!buy.inStock}>
            Buy now <span className="arr">→</span>
          </button>
        </div>
        {buy.atLimit && <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>Only {buy.stock} available.</p>}
      </div>

      <div className="blk">
        <h6>Delivery</h6>
        <form className="pin" onSubmit={e => { e.preventDefault(); delivery.check(); }}>
          <input
            className="input"
            inputMode="numeric"
            maxLength={6}
            placeholder="Enter pincode"
            aria-label="Delivery pincode"
            value={delivery.pin}
            onChange={e => delivery.setPin(e.target.value.replace(/\D/g, ""))}
          />
          <button type="submit" className="btn btn-light btn-sm" disabled={delivery.checking}>
            {delivery.checking ? "Checking…" : "Check"}
          </button>
        </form>
        {res && (
          <div className="pin-res" role="status">
            {res.error
              ? <span style={{ color: "#C0392B" }}>{res.error}</span>
              : <>
                  <span className="ok">✓ Delivers to {res.city ? `${res.city}, ${res.state}` : delivery.pin}</span>
                  <br />Estimated delivery: <b>{res.date}</b> · Free shipping{res.cod ? " · Cash on delivery available" : ""}
                </>}
          </div>
        )}
      </div>

      <div className="mini-trust">
        <div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>Secure UPI &amp; card payments</div>
        <div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="1.8" /><circle cx="17" cy="18" r="1.8" /></svg>Insured, tamper-proof packing</div>
      </div>
    </div>
  );
}
