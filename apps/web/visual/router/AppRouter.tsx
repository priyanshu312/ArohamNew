import { Component, useEffect, useState, lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Routes, Route, Outlet, useLocation, Navigate, useNavigationType } from "react-router";
import { Nav } from "@visual/components/layout/Nav";
import { Footer } from "@visual/components/layout/Footer";
import { WhatsAppButton } from "@visual/components/layout/WhatsAppButton";
import { AstroChatWidget } from "@visual/components/product/AstroChatWidget";
import { FEATURE_CHAT } from "@visual/config/features";
import { CartSidebar } from "@visual/components/cart/CartSidebar";
import { AuthPage } from "@visual/components/auth/AuthPage";
import { NakshraLogoLoader } from "@visual/components/layout/NakshraLogoLoader";
import { HomePage } from "@visual/pages/HomePage";
import { ShopPage } from "@visual/pages/ShopPage";
import { ProductDetailPage } from "@visual/pages/ProductDetailPage";
import { ShippingPage } from "@visual/pages/ShippingPage";
import { PaymentPage } from "@visual/pages/PaymentPage";
import { ConfirmationPage } from "@visual/pages/ConfirmationPage";
import { ConsultPage } from "@visual/pages/ConsultPage";
import { ProfilePage } from "@visual/pages/ProfilePage";
import { AstrologerDashboard } from "@visual/pages/AstrologerDashboard";
import { ShippingPolicyPage } from "@visual/pages/ShippingPolicyPage";
import { ReturnPolicyPage } from "@visual/pages/ReturnPolicyPage";
import { FAQPage } from "@visual/pages/FAQPage";
import { ContactUsPage } from "@visual/pages/ContactUsPage";
import { TrackOrderPage } from "@visual/pages/TrackOrderPage";
import { PrivacyPolicyPage } from "@visual/pages/PrivacyPolicyPage";
import { TermsOfServicePage } from "@visual/pages/TermsOfServicePage";
import { BlogPage } from "@visual/pages/BlogPage";
import { WishlistPage } from "@visual/pages/WishlistPage";
import { NotFoundPage } from "@visual/pages/NotFoundPage";
import { useCart } from "@nakshra/shared-state";
import { useAuth } from "@nakshra/shared-auth";
import { MAROON, GOLD, IVORY, SERIF } from "@nakshra/shared-config/theme";

const AdminPortalRoot = lazy(() => import("@admin/AdminPortalRoot"));

class AdminErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white rounded-2xl border border-red-200 p-6 shadow-sm space-y-2">
            <h2 className="text-sm font-bold text-red-700">Admin Portal failed to load</h2>
            <p className="text-xs text-red-600 font-mono break-all">{this.state.error.message}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScrollManager() {
  const location = useLocation();
  const navType = useNavigationType();

  // Enable native browser scroll restoration for smooth gesture navigation on mobile
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "auto";
    }
  }, []);

  // Reset scroll on forward navigation only
  useEffect(() => {
    if (navType === "PUSH") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [location.pathname, navType]);

  return null;
}

function MainLayout() {
  const { showCart } = useCart();
  const { showAuth } = useAuth();
  const location = useLocation();

  const [isRouteLoading, setIsRouteLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  // Monitor network status for slow internet / offline
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Trigger smooth sacred logo transition on route change
  useEffect(() => {
    setIsRouteLoading(true);
    const timer = setTimeout(() => {
      setIsRouteLoading(false);
    }, 280);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col justify-between relative overflow-x-hidden">
      <Nav />
      {showCart && <CartSidebar />}
      {showAuth && <AuthPage />}
      
      {/* Slow network / Offline loader */}
      {isOffline && (
        <NakshraLogoLoader text="Connecting to Sacred Database... Please check internet connection" fullScreen={true} />
      )}

      {/* Route transition loader */}
      {isRouteLoading && !isOffline && (
        <div className="fixed top-0 left-0 right-0 z-[9999] h-1 overflow-hidden pointer-events-none">
          <div className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 animate-pulse" />
        </div>
      )}

      {/* Main page content with smooth fade-in transition */}
      <main key={location.pathname + location.search} className="page-transition-enter flex-1 w-full">
        <Outlet />
      </main>

      <Footer />
      <WhatsAppButton />
      {FEATURE_CHAT && <AstroChatWidget />}
    </div>
  );
}

function ProtectedRoute() {
  const { isLoggedIn, openAuth, verifySession } = useAuth();
  const { pathname } = useLocation();

  // Open the auth modal once when an unauthenticated user lands here.
  useEffect(() => {
    if (!isLoggedIn) openAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  // "Logged in" here is only what the browser remembers. Confirm with the
  // server on every guarded page, so a login that died mid-checkout is caught
  // at the address step rather than by a failed payment.
  useEffect(() => {
    if (isLoggedIn) verifySession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, pathname]);

  if (!isLoggedIn) {
    // Render a real page (not a blank screen) so closing the modal isn't a dead end.
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center px-6 py-32">
        <div className="max-w-sm w-full text-center">
          <div
            className="w-16 h-16 rounded-full mx-auto mb-5 flex items-center justify-center text-3xl"
            style={{ background: `linear-gradient(135deg, ${MAROON}, ${GOLD})`, color: IVORY, fontFamily: SERIF }}
          >
            ॐ
          </div>
          <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: SERIF, color: MAROON }}>
            Sign in to continue
          </h2>
          <p className="text-sm text-amber-900/70 font-medium mb-6">
            Please sign in to view this page.
          </p>
          <button
            onClick={openAuth}
            className="px-6 py-3 rounded-2xl text-xs font-bold tracking-wider uppercase transition-all shadow-md hover:shadow-lg active:scale-95"
            style={{ background: MAROON, color: IVORY }}
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return <Outlet />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollManager />
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/shop/:slug" element={<ProductDetailPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/consult" element={<ConsultPage />} />
          <Route path="/shipping" element={<ShippingPolicyPage />} />
          <Route path="/returns" element={<ReturnPolicyPage />} />
          <Route path="/faq" element={<FAQPage />} />
          <Route path="/contact" element={<ContactUsPage />} />
          <Route path="/track" element={<TrackOrderPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsOfServicePage />} />
          <Route path="/blog" element={<BlogPage />} />
          
          {/* Confirmation stays open: it must still show after a paid order
              even if the login lapses on the way back from Razorpay. */}
          <Route path="/checkout/confirm" element={<ConfirmationPage />} />

          <Route element={<ProtectedRoute />}>
            {/* Orders need a login (POST /orders is requireAuth), so don't let
                anyone fill in an address and reach Pay without one. */}
            <Route path="/checkout/shipping" element={<ShippingPage />} />
            <Route path="/checkout/payment" element={<PaymentPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Catch-all: unknown URLs render a proper 404 (with Nav + Footer) */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        
        {/* Standalone full-screen pages */}
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/astrologer" element={<AstrologerDashboard />} />
        <Route
          path="/admin/*"
          element={
            <AdminErrorBoundary>
              <Suspense
                fallback={
                  <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center text-xs font-bold text-[#5B1F24]">
                    Loading Admin Portal...
                  </div>
                }
              >
                <AdminPortalRoot basePath="/admin" />
              </Suspense>
            </AdminErrorBoundary>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
