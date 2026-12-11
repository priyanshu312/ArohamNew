// "Order placed", from the agency's checkout success state: a tick, thanks,
// what happens next, the order lines and the delivery address.
import { Link } from "react-router";
import { orderNumber } from "@ishavya/shared-utils";
import { useOrderConfirmation } from "@/features/checkout";
import { inr } from "@/components/site/format";
import "@/styles/agency/pages/checkout.css";
import { useSeo, PRIVATE_PAGES } from "@/seo";

export function ConfirmationPage() {
  useSeo(PRIVATE_PAGES.confirmation);
  const o = useOrderConfirmation();
  const id = o.orderId ? orderNumber(o.orderId) : null;
  const a: any = o.address;
  const firstName = String(a?.full_name || a?.name || "").trim().split(/\s+/)[0];
  const cod = String(o.paymentMode).toUpperCase() === "COD";
  const addressLine = a
    ? [a.address_line1 || a.line1 || a.address, a.city, a.state, a.pincode || a.pin].filter(Boolean).join(", ")
    : "";

  return (
    <div className="ish pg-checkout">
      <div className="wrap">
        <div className="done-box">
          <div className="tick" aria-hidden="true">✓</div>
          <p className="eyebrow" style={{ color: "var(--ok)", fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", fontSize: 12 }}>Order confirmed</p>
          <h1>Thank you{firstName ? `, ${firstName}` : ""}.</h1>
          <p>{id ? <>Your order <b>{id}</b> is confirmed.</> : "Your order is confirmed."} We've emailed you the details.</p>

          <ol className="timeline">
            <li className="ok"><i>✓</i><div><b>Order placed</b><span>{inr(o.total)} {cod ? "to pay on delivery" : "paid"}</span></div></li>
            <li><i>2</i><div><b>Prepared and energised</b><span>Checked and energised by our pandits before it leaves us, usually within 24–48 hours.</span></div></li>
            <li><i>3</i><div><b>Shipped</b><span>Free delivery with tracking. Expected by {o.eta}.</span></div></li>
          </ol>

          {o.items.length > 0 && (
            <div className="card" style={{ textAlign: "left", marginBottom: 18 }}>
              <span className="card-title">Your order</span>
              {o.items.map((it: any, i: number) => (
                <div key={`${it.id}-${i}`} className="mini-line">
                  {it.img ? <img src={it.img} alt="" /> : <span aria-hidden="true" />}
                  <div><b>{it.name}{it.qty > 1 ? ` × ${it.qty}` : ""}</b></div>
                  <span style={{ fontWeight: 600 }}>{inr(it.price * it.qty)}</span>
                </div>
              ))}
              {addressLine && (
                <p className="muted" style={{ fontSize: 14, marginTop: 12, paddingTop: 12, borderTop: "1px dashed var(--line-strong)" }}>
                  <b style={{ color: "var(--ink)" }}>Delivering to {a.full_name || a.name || "you"}</b>{a.phone ? ` · ${a.phone}` : ""}<br />{addressLine}
                </p>
              )}
            </div>
          )}

          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <Link to="/profile?tab=orders" className="btn btn-primary">Track my order</Link>
            <Link to="/shop" className="btn btn-light">Keep shopping</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
