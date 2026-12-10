// The full-page cart (the agency's cart.html): lines with quantity and
// remove, the order summary, and a few products to add.
import { useEffect } from "react";
import { Link } from "react-router";
import "@/styles/agency/pages/checkout.css";
import { inr } from "@/components/site/format";
import { ProductCard } from "@/components/site/ProductCard";
import { useCartPage } from "@/features/cart";
import { CHECKOUT_PATH } from "@/features/product";

export function CartPage() {
  const cart = useCartPage();
  useEffect(() => { document.title = "Your cart — Ishavya"; }, []);

  return (
    <div className="ish pg-checkout">
      <div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb" style={{ paddingTop: 36 }}><Link to="/">Home</Link><span>Cart</span></nav>
        <h1 className="page-title">Your <em>cart</em></h1>

        {!cart.ready && !cart.lines.length ? (
          <div className="empty" style={{ marginBottom: 70 }}><b>Loading your cart…</b>One moment.</div>
        ) : !cart.lines.length ? (
          <div className="empty" style={{ marginBottom: 70 }}>
            <b>Your cart is empty</b>Find a remedy that suits you, or ask an astrologer what to choose.
            <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 22, flexWrap: "wrap" }}>
              <Link to="/shop" className="btn btn-primary">Visit the shop</Link>
              <Link to="/consult" className="btn btn-light">Book a consultation</Link>
            </div>
          </div>
        ) : (
          <div className="co">
            <div className="card" style={{ padding: "26px 28px" }} aria-label="Cart items">
              {cart.lines.map(({ product: p, qty, lineTotal, atStockLimit }) => (
                <div key={p.id} className="line">
                  <Link to={`/shop/${p.slug}`}><img src={p.img} alt="" /></Link>
                  <div>
                    {p.category && <span className="tag-s">{p.category}</span>}
                    <h4><Link to={`/shop/${p.slug}`}>{p.name}</Link></h4>
                    <div className="sub">{p.variantLabel || p.subtitle}</div>
                    <div className="acts">
                      <div className="qty" style={{ height: 36 }}>
                        <button type="button" aria-label={`Decrease ${p.name}`} disabled={qty <= 1} onClick={() => cart.decrease(p.id)}>−</button>
                        <span>{qty}</span>
                        <button type="button" aria-label={`Increase ${p.name}`} disabled={atStockLimit} onClick={() => cart.increase(p.id)}>+</button>
                      </div>
                      <button type="button" className="rm" aria-label={`Remove ${p.name}`} onClick={() => cart.remove(p.id)}>Remove</button>
                    </div>
                  </div>
                  <div className="amt">{inr(lineTotal)}</div>
                </div>
              ))}
            </div>
            <aside className="card sum sticky-col" aria-label="Order summary">
              <span className="card-title">Order summary</span>
              <div className="kv">
                <div>Products</div><div>{inr(cart.subtotal)}</div>
                <div>Shipping</div><div><span className="ok">Free</span></div>
                {cart.savings > 0 && <><div>You save</div><div className="save">{inr(cart.savings)}</div></>}
              </div>
              <div className="grand"><span>Total</span><b>{inr(cart.total)}</b></div>
              <p className="muted" style={{ fontSize: 12.5, margin: "4px 0 18px" }}>Inclusive of all taxes. Coupons can be applied at checkout.</p>
              <Link to={CHECKOUT_PATH} className="btn btn-primary btn-block">Checkout <span className="arr">→</span></Link>
              <ul className="ticks" style={{ marginTop: 20, fontSize: 13.5 }}>
                <li>Free shipping on every order</li>
                <li>Free chart check before anything ships</li>
                <li>Secure UPI, card and netbanking</li>
              </ul>
              <p className="muted" style={{ fontSize: 12.5, marginTop: 16 }}>Damaged items are replaced. <Link to="/returns" style={{ textDecoration: "underline" }}>Returns policy</Link></p>
            </aside>
          </div>
        )}

        {cart.suggestions.length > 0 && (
          <div style={{ paddingBottom: 100 }}>
            <div className="sec-head" style={{ marginBottom: 30 }}>
              <h2 className="sec-title" style={{ margin: 0 }}>Often added <em>together</em></h2>
              <Link to="/shop" className="link">Visit the shop</Link>
            </div>
            <div className="products compact">
              {cart.suggestions.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
