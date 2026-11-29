import { createContext, useContext, useState, ReactNode, useEffect, useRef } from "react";
import { Check } from "lucide-react";
import { IshavyaProduct } from "@nakshra/shared-types/product";
import { CartItem } from "@nakshra/shared-types/cart";
import { useAuth } from "@nakshra/shared-auth";
import { api } from "@nakshra/shared-api";
import { supabase } from "@nakshra/shared-services";
import { safeLocalStorage, safeSessionStorage } from "@nakshra/shared-utils/storage";

export interface AppliedCoupon {
  code: string;
  type: "percent" | "flat" | "fixed_total";
  value: number;
  label: string;
}

// Coupons come from the `coupons` table, which admins manage from the admin
// portal and the backend also prices from (services/orderService.js). `value`
// for flat coupons and `minPurchase` are in RUPEES here (subtotal is in rupees
// on the client); the backend works in paise. The backend re-validates on
// order creation and PaymentPage reconciles, so this list can't overcharge —
// it only decides what the cart shows before then.
type CouponDef = { type: "percent" | "flat" | "fixed_total"; value: number; label: string; minPurchase?: number };
export const VALID_COUPONS: Record<string, CouponDef> = {};

// Test-only code that makes the cart total ₹1, so a real Razorpay payment can
// be exercised on live keys without paying full price. Hidden unless
// VITE_TEST_COUPON=true is set for the build.
//
// The client flag is only about not advertising it: the SERVER decides whether
// it applies (TEST_COUPON_ENABLED there), and PaymentPage refuses to charge a
// discounted total the server did not agree to. So even if this shipped
// enabled by accident, nobody gets a ₹1 order unless the backend also allows it.
// Must be the literal `import.meta.env.VITE_...` form — Vite does not substitute
// a dynamic or optional-chained lookup.
if (String(import.meta.env.VITE_TEST_COUPON).toLowerCase() === "true") {
  VALID_COUPONS.WELCOME1 = { type: "fixed_total", value: 1, label: "TEST — pay ₹1" };
}

interface CartContextValue {
  items: CartItem[];
  cartCount: number;
  subtotal: number;
  discount: number;
  total: number;
  appliedCoupon: AppliedCoupon | null;
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  showCart: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: IshavyaProduct, qty?: number, openSidebar?: boolean) => void;
  removeFromCart: (id: number) => void;
  updateQty: (id: number, delta: number) => void;
  clearCart: () => void;
  toast: string | null;
  /** False until the saved cart has been read from storage. The cart starts
   *  empty and fills in on the first effect, so an empty `items` array means
   *  nothing until this is true. Checkout relies on it so a real shopper whose
   *  cart simply has not loaded yet is never shown an empty cart. */
  cartReady: boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (productName: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(productName);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };
  const [showCart, setShowCart] = useState(false);
  const { isLoggedIn, user } = useAuth();

  // Track previous login state to detect logout
  const prevIsLoggedIn = useRef<boolean | null>(null);
  const isLoggingOut = useRef(false);

  const reconcilePricesFromDb = async (currentItems: CartItem[]) => {
    if (!currentItems.length) return;
    try {
      const ids = currentItems.map(i => i.product.id);
      const { data, error } = await supabase
        .from("products")
        .select("id, price, original_price, stock, is_active")
        .in("id", ids);
      if (error || !Array.isArray(data)) return;
      const byId = new Map(data.map((p: any) => [p.id, p]));
      setItems(prev => prev
        .filter(i => {
          const live = byId.get(i.product.id);
          return !live || live.is_active !== false;
        })
        .map(i => {
          const live: any = byId.get(i.product.id);
          if (!live) return i;
          const livePrice = (Number(live.price) || 0) / 100;
          const liveOrig = live.original_price ? Number(live.original_price) / 100 : i.product.original;
          return {
            ...i,
            product: {
              ...i.product,
              price: livePrice,
              original: liveOrig,
              stock: Number(live.stock) || 0,
            },
          };
        })
      );
    } catch {}
  };

  // Load from LocalStorage / Backend API and reconcile live DB prices
  useEffect(() => {
    const justLoggedOut = prevIsLoggedIn.current === true && !isLoggedIn;
    if (justLoggedOut) isLoggingOut.current = true;
    prevIsLoggedIn.current = isLoggedIn;

    const isAstro = user?.role === "astrologer" || user?.user_metadata?.role === "astrologer";

    if (justLoggedOut) {
      // User just logged out — clear current view
      setItems([]);
      safeLocalStorage.removeItem("Ishavya_cart");
      safeLocalStorage.removeItem("Ishavya_buy_now_intent");
      setTimeout(() => { isLoggingOut.current = false; }, 100);
    } else if (user?.id && !isAstro) {
      let initial: CartItem[] = [];
      const userCart = safeLocalStorage.getItem(`Ishavya_user_cart_${user.id}`);
      if (userCart) {
        try { initial = JSON.parse(userCart); } catch (e) {}
      } else {
        const local = safeLocalStorage.getItem("Ishavya_cart");
        if (local) {
          try { initial = JSON.parse(local); } catch (e) {}
        }
      }
      if (initial.length) setItems(initial);

      // Fetch authoritative cart with live DB prices from backend
      api("/cart")
        .then((remoteItems: any) => {
          if (Array.isArray(remoteItems) && remoteItems.length > 0) {
            const mapped: CartItem[] = remoteItems.map((r: any) => {
              const { qty, is_temporary, subtotal: _s, ...prod } = r;
              return { product: prod as IshavyaProduct, qty: qty || 1 };
            });
            setItems(mapped);
          } else if (initial.length > 0) {
            reconcilePricesFromDb(initial);
          }
        })
        .catch(() => {
          if (initial.length > 0) reconcilePricesFromDb(initial);
        });
    } else if (!isAstro) {
      const local = safeLocalStorage.getItem("Ishavya_cart");
      if (local) {
        try {
          const parsed = JSON.parse(local);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setItems(parsed);
            reconcilePricesFromDb(parsed);
          }
        } catch (e) {}
      }
    }
    // Batched with the setItems calls above, so no render sees "ready" while a
    // stored cart is still missing.
    setCartReady(true);
  }, [isLoggedIn, user?.id]);

  useEffect(() => {
    if (!isLoggingOut.current) {
      const isAstrologer = user?.role === "astrologer" || user?.user_metadata?.role === "astrologer";
      if (isAstrologer) return;

      if (user?.id) {
        safeLocalStorage.removeItem("Ishavya_cart");
        const key = `Ishavya_user_cart_${user.id}`;
        if (items.length > 0) safeLocalStorage.setItem(key, JSON.stringify(items));
        else safeLocalStorage.removeItem(key);
      } else {
        if (items.length > 0) safeLocalStorage.setItem("Ishavya_cart", JSON.stringify(items));
        else safeLocalStorage.removeItem("Ishavya_cart");
      }
    }
  }, [items, user?.id]);

  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(() => {
    try {
      const saved = safeSessionStorage.getItem("Ishavya_applied_coupon");
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const cartCount = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0);

  const [couponsMap, setCouponsMap] = useState<Record<string, CouponDef>>(VALID_COUPONS);

  // Fetch dynamic coupons from Supabase DB on mount
  useEffect(() => {
    Promise.resolve(
      // Active coupons only: an inactive row, like a switched-off test code,
      // would otherwise still be offered here and then refused at payment.
      supabase.from("coupons").select("*").eq("is_active", true)
    ).then(({ data, error }) => {
      if (data && data.length > 0 && !error) {
        const merged: Record<string, CouponDef> = { ...VALID_COUPONS };
        const now = Date.now();
        data.forEach((c: any) => {
          // The backend refuses expired rows and never prices a fixed_total row
          // from this table, so don't offer them either.
          if (c.expiry_date && new Date(c.expiry_date).getTime() < now) return;
          if (c.type === "fixed_total") return;
          if (c.code) {
            const rowType: CouponDef["type"] = c.type === "flat" ? "flat" : "percent";
            const rowValue = Number(c.value) || 10;
            merged[c.code.trim().toUpperCase()] = {
              type: rowType,
              value: rowValue,
              label: c.label || (rowType === "flat" ? `₹${rowValue} OFF` : `${rowValue}% OFF sacred items`),
              ...(c.minimum_order ? { minPurchase: Number(c.minimum_order) } : {})
            };
          }
        });
        setCouponsMap(merged);
      }
    }).catch(() => {});
  }, []);

  let discount = 0;
  if (appliedCoupon && subtotal > 0) {
    if (appliedCoupon.type === "percent") {
      // Whole rupees, rounded down — the backend prices it the same way, so the
      // total shown here is the total Razorpay charges.
      discount = Math.floor((subtotal * appliedCoupon.value) / 100);
    } else if (appliedCoupon.type === "fixed_total") {
      // `value` is the final price to charge, not an amount off.
      discount = Math.max(0, subtotal - appliedCoupon.value);
    } else {
      discount = Math.min(subtotal, appliedCoupon.value);
    }
  }

  const total = Math.max(0, subtotal - discount);

  const applyCoupon = (code: string) => {
    const cleanCode = code.trim().toUpperCase();
    const found = couponsMap[cleanCode] || VALID_COUPONS[cleanCode];
    if (!found) {
      return { success: false, message: "That code isn't valid." };
    }
    if (found.minPurchase && subtotal < found.minPurchase) {
      return { success: false, message: `Add ₹${(found.minPurchase - subtotal).toLocaleString("en-IN")} more to use ${cleanCode}.` };
    }
    const coupon: AppliedCoupon = {
      code: cleanCode,
      type: found.type,
      value: found.value,
      label: found.label
    };
    setAppliedCoupon(coupon);
    safeSessionStorage.setItem("Ishavya_applied_coupon", JSON.stringify(coupon));
    return { success: true, message: `Coupon ${cleanCode} applied!` };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    safeSessionStorage.removeItem("Ishavya_applied_coupon");
  };

  const addToCart = async (product: IshavyaProduct, qty: number = 1, openSidebar: boolean = false) => {
    setItems(prev => {
      const existing = prev.find(i => i.product.id === product.id);
      if (existing) return prev.map(i => i.product.id === product.id ? { ...i, product, qty: i.qty + qty } : i);
      return [...prev, { product, qty }];
    });
    if (openSidebar) {
      setShowCart(true);
    } else {
      showToast(product.name);
    }

    if (isLoggedIn) {
      await api("/cart", {
        method: "POST",
        body: JSON.stringify({ productId: product.id, qty })
      }).catch(e => console.error("Error adding to cart", e));
    }
  };

  const removeFromCart = async (id: number) => {
    setItems(prev => prev.filter(i => i.product.id !== id));
    if (isLoggedIn) {
      await api(`/cart/${id}`, { method: "DELETE" }).catch(e => console.error("Error removing from cart", e));
    }
  };

  const updateQty = async (id: number, delta: number) => {
    let newQty = 1;
    setItems(prev => prev.map(i => {
      if (i.product.id === id) {
        newQty = Math.max(1, i.qty + delta);
        return { ...i, qty: newQty };
      }
      return i;
    }));
    
    if (isLoggedIn) {
      await api(`/cart/${id}`, {
        method: "PUT",
        body: JSON.stringify({ qty: newQty })
      }).catch(e => console.error("Error updating cart", e));
    }
  };

  const clearCart = async () => {
    setItems([]);
    if (isLoggedIn) {
      await api("/cart", { method: "DELETE" }).catch(e => console.error("Error clearing cart", e));
    } else {
      safeLocalStorage.removeItem("Ishavya_cart");
    }
  };

  return (
    <CartContext.Provider value={{
      items, cartCount, subtotal, discount, total,
      appliedCoupon, applyCoupon, removeCoupon,
      showCart, openCart: () => { setShowCart(true); reconcilePricesFromDb(items); }, closeCart: () => setShowCart(false),
      addToCart, removeFromCart, updateQty, clearCart, toast, cartReady,
    }}>
      {children}
      {/* Add-to-cart toast for Web DOM */}
      {typeof document !== "undefined" && (
        <div
          style={{
            position: "fixed",
            top: 24,
            left: "50%",
            transform: `translateX(-50%) translateY(${toast ? "0" : "-120%"})`,
            opacity: toast ? 1 : 0,
            transition: "all 0.35s cubic-bezier(0.4,0,0.2,1)",
            zIndex: 9999,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "12px 20px",
              borderRadius: 16,
              background: "rgba(91,31,36,0.95)",
              backdropFilter: "blur(12px)",
              boxShadow: "0 8px 32px rgba(91,31,36,0.3), 0 2px 8px rgba(0,0,0,0.1)",
              color: "#FAF7F2",
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 13,
              fontWeight: 600,
              whiteSpace: "nowrap",
              maxWidth: "90vw",
            }}
          >
            <Check size={16} strokeWidth={2.5} />
            <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
              {toast} added to cart
            </span>
          </div>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
