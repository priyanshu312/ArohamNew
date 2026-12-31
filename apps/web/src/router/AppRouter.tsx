import { Component, useEffect, useState, lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Routes, Route, Outlet, useLocation, useNavigate, Navigate, useNavigationType } from "react-router";
import { BrandSprite } from "@/components/site/BrandSprite";
import { AnnounceBar } from "@/components/site/AnnounceBar";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteToast } from "@/components/site/SiteToast";
import { CustomerOnlyToast } from "@/components/site/CustomerOnlyToast";
import { isAstrologerUser } from "@/features/auth";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { AstroChatWidget } from "@/components/product/AstroChatWidget";
import { FEATURE_CHAT, FEATURE_CART_DRAWER, FEATURE_KUNDLI } from "@/config/features";
import { CartSidebar } from "@/components/cart/CartSidebar";
import { IshavyaLogoLoader } from "@/components/layout/IshavyaLogoLoader";
import { HomePage } from "@/pages/HomePage";
import { ShopPage } from "@/pages/ShopPage";
import { CartPage } from "@/pages/CartPage";
import { ProductDetailPage } from "@/pages/ProductDetailPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { CustomerOnlyPage } from "@/pages/CustomerOnlyPage";
import { useCart } from "@ishavya/shared-state";
import { useAuth } from "@ishavya/shared-auth";

const AdminPortalRoot = lazy(() => import("@admin/AdminPortalRoot"));
// Shop, product, cart and home are the main shopping path and ship in the
// first bundle. Every other page loads its own code when it is opened.
const AuthPage = lazy(() => import("@/pages/auth/AuthPage").then(m => ({ default: m.AuthPage })));
const CheckoutPage = lazy(() => import("@/pages/CheckoutPage").then(m => ({ default: m.CheckoutPage })));
const ConfirmationPage = lazy(() => import("@/pages/checkout/ConfirmationPage").then(m => ({ default: m.ConfirmationPage })));
const ConsultPage = lazy(() => import("@/pages/ConsultPage").then(m => ({ default: m.ConsultPage })));
const AstrologerProfilePage = lazy(() => import("@/pages/AstrologerProfilePage").then(m => ({ default: m.AstrologerProfilePage })));
const AccountPage = lazy(() => import("@/pages/account/AccountPage").then(m => ({ default: m.AccountPage })));
const AstrologerDashboard = lazy(() => import("@/pages/AstrologerDashboard").then(m => ({ default: m.AstrologerDashboard })));
const ShippingPolicyPage = lazy(() => import("@/pages/ShippingPolicyPage").then(m => ({ default: m.ShippingPolicyPage })));
const ReturnPolicyPage = lazy(() => import("@/pages/ReturnPolicyPage").then(m => ({ default: m.ReturnPolicyPage })));
const FAQPage = lazy(() => import("@/pages/support/FAQPage").then(m => ({ default: m.FAQPage })));
const ContactPage = lazy(() => import("@/pages/support/ContactPage").then(m => ({ default: m.ContactPage })));
const TrackOrderPage = lazy(() => import("@/pages/support/TrackOrderPage").then(m => ({ default: m.TrackOrderPage })));
const PrivacyPolicyPage = lazy(() => import("@/pages/PrivacyPolicyPage").then(m => ({ default: m.PrivacyPolicyPage })));
const TermsOfServicePage = lazy(() => import("@/pages/TermsOfServicePage").then(m => ({ default: m.TermsOfServicePage })));
const AstrologerTermsPage = lazy(() => import("@/pages/AstrologerTermsPage").then(m => ({ default: m.AstrologerTermsPage })));
const BlogPage = lazy(() => import("@/pages/blog/BlogPage").then(m => ({ default: m.BlogPage })));
const ArticlePage = lazy(() => import("@/pages/blog/ArticlePage").then(m => ({ default: m.ArticlePage })));
const WishlistPage = lazy(() => import("@/pages/account/WishlistPage").then(m => ({ default: m.WishlistPage })));
const AboutPage = lazy(() => import("@/pages/AboutPage").then(m => ({ default: m.AboutPage })));
const DisclaimerPage = lazy(() => import("@/pages/DisclaimerPage").then(m => ({ default: m.DisclaimerPage })));
const KundliPage = lazy(() => import("@/pages/KundliPage").then(m => ({ default: m.KundliPage })));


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

const scrollPositions = new Map<string, number>();

function ScrollManager() {
  const location = useLocation();
  const navType = useNavigationType();

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  // Continuously record scroll position for the active history entry.
  useEffect(() => {
    const key = location.key || `${location.pathname}${location.search}`;
    const onScroll = () => {
      scrollPositions.set(key, window.scrollY);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, [location.key, location.pathname, location.search]);

  useEffect(() => {
    const key = location.key || `${location.pathname}${location.search}`;
    if (navType === "PUSH") {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      return;
    }

    if (navType === "POP") {
      const savedY = scrollPositions.get(key);
      if (savedY == null) return;

      // Content loads in stages (products, astrologers), so the page may be too
      // short at first. Keep restoring for a moment, until the user scrolls.
      let stopped = false;
      const stop = () => { stopped = true; };
      const restore = () => {
        if (!stopped && Math.abs(window.scrollY - savedY) > 2) {
          window.scrollTo({ top: savedY, behavior: "instant" as ScrollBehavior });
        }
      };
      const userInput = ["wheel", "touchstart", "keydown", "mousedown"] as const;
      userInput.forEach(e => window.addEventListener(e, stop, { passive: true, once: true }));
      const raf = requestAnimationFrame(restore);
      const timers = [100, 300, 600, 1000, 1500].map(ms => setTimeout(restore, ms));
      const done = setTimeout(stop, 1600);
      return () => {
        cancelAnimationFrame(raf);
        timers.forEach(clearTimeout);
        clearTimeout(done);
        userInput.forEach(e => window.removeEventListener(e, stop));
      };
    }
  }, [location.key, location.pathname, location.search, navType]);

  return null;
}

function MainLayout() {
  const { showCart } = useCart();
  const { showAuth, closeAuth } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isRouteLoading, setIsRouteLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  // Route to dedicated /auth page whenever openAuth() is triggered instead of
  // rendering an overlapping modal.
  useEffect(() => {
    if (showAuth) {
      closeAuth();
      const target = `${location.pathname}${location.search}`;
      navigate(`/auth?redirect=${encodeURIComponent(target)}`);
    }
  }, [showAuth, closeAuth, location.pathname, location.search, navigate]);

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
    <div className="min-h-screen flex flex-col justify-between relative overflow-x-clip">
      <BrandSprite />
      <div className="ish"><AnnounceBar /></div>
      <div className="ish ish-sticky"><SiteHeader /></div>
      {FEATURE_CART_DRAWER && showCart && <CartSidebar />}
      
      {/* Slow network / Offline loader */}
      {isOffline && (
        <IshavyaLogoLoader text="Connecting to Sacred Database... Please check internet connection" fullScreen={true} />
      )}

      {/* Route transition loader */}
      {isRouteLoading && !isOffline && (
        <div className="fixed top-0 left-0 right-0 z-[9999] h-1 overflow-hidden pointer-events-none">
          <div className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 animate-pulse" />
        </div>
      )}

      {/* Main page content with smooth fade-in transition */}
      <main key={location.pathname} className="page-transition-enter flex-1 w-full">
        {/* Holds the page height while a page's code loads, so the footer doesn't jump. */}
        <Suspense fallback={<div style={{ minHeight: "70vh" }} aria-busy="true" />}>
          <Outlet />
        </Suspense>
      </main>

      <div className="ish"><SiteFooter /></div>
      <SiteToast />
      <CustomerOnlyToast />
      <WhatsAppButton />
      {FEATURE_CHAT && <AstroChatWidget />}
    </div>
  );
}

function ProtectedRoute() {
  const { isLoggedIn, verifySession } = useAuth();
  const { pathname, search } = useLocation();

  // "Logged in" here is only what the browser remembers. Confirm with the
  // server on every guarded page, so a login that died mid-checkout is caught
  // at the address step rather than by a failed payment.
  useEffect(() => {
    if (isLoggedIn) verifySession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, pathname]);

  if (!isLoggedIn) {
    return <Navigate to={`/auth?redirect=${encodeURIComponent(`${pathname}${search}`)}`} replace />;
  }

  return <Outlet />;
}

type AppRole = "admin" | "astrologer" | "user" | "guest";

function useActiveRole(): AppRole {
  const { user, isLoggedIn } = useAuth();
  if (typeof window !== "undefined" && localStorage.getItem("ishavya_admin_token")) {
    return "admin";
  }
  if (isLoggedIn) {
    return isAstrologerUser(user as any) ? "astrologer" : "user";
  }
  return "guest";
}

// Astrologer logins browse the site like anyone else (CustomerPageGuard
// covers the pages that need a customer account).
function UserPageGuard() {
  const role = useActiveRole();
  if (role === "admin") return <Navigate to="/admin" replace />;
  return <Outlet />;
}

// Cart, favourites, checkout and My account save against a customer account.
function CustomerPageGuard() {
  const role = useActiveRole();
  if (role === "astrologer") return <CustomerOnlyPage />;
  return <Outlet />;
}

function AstrologerPageGuard() {
  const role = useActiveRole();
  if (role === "admin") return <Navigate to="/admin" replace />;
  if (role === "user") return <Navigate to="/" replace />;
  return <Outlet />;
}

function AdminPageGuard() {
  const role = useActiveRole();
  if (role === "astrologer") return <Navigate to="/astrologer" replace />;
  if (role === "user") return <Navigate to="/" replace />;
  return <Outlet />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollManager />
      <Routes>
        <Route element={<UserPageGuard />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/shop/:slug" element={<ProductDetailPage />} />
            <Route element={<CustomerPageGuard />}>
              <Route path="/cart" element={<CartPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
            </Route>
            <Route path="/consult" element={<ConsultPage />} />
            <Route path="/astrologers/:id" element={<AstrologerProfilePage />} />
            <Route path="/shipping" element={<ShippingPolicyPage />} />
            <Route path="/returns" element={<ReturnPolicyPage />} />
            <Route path="/faq" element={<FAQPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/track" element={<TrackOrderPage />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsOfServicePage />} />
            <Route path="/astrologer-terms" element={<AstrologerTermsPage />} />
            <Route path="/disclaimer" element={<DisclaimerPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<ArticlePage />} />
            {/* Open to everyone; making the report needs sign-in (the page asks). */}
            {FEATURE_KUNDLI && <Route path="/kundli" element={<KundliPage />} />}
            
            {/* Confirmation stays open: it must still show after a paid order
                even if the login lapses on the way back from Razorpay. */}
            <Route path="/checkout/confirm" element={<ConfirmationPage />} />

            <Route element={<CustomerPageGuard />}>
            <Route element={<ProtectedRoute />}>
              {/* Orders need a login (POST /orders is requireAuth), so don't let
                  anyone fill in an address and reach Pay without one. */}
              <Route path="/checkout" element={<CheckoutPage />} />
              {/* The old two-step checkout's URLs (bookmarks, emails) land on the one page. */}
              <Route path="/checkout/shipping" element={<Navigate to="/checkout" replace />} />
              <Route path="/checkout/payment" element={<Navigate to="/checkout" replace />} />
              <Route path="/profile" element={<AccountPage />} />
              <Route path="/account" element={<Navigate to="/profile" replace />} />
            </Route>
            </Route>

            {/* Login and sign-up, inside the site header and footer like the agency page. */}
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/signup" element={<AuthPage defaultTab="signup" />} />

            {/* Catch-all: unknown URLs render a proper 404 (with Nav + Footer) */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>

        </Route>

        <Route element={<AstrologerPageGuard />}>
          <Route path="/astrologer" element={<Suspense fallback={null}><AstrologerDashboard /></Suspense>} />
        </Route>

        <Route element={<AdminPageGuard />}>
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
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
