// The checkout's right column: the items, coupon, totals and the pay button.
import { Link } from "react-router";
import { inr } from "@/components/site/format";
import type { CheckoutModel } from "@/features/checkout";

/** `blocked`: why the order can't be placed yet, shown right above the pay
 *  button (the form's own messages are out of sight on long pages). */
export function OrderSummary({ co, payLabel, blocked = "" }: { co: CheckoutModel; payLabel: string; blocked?: string }) {
  return (
    <aside className="card sum sticky-col" aria-label="Your order">
      <span className="card-title">Your order</span>
      <div>
        {co.items.map(({ product: p, qty }) => (
          <div key={p.id} style={{ display: "grid", gridTemplateColumns: "52px 1fr auto", gap: 12, alignItems: "center", padding: "8px 0" }}>
            <img src={p.img} alt="" style={{ width: 52, height: 52, borderRadius: 12, objectFit: "cover" }} />
            <div style={{ fontSize: 14, lineHeight: 1.3 }}><b style={{ fontWeight: 600 }}>{p.name}</b><div className="muted" style={{ fontSize: 12.5 }}>Qty {qty}</div></div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{inr(p.price * qty)}</div>
          </div>
        ))}
        <Link to="/cart" className="link" style={{ fontSize: 13 }}>Edit cart</Link>
      </div>

      <div style={{ marginTop: 16 }}>
        {co.appliedCoupon ? (
          <div className="note" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, fontSize: 13.5 }}>
            <span><b>{co.appliedCoupon.code}</b> applied · {co.appliedCoupon.label}</span>
            <button type="button" className="link" onClick={co.removeCoupon}>Remove</button>
          </div>
        ) : (
          <form className="pin" style={{ marginTop: 0 }} onSubmit={e => { e.preventDefault(); co.applyCoupon(); }}>
            <input className="input" aria-label="Coupon code" placeholder="Coupon code" value={co.couponInput}
              onChange={e => co.setCouponInput(e.target.value.toUpperCase())} style={{ maxWidth: "none", width: "auto", minWidth: 0, flex: 1 }} />
            <button type="submit" className="btn btn-light btn-sm" disabled={!co.couponInput.trim()}>Apply</button>
          </form>
        )}
        {co.couponMessage && (
          <p role={co.couponMessage.success ? "status" : "alert"} className={co.couponMessage.success ? "ok" : "rv-err"} style={{ fontSize: 13, marginTop: 8 }}>
            {co.couponMessage.message}
          </p>
        )}
      </div>

      <div className="kv" style={{ marginTop: 8 }}>
        <div>Products</div><div>{inr(co.subtotal)}</div>
        {co.discount > 0 && <><div>Coupon discount</div><div className="save">−{inr(co.discount)}</div></>}
        <div>Shipping</div><div><span className="ok">Free</span></div>
        {co.codFee > 0 && <><div>COD fee</div><div>{inr(co.codFee)}</div></>}
      </div>
      <div className="grand"><span>{co.codFee > 0 ? "To pay on delivery" : "To pay"}</span><b>{inr(co.payTotal)}</b></div>
      <p className="muted" style={{ fontSize: 12.5, margin: "4px 0 18px" }}>Inclusive of all taxes</p>
      {blocked && <p className="form-err" role="alert" style={{ margin: "0 0 12px" }}>{blocked}</p>}
      <button className="btn btn-primary btn-block" type="submit" form="co" disabled={co.placing}>
        {co.placing ? "Please wait…" : payLabel} {!co.placing && <span className="arr">→</span>}
      </button>
      <p className="muted" style={{ fontSize: 12.5, marginTop: 12, textAlign: "center" }}>🔒 256-bit encrypted payment</p>
    </aside>
  );
}
