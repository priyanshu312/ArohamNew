import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Lock, ChevronLeft, ChevronRight, ShieldCheck, Tag, ChevronDown, CreditCard, EyeOff, MapPin } from "lucide-react";
import { MAROON, GOLD, IVORY, SANS, SERIF, PRICE_FONT } from "@ishavya/shared-config/theme";
import { useCart } from "@ishavya/shared-state";
import { useAuth } from "@ishavya/shared-auth";
import { api } from "@ishavya/shared-api";
import { cachedDeliveryEstimate, FALLBACK_DELIVERY } from "@ishavya/shared-api/shipping";
import { EmptyCheckout } from "@visual/components/checkout/EmptyCheckout";

declare global {
  interface Window {
    Razorpay: any;
  }
}

// Razorpay publishable key id — safe in frontend. The backend also returns the
// authoritative keyId in the create-order response (used below); this is only
// the pre-response default.
const RAZORPAY_KEY_ID = (import.meta.env.VITE_RAZORPAY_KEY_ID as string) || "rzp_test_TZzqUOKBG1qjVY";

function CheckoutHeader() {
  const navigate = useNavigate();
  return (
    <div className="w-full" style={{ background: "rgba(250,247,242,0.97)", borderBottom: "1px solid rgba(91,31,36,0.08)", boxShadow: "0 1px 12px rgba(91,31,36,0.05)" }}>
      <div className="max-w-7xl mx-auto px-5 lg:px-10 h-14 lg:h-16 flex items-center justify-between">
        <button onClick={() => navigate("/")} className="flex items-center gap-2.5 group">
          <div className="w-7 h-7 lg:w-8 lg:h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0" style={{ background: `linear-gradient(135deg,${MAROON},#E78B2F)`, color: IVORY, fontFamily: SERIF }}>ॐ</div>
          <span className="hidden sm:inline text-lg lg:text-xl font-semibold tracking-wide" style={{ fontFamily: SERIF, color: MAROON }}>Ishavya</span>
        </button>
        <span className="text-xs font-medium tracking-widest uppercase" style={{ color: "#9A8A78" }}>Secure Checkout</span>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full" style={{ background: "rgba(200,160,68,0.1)", border: "1px solid rgba(200,160,68,0.22)" }}>
          <Lock size={10} style={{ color: GOLD }} /><span className="text-[10px] font-semibold" style={{ color: "#8B6914" }}>SSL Secured</span>
        </div>
      </div>
    </div>
  );
}

export function PaymentPage() {
  const navigate = useNavigate();
  const { items, clearCart, subtotal, discount, total, appliedCoupon, applyCoupon, removeCoupon, cartReady } = useCart();
  const { user, openAuth } = useAuth();
  const [placing, setPlacing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"online" | "cod">("online");
  const [couponInput, setCouponInput] = useState("");
  const [couponMsg, setCouponMsg] = useState<{ success: boolean; message: string } | null>(null);
  const [showCouponCelebration, setShowCouponCelebration] = useState(false);
  const [showMobileItems, setShowMobileItems] = useState(false);

  const savedShippingAddr = (() => {
    try { return JSON.parse(sessionStorage.getItem("Ishavya_shipping_addr") || "null"); } catch { return null; }
  })();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    const shippingAddr = (() => {
      try { return JSON.parse(sessionStorage.getItem("Ishavya_shipping_addr") || "null"); } catch { return null; }
    })();

    if (!shippingAddr || (!shippingAddr.address_line1 && !shippingAddr.line1 && !shippingAddr.address && !shippingAddr.city)) {
      alert("No delivery address selected. Please provide a delivery address first.");
      navigate("/checkout/shipping", { replace: true });
    }
  }, [navigate]);

  // Cache total in session so confirmation page doesn't flash ₹0
  useEffect(() => {
    if (total > 0) {
      sessionStorage.setItem("Ishavya_order_total", String(total));
    }
  }, [total]);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    const res = await applyCoupon(couponInput);
    setCouponMsg(res);
    if (res.success) {
      setCouponInput("");
      setShowCouponCelebration(true);
      setTimeout(() => setShowCouponCelebration(false), 4000);
    }
  };

  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (window.Razorpay) { resolve(true); return; }
      let attempts = 0;
      const tryLoad = () => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => {
          attempts++;
          if (attempts < 3) {
            setTimeout(tryLoad, 1000);
          } else {
            resolve(false);
          }
        };
        document.body.appendChild(script);
      };
      tryLoad();
    });
  };

  const handlePay = async () => {
    if (items.length === 0) { alert("Your cart is empty."); return; }

    setPlacing(true);
    try {
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        alert("Failed to load payment gateway. Please check your internet connection and try again.");
        setPlacing(false);
        return;
      }

      // Read shipping address saved by ShippingPage
      const shippingAddr = (() => {
        try { return JSON.parse(sessionStorage.getItem("Ishavya_shipping_addr") || "null"); } catch { return null; }
      })();

      if (!shippingAddr || (!shippingAddr.address_line1 && !shippingAddr.line1 && !shippingAddr.address)) {
        alert("No delivery address selected. Please provide a delivery address first.");
        setPlacing(false);
        navigate("/checkout/shipping");
        return;
      }

      let rzpKey = RAZORPAY_KEY_ID;
      let rzpOrderId: string | undefined = undefined;
      let internalOrderId: string;
      let amountPaisa = Math.round(total * 100);

      // The backend MUST create the order before a single rupee is collected.
      // There used to be a "graceful fallback" here that swallowed the error and
      // charged the customer against a client-generated UUID with no Razorpay
      // order_id. The money left their account, but the server had no record to
      // confirm: /payments/verify had nothing to check the signature against,
      // the order never reached CONFIRMED, Shiprocket was never dispatched, and
      // "Cancel Order" 404'd because that id existed only in the browser.
      // A checkout we cannot record is a checkout we must not take.
      try {
        const orderData = await api("/orders", {
          method: "POST",
          body: JSON.stringify({
            items: items.map(i => ({ id: i.product.id, qty: i.qty })),
            address: shippingAddr,
            checkoutType: "cart",
            promoCode: appliedCoupon?.code || undefined
          })
        });

        if (!orderData?.orderId || !orderData?.razorpayOrderId) {
          throw new Error("The server did not return a payable order.");
        }

        if (orderData.keyId) rzpKey = orderData.keyId;
        rzpOrderId = orderData.razorpayOrderId;
        internalOrderId = orderData.orderId;
        if (orderData.amount) amountPaisa = orderData.amount;

        // The server recomputes pricing. If a coupon was shown but the server
        // didn't apply it, stop — don't charge the customer the discounted total
        // they're looking at.
        if (appliedCoupon && orderData?.pricing && !orderData.pricing.promoApplied) {
          removeCoupon();
          setPlacing(false);
          setCouponMsg({ success: false, message: orderData.pricing.promoReason || `${appliedCoupon.code} couldn't be applied to this order.` });
          alert(`Coupon ${appliedCoupon.code} isn't valid for this order — the price has been updated. Please review and pay again.`);
          return;
        }
      } catch (backendErr: any) {
        console.error("Order creation failed — refusing to open checkout:", backendErr);
        setPlacing(false);
        if (backendErr?.status === 401) {
          // Cart and address stay put, so paying again after logging in
          // picks up exactly where this left off.
          alert("Your login has expired, so we have not charged you.\n\nPlease log in again and tap Pay — your cart and address are saved.");
          openAuth();
          return;
        }
        alert(
          `We couldn't start your order, so we have not charged you.\n\n` +
          `${backendErr?.message || "The server is unreachable."}\n\n` +
          `Please try again in a moment. If it keeps happening, contact us on WhatsApp and nothing will be lost.`
        );
        return;
      }

      // Format phone properly for Razorpay — ensure full 10-digit with +91
      const rawPhone = String(user?.user_metadata?.phone || shippingAddr?.phone || "").replace(/\D/g, "");
      const cleanPhone = rawPhone.length > 10 ? rawPhone.slice(-10) : rawPhone;
      const fullContact = cleanPhone.length === 10 ? `+91${cleanPhone}` : cleanPhone;

      // The order row is created BEFORE payment is attempted, so closing the
      // Razorpay window or failing a card used to strand it as PENDING forever:
      // `ondismiss` only reset the button. Those ghosts then showed up in the
      // customer's order history as things they had apparently bought.
      // /orders/:id/cancel already accepts PENDING orders (it also releases the
      // reserved stock) — it was simply never called. internalOrderId is always
      // a backend-issued id now, so this always has a real row to cancel.
      let abandonHandled = false;
      const abandonOrder = async (why: string) => {
        if (abandonHandled) return;
        abandonHandled = true;
        try {
          await api(`/orders/${internalOrderId}/cancel`, { method: "POST" });
        } catch (err) {
          // Non-fatal: the customer has not paid, so the worst case is the same
          // stray PENDING row we had before rather than anything they can see.
          console.warn(`Could not cancel abandoned order (${why}):`, err);
        }
      };

      const options: any = {
        key: rzpKey,
        amount: amountPaisa,
        currency: "INR",
        name: "Ishavya",
        description: "Sacred Products – Temple Energized",
        image: `${window.location.origin}/icon-192.png`,
        handler: async function (response: any) {
          try {
            // The verify call is the moment the order becomes real: it checks
            // the Razorpay signature, marks the order CONFIRMED, commits stock
            // and hands the order to Shiprocket. Its failure used to be
            // swallowed by `.catch(() => {})` while the UI cheerfully wrote a
            // fake "Processing" order into localStorage — which is how an order
            // Shiprocket had never seen appeared in My Orders and then 404'd on
            // cancel. Let it throw so the customer is told the truth.
            await api("/payments/verify", {
              method: "POST",
              body: JSON.stringify({
                orderId: internalOrderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              })
            });

            // No localStorage order mirror. The server owns order state; a
            // browser copy can only ever drift from it or outlive it.

            sessionStorage.setItem("Ishavya_last_order_items", JSON.stringify(items));
            // The date the customer was shown at checkout, for the confirmation page.
            const eta = cachedDeliveryEstimate(shippingAddr?.pincode || shippingAddr?.pin || "");
            sessionStorage.setItem("Ishavya_order_eta", eta?.deliveryDate || FALLBACK_DELIVERY);
            sessionStorage.removeItem("Ishavya_shipping_addr");
            sessionStorage.setItem("Ishavya_last_order_id", String(internalOrderId));
            sessionStorage.setItem("Ishavya_order_total", String(total));
            
            setTimeout(() => {
              clearCart();
            }, 500);

            navigate("/checkout/confirm");
          } catch (e: any) {
            // The money was taken but we could not confirm the order. Showing
            // the normal confirmation screen here was how a failed verify still
            // looked like a successful purchase. Say what actually happened and
            // keep the cart, so the customer has something to act on.
            console.error("Verification error:", e);
            setPlacing(false);
            alert(
              `Your payment went through, but we could not confirm the order on our side.\n\n` +
              `Payment ref: ${response?.razorpay_payment_id || "unknown"}\n\n` +
              `Please send us that reference on WhatsApp (8306160032) and we will confirm or refund it right away. Do not pay again.`
            );
          }
        },
        prefill: {
          name: user?.user_metadata?.full_name || shippingAddr?.full_name || shippingAddr?.name || "Devotee",
          email: user?.email || shippingAddr?.email || "",
          contact: fullContact
        },
        notes: { items_count: items.length },
        theme: { color: MAROON },
        modal: {
          ondismiss: () => {
            setPlacing(false);
            abandonOrder("closed the payment window");
          }
        }
      };

      if (rzpOrderId) {
        options.order_id = rzpOrderId;
      }

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (response: any) {
        alert("Payment failed: " + (response.error?.description || "Please try again."));
        setPlacing(false);
        abandonOrder("payment failed");
      });
      rzp.open();

    } catch (e: any) {
      console.error("Payment init error:", e);
      alert("Error initiating payment. Please try again.");
      setPlacing(false);
    }
  };

  const handlePlaceCodOrder = async () => {
    if (items.length === 0) { alert("Your cart is empty."); return; }

    setPlacing(true);
    try {
      const shippingAddr = (() => {
        try { return JSON.parse(sessionStorage.getItem("Ishavya_shipping_addr") || "null"); } catch { return null; }
      })();

      if (!shippingAddr) {
        alert("No delivery address selected. Please provide a delivery address first.");
        setPlacing(false);
        navigate("/checkout/shipping");
        return;
      }

      // Same rule as the online path: no server-side order, no order. A
      // client-minted `ORD-COD-…` id is not something we can pick, pack or
      // cancel — it only ever became a phantom row in the customer's history.
      let internalOrderId: string;
      try {
        const orderData = await api("/orders", {
          method: "POST",
          body: JSON.stringify({
            items: items.map(i => ({ id: i.product.id, qty: i.qty })),
            address: shippingAddr,
            paymentMode: "COD",
            checkoutType: "cart",
            promoCode: appliedCoupon?.code || undefined
          })
        });

        if (!orderData?.orderId) throw new Error("The server did not return an order.");
        internalOrderId = orderData.orderId;
      } catch (backendErr: any) {
        console.error("COD order creation failed:", backendErr);
        setPlacing(false);
        alert(
          `We couldn't place your order just now, and nothing has been confirmed.\n\n` +
          `${backendErr?.message || "The server is unreachable."}\n\nPlease try again in a moment.`
        );
        return;
      }

      sessionStorage.setItem("Ishavya_last_order_items", JSON.stringify(items));
      sessionStorage.removeItem("Ishavya_shipping_addr");
      sessionStorage.setItem("Ishavya_last_order_id", String(internalOrderId));
      sessionStorage.setItem("Ishavya_order_total", String(total));
      sessionStorage.setItem("Ishavya_payment_mode", "COD");

      setTimeout(() => {
        clearCart();
      }, 500);

      navigate("/checkout/confirm");
    } catch (e: any) {
      console.error("COD Order Placement error:", e);
      sessionStorage.setItem("Ishavya_last_order_items", JSON.stringify(items));
      setTimeout(() => clearCart(), 500);
      navigate("/checkout/confirm");
    } finally {
      setPlacing(false);
    }
  };

  // The cart is read from storage just after first render, so an empty `items`
  // array means nothing until `cartReady` flips. Show the bare header while it
  // loads (no ₹0 flash), then either the real page or an empty-cart message.
  // Never a redirect: that would bounce a shopper whose cart is still loading.
  if (!cartReady || items.length === 0) {
    return (
      <div className="w-full overflow-x-hidden" style={{ background: "#FAF7F2", minHeight: "100vh", fontFamily: SANS }}>
        <CheckoutHeader />
        {cartReady && <EmptyCheckout />}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-hidden" style={{ background: "#FAF7F2", minHeight: "100vh", fontFamily: SANS }}>
      <CheckoutHeader />
      {/* Coupon celebration overlay */}
      {showCouponCelebration && (
        <div className="fixed top-0 left-0 right-0 z-50 flex justify-center pt-20 pointer-events-none">
          <div className="px-6 py-4 rounded-2xl shadow-2xl pointer-events-auto" style={{ background: "linear-gradient(135deg,#2E8B57,#4ACA6A)", color: "#FFFFFF", animation: "slideDown 0.4s ease" }}>
            <style>{`@keyframes slideDown{from{opacity:0;transform:translateY(-20px)}to{opacity:1;transform:translateY(0)}}`}</style>
            <p className="text-lg font-bold text-center">Coupon applied</p>
            <p className="text-sm text-center mt-1">You saved ₹{discount.toLocaleString("en-IN")} on this order!</p>
          </div>
        </div>
      )}
      {/* Page header */}
      <div className="pt-4 pb-4 sm:pt-6 sm:pb-6 lg:pt-8 lg:pb-6 relative overflow-hidden" style={{ background: "linear-gradient(135deg,#F5EDE0,#FAF7F2,#F0E8D8)" }}>
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `repeating-linear-gradient(0deg,${MAROON} 0,${MAROON} 1px,transparent 1px,transparent 48px),repeating-linear-gradient(90deg,${MAROON} 0,${MAROON} 1px,transparent 1px,transparent 48px)` }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <button onClick={() => navigate("/checkout/shipping", { replace: true })} className="inline-flex items-center gap-2 mb-3 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all hover:shadow-md active:scale-95" style={{ background: "#FFFFFF", color: MAROON, border: `1px solid rgba(91,31,36,0.15)`, boxShadow: "0 2px 8px rgba(91,31,36,0.08)" }}>
            <ChevronLeft size={16} /> Back to Delivery
          </button>
          <div className="flex items-center gap-2 mb-2 text-xs" style={{ color: "#9A8A78" }}>
            <span>Cart</span><ChevronRight size={12} /><span style={{ color: MAROON }}>Delivery Details</span><ChevronRight size={12} /><span className="font-medium" style={{ color: MAROON }}>Payment</span>
          </div>
          <div className="flex items-center gap-3 mb-1">
            <h1 style={{ fontFamily: SERIF, fontSize: "clamp(1.5rem,4vw,2.5rem)", fontWeight: 500, color: MAROON, lineHeight: 1.1 }}>Secure Payment</h1>
          </div>
          <p className="text-xs sm:text-sm" style={{ color: "#7A6A58" }}>Complete your sacred purchase securely via Razorpay.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 pb-24 lg:pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 sm:gap-10 items-start">
          {/* Left — Pay via Razorpay card */}
          <div className="space-y-4">
            {/* Ultra-compact Coupon Bar */}
            <div className="rounded-2xl p-3 sm:p-4" style={{ background: "#FFFFFF", border: "1px solid rgba(91,31,36,0.08)", boxShadow: "0 2px 12px rgba(91,31,36,0.04)" }}>
              {appliedCoupon ? (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl" style={{ background: "rgba(74,138,74,0.08)", border: "1px solid rgba(74,138,74,0.2)" }}>
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="text-xs font-bold px-2.5 py-1.5 rounded-lg flex-shrink-0" style={{ background: "rgba(74,138,74,0.18)", color: "#1B5E20" }}>{appliedCoupon.code}</span>
                    <div className="flex flex-col min-w-0 justify-center">
                      <span className="text-xs font-bold text-emerald-800 whitespace-nowrap">You save ₹{discount.toLocaleString("en-IN")}!</span>
                      <span className="text-[11px] font-medium text-emerald-700 truncate">{appliedCoupon.label}</span>
                    </div>
                  </div>
                  <button onClick={() => { removeCoupon(); setCouponMsg(null); setShowCouponCelebration(false); }} className="text-xs font-semibold px-2.5 py-1 text-red-600 hover:bg-red-50 rounded-lg flex-shrink-0">Remove</button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 flex-shrink-0 text-xs font-semibold" style={{ color: MAROON }}>
                      <Tag size={13} style={{ color: GOLD }} />
                      <span className="hidden sm:inline">Coupon:</span>
                    </div>
                    <input
                      type="text"
                      value={couponInput}
                      onChange={e => { setCouponInput(e.target.value.toUpperCase()); setCouponMsg(null); }}
                      placeholder="Coupon code (e.g. ISHAVYA10)"
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl text-xs outline-none uppercase font-semibold truncate"
                      style={{ border: "1px solid rgba(91,31,36,0.15)", background: "#FAF7F2", color: MAROON }}
                      onKeyDown={e => { if (e.key === "Enter") handleApplyCoupon(); }}
                    />
                    <button
                      onClick={handleApplyCoupon}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase transition-all active:scale-95 flex-shrink-0"
                      style={{ background: MAROON, color: IVORY }}
                    >
                      Apply
                    </button>
                  </div>
                  {couponMsg && (
                    <p className={`text-[11px] font-medium mt-1.5 ${couponMsg.success ? "text-emerald-600" : "text-red-500"}`}>
                      {couponMsg.message}
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Online Payment Card (Razorpay) */}
            <div className="rounded-3xl overflow-hidden" style={{ background: "#FFFFFF", border: "1px solid rgba(91,31,36,0.08)", boxShadow: "0 2px 20px rgba(91,31,36,0.04)" }}>
              <div className="px-4 sm:px-6 pt-3.5 sm:pt-4 pb-2.5" style={{ borderBottom: "1px solid rgba(91,31,36,0.06)" }}>
                <h2 className="text-base font-semibold" style={{ fontFamily: SERIF, color: MAROON }}>Payment Details</h2>
              </div>
              <div className="p-4 sm:p-6 flex flex-col items-center text-center gap-3.5 sm:gap-5">
                {/* Razorpay brand */}
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shadow-md" style={{ background: "linear-gradient(135deg,#072654,#3395FF)" }}>
                    <span className="text-white font-black text-lg sm:text-xl" style={{ fontFamily: "sans-serif" }}>R</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ fontFamily: SERIF, color: MAROON }}>Pay Securely with Razorpay</p>
                    <p className="text-[10px] sm:text-xs mt-0.5" style={{ color: "#9A8A78" }}>UPI · Cards · Net Banking · Wallets · EMI</p>
                  </div>
                </div>

                {/* Total amount */}
                <div className="w-full rounded-2xl py-3 px-4 sm:px-6" style={{ background: "linear-gradient(135deg,#FAF0D8,#FAF7F2)", border: "1px solid rgba(200,160,68,0.22)" }}>
                  <p className="text-[11px] mb-0.5" style={{ color: "#9A8A78" }}>Total Amount</p>
                  <p className="text-2xl sm:text-3xl font-semibold" style={{ fontFamily: PRICE_FONT, color: MAROON }}>₹{total.toLocaleString("en-IN")}</p>
                  <p className="text-[10px] sm:text-xs mt-0.5" style={{ color: "#4A8A4A" }}>Includes free shipping + GST</p>
                </div>

                {/* Pay button */}
                <button
                  onClick={handlePay}
                  disabled={placing || items.length === 0}
                  className="w-full py-3.5 rounded-2xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 transition-all hover:opacity-90 hover:shadow-xl disabled:opacity-60"
                  style={{ background: `linear-gradient(135deg,#072654,#3395FF)`, color: "#FFFFFF" }}
                >
                  {placing
                    ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Processing…</>
                    : <><Lock size={15} />Pay ₹{total.toLocaleString("en-IN")} with Razorpay</>
                  }
                </button>

                <p className="text-[10px]" style={{ color: "#B0A090" }}>
                  By proceeding, you agree to our Terms & Conditions. Your payment is processed securely by Razorpay.
                </p>
              </div>
            </div>

          </div>

          {/* Right sidebar – order summary / payment breakdown */}
          <div className="lg:sticky lg:top-24">
            <div className="rounded-3xl overflow-hidden" style={{ background: "#FFFFFF", border: "1px solid rgba(91,31,36,0.08)", boxShadow: "0 4px 30px rgba(91,31,36,0.07)" }}>
              <div className="px-6 pt-6 pb-4 lg:pt-4 lg:pb-3" style={{ borderBottom: "1px solid rgba(91,31,36,0.06)" }}><h2 className="text-lg font-semibold" style={{ fontFamily: SERIF, color: MAROON }}>Order Summary</h2></div>
              
              {/* Mobile: collapsible items */}
              <div className="lg:hidden px-6 py-3" style={{ borderBottom: "1px solid rgba(91,31,36,0.06)" }}>
                <button onClick={() => setShowMobileItems(!showMobileItems)} className="w-full flex items-center justify-between text-sm" style={{ color: MAROON }}>
                  <span className="font-medium">{items.length} item{items.length !== 1 ? "s" : ""}</span>
                  <ChevronDown size={16} style={{ transform: showMobileItems ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.2s" }} />
                </button>
                {showMobileItems && (
                  <div className="mt-3 space-y-2">
                    {items.map(({ product: p, qty }) => (
                      <div key={p.id} className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-amber-50"><img src={p.img} alt={p.name} className="w-full h-full object-cover" loading="lazy" decoding="async" /></div>
                        <div className="flex-1 min-w-0"><p className="text-xs font-semibold truncate" style={{ fontFamily: SERIF, color: MAROON }}>{p.name}</p><p className="text-[10px]" style={{ color: "#9A8A78" }}>Qty: {qty}</p></div>
                        <span className="text-xs font-semibold" style={{ fontFamily: PRICE_FONT, color: MAROON }}>₹{(p.price * qty).toLocaleString("en-IN")}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Desktop: always show items */}
              <div className="hidden lg:block px-6 py-3 space-y-2" style={{ borderBottom: "1px solid rgba(91,31,36,0.06)" }}>
                {items.map(({ product: p, qty }) => (
                  <div key={p.id} className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-amber-50"><img src={p.img} alt={p.name} className="w-full h-full object-cover" loading="lazy" decoding="async" /></div>
                    <div className="flex-1 min-w-0"><p className="text-xs font-semibold truncate" style={{ fontFamily: SERIF, color: MAROON }}>{p.name}</p><p className="text-[10px]" style={{ color: "#9A8A78" }}>Qty: {qty}</p></div>
                    <span className="text-xs font-semibold" style={{ fontFamily: PRICE_FONT, color: MAROON }}>₹{(p.price * qty).toLocaleString("en-IN")}</span>
                  </div>
                ))}
              </div>

              {/* Shipping To address */}
              {savedShippingAddr && (
                <div className="px-6 py-3.5" style={{ borderBottom: "1px solid rgba(91,31,36,0.06)", background: "rgba(250,247,242,0.6)" }}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] tracking-widest uppercase font-semibold flex items-center gap-1.5" style={{ color: "#9A8A78" }}>
                      <MapPin size={11} style={{ color: GOLD }} /> Shipping To
                    </span>
                    <button onClick={() => navigate("/checkout/shipping", { replace: true })} className="text-[11px] font-semibold underline decoration-dotted hover:opacity-70" style={{ color: MAROON }}>
                      Change
                    </button>
                  </div>
                  <p className="text-xs font-semibold" style={{ color: MAROON }}>
                    {savedShippingAddr.full_name || savedShippingAddr.name || "Recipient"}
                    {savedShippingAddr.phone ? ` · ${savedShippingAddr.phone}` : ""}
                  </p>
                  <p className="text-xs leading-relaxed mt-0.5" style={{ color: "#7A6A58" }}>
                    {[
                      savedShippingAddr.address_line1 || savedShippingAddr.line1 || savedShippingAddr.address,
                      savedShippingAddr.address_line2 || savedShippingAddr.line2,
                      savedShippingAddr.city,
                      savedShippingAddr.state,
                      savedShippingAddr.pincode || savedShippingAddr.pin,
                    ].filter(Boolean).join(", ")}
                  </p>
                </div>
              )}

              {/* Payment breakdown — always visible */}
              <div className="px-6 py-5 lg:py-3 space-y-3 lg:space-y-2">
                <div className="flex justify-between text-sm"><span style={{ color: "#7A6A58" }}>Subtotal</span><span style={{ color: MAROON, fontFamily: PRICE_FONT, fontWeight: 600 }}>₹{subtotal.toLocaleString("en-IN")}</span></div>
                {appliedCoupon && discount > 0 && (
                  <div className="flex justify-between text-sm"><span style={{ color: "#2E8B57" }}>Discount ({appliedCoupon.code})</span><span style={{ color: "#2E8B57", fontFamily: PRICE_FONT, fontWeight: 600 }}>−₹{discount.toLocaleString("en-IN")}</span></div>
                )}
                <div className="flex justify-between text-sm"><span style={{ color: "#7A6A58" }}>Shipping</span><span style={{ color: "#4A8A4A", fontFamily: PRICE_FONT, fontWeight: 600 }}>FREE</span></div>
                <div className="flex justify-between text-sm"><span style={{ color: "#7A6A58" }}>GST (5% Included)</span><span style={{ color: "#4A8A4A", fontFamily: PRICE_FONT, fontWeight: 600 }}>INCLUDED</span></div>
                <div className="h-px" style={{ background: `linear-gradient(90deg,transparent,rgba(200,160,68,0.3),transparent)` }} />
                <div className="flex justify-between items-baseline"><span className="text-sm font-semibold" style={{ color: MAROON }}>Grand Total</span><span className="text-2xl font-semibold" style={{ fontFamily: PRICE_FONT, color: MAROON }}>₹{total.toLocaleString("en-IN")}</span></div>
              </div>
              <div className="px-6 pb-6 lg:pb-4">
                <button onClick={() => navigate("/checkout/shipping", { replace: true })} className="w-full py-3 rounded-2xl text-sm font-medium border transition-all hover:bg-amber-50" style={{ borderColor: "rgba(91,31,36,0.2)", color: MAROON }}>← Back to Address</button>
              </div>
            </div>

            {/* Trust badges (Moved to bottom of sidebar) */}
            <div className="mt-6 rounded-3xl p-6" style={{ background: "linear-gradient(135deg,#FAF0D8,#FAF7F2)", border: "1px solid rgba(200,160,68,0.22)" }}>
              <div className="flex items-center gap-2 mb-4"><ShieldCheck size={14} style={{ color: GOLD }} /><span className="text-sm font-semibold" style={{ fontFamily: SERIF, color: MAROON }}>100% Secure Checkout</span></div>
              <div className="grid grid-cols-2 sm:grid-cols-2 gap-2.5 sm:gap-3">
                {[{ I: Lock, l: "SSL Encrypted", s: "256-bit" }, { I: ShieldCheck, l: "PCI DSS", s: "Compliant" }, { I: CreditCard, l: "Razorpay", s: "Secured" }, { I: EyeOff, l: "No Data", s: "Stored" }].map(({ I, l, s }) => (
                  <div key={l} className="flex flex-col items-center text-center gap-1 p-3 rounded-2xl" style={{ background: "rgba(255,255,255,0.7)" }}>
                    <I size={18} strokeWidth={1.5} style={{ color: GOLD }} />
                    <span className="text-[10px] font-semibold" style={{ color: MAROON }}>{l}</span>
                    <span className="text-[9px]" style={{ color: "#9A8A78" }}>{s}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
