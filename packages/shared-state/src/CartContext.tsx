import { createContext, useContext, useState, ReactNode, useEffect, useRef } from "react";
import { Check } from "lucide-react";
import { IshavyaProduct } from "@ishavya/shared-types/product";
import { CartItem } from "@ishavya/shared-types/cart";
import { useAuth } from "@ishavya/shared-auth";
import { api } from "@ishavya/shared-api";
import { supabase } from "@ishavya/shared-services";
import { safeLocalStorage, safeSessionStorage } from "@ishavya/shared-utils/storage";

export interface AppliedCoupon {
  code: string;
  type: "percent" | "flat" | "fixed_total";
  value: number;
  label: string;
  minPurchase?: number;
}

interface CartContextValue {
  items: CartItem[];
  cartCount: number;
  subtotal: number;
  discount: number;
  total: number;
  appliedCoupon: AppliedCoupon | null;
  applyCoupon: (code: string) => Promise<{ success: boolean; message: string }>;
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

  let discount = 0;
  if (appliedCoupon && subtotal > 0) {
    if (appliedCoupon.minPurchase && subtotal < appliedCoupon.minPurchase) {
      discount = 0;
    } else if (appliedCoupon.type === "percent") {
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

  const applyCoupon = async (code: string): Promise<{ success: boolean; message: string }> => {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return { success: false, message: "Enter a coupon code." };
    try {
      const res: any = await api("/orders/validate-coupon", {
        method: "POST",
        body: JSON.stringify({ code: cleanCode, subtotal }),
      });
      if (!res?.valid || !res?.coupon) {
        return { success: false, message: res?.message || "That code isn't valid." };
      }
      const coupon: AppliedCoupon = {
        code: res.coupon.code,
        type: res.coupon.type,
        value: Number(res.coupon.value),
        label: res.coupon.label,
        ...(res.coupon.minPurchase ? { minPurchase: Number(res.coupon.minPurchase) } : {}),
      };
      setAppliedCoupon(coupon);
      safeSessionStorage.setItem("Ishavya_applied_coupon", JSON.stringify(coupon));
      return { success: true, message: `Coupon ${coupon.code} applied!` };
    } catch (e: any) {
      return { success: false, message: e?.message || "Couldn't check that code right now." };
    }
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
