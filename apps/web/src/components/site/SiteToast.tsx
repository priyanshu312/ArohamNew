// "<product> added to your cart." with a link to the cart. The cart decides
// when (useCart().toast holds the product name for ~2s); this is the look.
import { Link } from "react-router";
import { useCart } from "@ishavya/shared-state";
import { FEATURE_CART_DRAWER } from "@/config/features";
import { IshPortal } from "./IshPortal";

export function SiteToast() {
  const { toast, openCart } = useCart();
  return (
    <IshPortal>
      <div className={toast ? "toast show" : "toast"} role="status">
        {toast && (
          <>
            <b>{toast}</b> added to your cart.
            {FEATURE_CART_DRAWER
              ? <button type="button" onClick={openCart} style={{ color: "var(--marigold)", fontWeight: 700, marginLeft: 8 }}>View cart →</button>
              : <Link to="/cart">View cart →</Link>}
          </>
        )}
      </div>
    </IshPortal>
  );
}
