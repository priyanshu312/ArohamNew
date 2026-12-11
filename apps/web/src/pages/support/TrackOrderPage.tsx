// Track an order without logging in: order number plus the email or phone it
// was placed with. Agency page style (they have not drawn this page).
import type { FormEvent } from "react";
import { Link } from "react-router";
import { useTrackOrder } from "@/features/support";
import { useSeo, PRIVATE_PAGES } from "@/seo";

export function TrackOrderPage() {
  useSeo(PRIVATE_PAGES.track);
  const t = useTrackOrder();
  const submit = (e: FormEvent) => { e.preventDefault(); void t.track(); };
  const r = t.result;
  return (
    <div className="ish pg-track">
      <section className="page-hero">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>Track an order</span></nav>
          <h1>Track your <em>order</em></h1>
          <p className="lede">Enter your order number and the email or mobile number you ordered with. Logged in? Your orders are also in <Link className="link" to="/profile?tab=orders">My account</Link>.</p>
        </div>
      </section>
      <div className="wrap" style={{ maxWidth: 820, paddingBottom: 100 }}>
        <form className="card" onSubmit={submit} noValidate aria-label="Track an order">
          <div className="form-grid">
            <div className="field"><label htmlFor="tOrder">Order number</label>
              <input className="input" id="tOrder" placeholder="e.g. NAK-1234" value={t.orderId} onChange={e => t.setOrderId(e.target.value)} /></div>
            <div className="field"><label htmlFor="tContact">Email or mobile</label>
              <input className="input" id="tContact" autoComplete="email" value={t.contact} onChange={e => t.setContact(e.target.value)} /></div>
            {t.error && <p className="form-err full" role="alert">{t.error}</p>}
          </div>
          <button className="btn btn-primary" style={{ marginTop: 20 }} disabled={t.loading || !t.orderId.trim() || !t.contact.trim()}>
            {t.loading ? "Looking it up…" : <>Track order <span className="arr">→</span></>}
          </button>
        </form>

        {r && (
          <div className="card" style={{ marginTop: 18 }} role="status">
            <span className="card-title">Order {r.orderId}</span>
            <div className="kv">
              <div>Status</div><div>{r.status}</div>
              {r.courier && <><div>Courier</div><div>{r.courier}</div></>}
              {r.awb && <><div>Tracking number</div><div>{r.awb}</div></>}
              {r.etd && <><div>Expected delivery</div><div>{r.etd}</div></>}
              {r.currentLocation && <><div>Last seen</div><div>{r.currentLocation}</div></>}
            </div>
            {!!r.activities?.length && (
              <ol style={{ marginTop: 18, paddingLeft: 0, listStyle: "none" }} aria-label="Shipment history">
                {r.activities.map((a, i) => (
                  <li key={i} style={{ padding: "10px 0", borderTop: "1px dashed var(--line-strong)", fontSize: 14 }}>
                    <b style={{ display: "block" }}>{a.activity}</b>
                    <span className="muted">{[a.location, a.date].filter(Boolean).join(" · ")}</span>
                  </li>
                ))}
              </ol>
            )}
            <button type="button" className="btn btn-light btn-sm" style={{ marginTop: 16 }} onClick={t.reset}>Track another order</button>
          </div>
        )}
      </div>
    </div>
  );
}
