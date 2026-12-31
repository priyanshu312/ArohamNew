// The one-page checkout (the agency's checkout.html): delivery address,
// payment method and the order summary, on useCheckout. Placing the order
// saves a new address first, then pays online or confirms cash on delivery.
import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import "@/styles/agency/pages/checkout.css";
import { FEATURE_CHECKOUT_BIRTH_DETAILS, FEATURE_COD } from "@/config/features";
import { useCheckout, type PaymentMethod } from "@/features/checkout";
import { AddressSection } from "./checkout/AddressSection";
import { OrderSummary } from "./checkout/OrderSummary";
import { useSeo, PRIVATE_PAGES } from "@/seo";

const ALL_METHODS: { value: PaymentMethod; title: string }[] = [
  { value: "online", title: "Pay online" },
  { value: "cod", title: "Cash on delivery" },
];
const METHODS = ALL_METHODS.filter(m => m.value !== "cod" || FEATURE_COD);
const inrWhole = (n: number) => "₹" + n.toLocaleString("en-IN");

export function CheckoutPage() {
  useSeo(PRIVATE_PAGES.checkout);
  const co = useCheckout();
  // Ticked to start with (decided 31 Dec 2026): customers didn't notice an
  // unticked box and couldn't tell why the order wouldn't go through.
  const [agreed, setAgreed] = useState(true);
  const [termsMissing, setTermsMissing] = useState(false);
  const termsRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setNotice("");
    if (!agreed) {
      // Say so next to the pay button, and take them to the box.
      setTermsMissing(true);
      termsRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      termsRef.current?.focus({ preventScroll: true });
      return;
    }
    const result = await co.placeOrder();
    if (result?.notice && result.outcome.status !== "confirmed") setNotice(result.notice);
  };

  const head = (
    <>
      <nav className="crumbs" aria-label="Breadcrumb" style={{ paddingTop: 36 }}>
        <Link to="/">Home</Link><Link to="/cart"><span>Cart</span></Link><span>Checkout</span>
      </nav>
      <h1 className="page-title">Check<em>out</em></h1>
    </>
  );

  // The cart loads just after the first render: show nothing until it has,
  // then the page or an empty-cart message. Never redirect a loading cart.
  if (!co.cartReady || co.items.length === 0) {
    return (
      <div className="ish pg-checkout">
        <div className="wrap">
          {head}
          <div className="empty" style={{ marginBottom: 100 }}>
            {co.cartReady
              ? <><b>Your cart is empty</b>Add something before checking out.<div style={{ marginTop: 18 }}><Link to="/shop" className="btn btn-primary">Visit the shop</Link></div></>
              : <><b>Loading your cart…</b>One moment.</>}
          </div>
        </div>
      </div>
    );
  }

  let step = 0;
  return (
    <div className="ish pg-checkout">
      <div className="wrap">
        {head}
        <div className="co">
          <form id="co" noValidate onSubmit={submit}>
            <AddressSection co={co} step={++step} />

            {FEATURE_CHECKOUT_BIRTH_DETAILS && (
              <section className="co-sec">
                <h3><i>{++step}</i>Birth details <span className="pill ok" style={{ fontFamily: "var(--sans)", fontSize: 12 }}>For your free chart check</span></h3>
                <p className="lead">An astrologer checks your remedy against your chart before it ships, and the pandit energises it in your name.</p>
                <div className="form-grid">
                  <div className="field"><label htmlFor="bDob">Date of birth</label><input className="input" id="bDob" type="date" /></div>
                  <div className="field"><label htmlFor="bTob">Time of birth <small>(if known)</small></label><input className="input" id="bTob" type="time" /></div>
                  <div className="field"><label htmlFor="bPob">Place of birth</label><input className="input" id="bPob" /></div>
                  <div className="field"><label htmlFor="bGotra">Gotra <small>(optional)</small></label><input className="input" id="bGotra" /></div>
                </div>
              </section>
            )}

            <section className="co-sec" aria-labelledby="pay-h">
              <h3 id="pay-h"><i>{++step}</i>Payment</h3>
              <div className="opt-cards" role="radiogroup" aria-label="Payment method">
                {METHODS.map(m => {
                  const off = m.value === "cod" && !co.codAvailable;
                  const note = m.value === "online"
                    ? "UPI, credit or debit card, netbanking · no extra fee"
                    : off
                      ? `Available on orders up to ${inrWhole(co.codMaxRupees)}`
                      : `Pay when it arrives · ${inrWhole(co.codFeeRupees)} COD fee`;
                  return (
                    <label key={m.value} className={co.paymentMethod === m.value ? "opt on" : "opt"} aria-disabled={off || undefined} style={off ? { opacity: 0.55, cursor: "not-allowed" } : undefined}>
                      <input type="radio" name="pay" value={m.value} checked={co.paymentMethod === m.value} disabled={off} onChange={() => co.setPaymentMethod(m.value)} />
                      <span className="dot" />
                      <div><b>{m.title}</b><small>{note}</small></div>
                    </label>
                  );
                })}
              </div>
              {co.paymentMethod === "online" && (
                <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>You'll complete payment on our payment partner's secure page. We never see or store your card details.</p>
              )}
            </section>

            <label className={termsMissing && !agreed ? "ck-line ck-attn" : "ck-line"} style={{ margin: "18px 4px 0" }}>
              <input ref={termsRef} type="checkbox" checked={agreed} aria-invalid={termsMissing && !agreed}
                onChange={e => { setAgreed(e.target.checked); if (e.target.checked) setTermsMissing(false); }} />
              <span>I agree to the <Link to="/terms" style={{ textDecoration: "underline" }}>terms</Link> and the <Link to="/returns" style={{ textDecoration: "underline" }}>returns policy</Link>.</span>
            </label>
            {notice && <p className="form-err" role="alert" style={{ margin: "12px 4px 0" }}>{notice}</p>}
          </form>

          <OrderSummary co={co} payLabel={co.paymentMethod === "cod" ? "Place order" : "Pay securely"}
            blocked={termsMissing && !agreed ? "Please tick the box to accept the terms and the returns policy, then try again." : ""} />
        </div>
      </div>

      <div className={co.placing ? "modal open" : "modal"} aria-hidden={!co.placing}>
        <div className="modal-box" style={{ textAlign: "center", width: "min(420px,100%)" }}>
          <div style={{ fontFamily: "var(--serif)", fontSize: 24 }}>{co.paymentMethod === "cod" ? "Placing your order…" : "Processing payment…"}</div>
          <p className="muted" style={{ marginTop: 8, fontSize: 14 }}>Please don't close or refresh this page.</p>
        </div>
      </div>
    </div>
  );
}
