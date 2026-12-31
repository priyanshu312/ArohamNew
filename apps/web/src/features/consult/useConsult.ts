// Everything the consult page does, apart from how it looks.
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { useAuth } from "@ishavya/shared-auth";
import { useCart } from "@ishavya/shared-state";
import { NO_FILTERS, filterAndSortAstrologers, hasRatings, optionsOf, type AstroFilters } from "./astrologers";
import { nextBookingFor } from "./bookingState";
import { FEATURE_ONLINE_STATUS } from "@/config/features";
import { DEFAULT_SLOT_FEE } from "./useSlotBooking";
import { useAstrologers } from "./useAstrologers";
import { useMyBookings, useNow } from "./useMyBookings";
import { useConsultChat } from "./useConsultChat";
import { useChatHistory } from "./useChatHistory";
import type { Astrologer } from "./types";
import { useCustomerOnly, useIsAstrologer, showCustomerOnlyNote } from "@/features/auth";

export function useConsult() {
  const { isLoggedIn, user, openAuth } = useAuth();
  const customerOnly = useCustomerOnly();
  const astrologer = useIsAstrologer();
  // An astrologer login is signed in, but not as someone who can book.
  const signedIn = isLoggedIn && !!user?.id && !astrologer;
  const { addToCart } = useCart();

  const { astrologers, isLoading } = useAstrologers();
  const [filters, setFilters] = useState<AstroFilters>(NO_FILTERS);
  const toggle = (key: "skills" | "langs", v: string) =>
    setFilters(f => ({ ...f, [key]: f[key].includes(v) ? f[key].filter(x => x !== v) : [...f[key], v] }));

  const { bookings, reload: reloadBookings } = useMyBookings();
  const now = useNow();
  const [bookSlotFor, setBookSlotFor] = useState<Astrologer | null>(null);
  // /consult?book=<astrologer id> opens that astrologer's booking, so a
  // "Book a slot" button anywhere on the site can land here. Signed-out
  // visitors sign in first and come back to the same link.
  const [params, setParams] = useSearchParams();
  const bookParam = params.get("book");
  const requested = bookParam && signedIn ? astrologers.find(a => a.id === bookParam) ?? null : null;
  const askedSignIn = useRef<string | null>(null);
  useEffect(() => {
    // openAuth changes every render; ask once per link.
    if (bookParam && !signedIn && askedSignIn.current !== bookParam) {
      askedSignIn.current = bookParam;
      if (astrologer) showCustomerOnlyNote();
      else openAuth();
    }
  }, [bookParam, signedIn, astrologer, openAuth]);
  const clearBookParam = () => {
    if (!bookParam) return;
    const next = new URLSearchParams(params);
    next.delete("book");
    setParams(next, { replace: true });
  };
  // /consult?bookings=1 (from the account page) opens "Your bookings".
  const [showBookings, setShowBookings] = useState(() => signedIn && params.get("bookings") === "1");

  const chat = useConsultChat({ onBookingsChanged: reloadBookings });
  const history = useChatHistory();

  // Chat modals sit above the page's own "added to cart" notice, so they
  // show their own.
  const [cartToast, setCartToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addProductToCart = (product: any) => {
    if (!product) return;
    if (astrologer) { showCustomerOnlyNote(); return; }
    addToCart(product, 1);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setCartToast(product.name);
    toastTimer.current = setTimeout(() => setCartToast(null), 2200);
  };

  return {
    // Astrologers
    astrologers,
    isLoading,
    filtered: filterAndSortAstrologers(astrologers, filters, DEFAULT_SLOT_FEE),
    // 0 while online status is hidden, so nothing says "online".
    onlineCount: FEATURE_ONLINE_STATUS ? astrologers.filter(a => a.status === "online").length : 0,
    showOnline: FEATURE_ONLINE_STATUS,
    hasRatings: hasRatings(astrologers),
    /** Average of the astrologers who have a rating; 0 when none has. */
    averageRating: (() => {
      const rated = astrologers.filter(a => a.rating > 0);
      return rated.length ? rated.reduce((t, a) => t + a.rating, 0) / rated.length : 0;
    })(),
    skillOptions: optionsOf(astrologers, a => a.specialties),
    languageOptions: optionsOf(astrologers, a => a.languages),
    filters,
    setSearch: (q: string) => setFilters(f => ({ ...f, q })),
    setOnline: (online: boolean) => setFilters(f => ({ ...f, online })),
    toggleSkill: (v: string) => toggle("skills", v),
    toggleLanguage: (v: string) => toggle("langs", v),
    setSort: (sort: AstroFilters["sort"]) => setFilters(f => ({ ...f, sort })),
    hasFilters: filters.q !== "" || filters.online || filters.skills.length > 0 || filters.langs.length > 0,
    clearFilters: () => setFilters(f => ({ ...NO_FILTERS, sort: f.sort })),
    // Bookings
    bookings,
    now,
    /** The customer's next booking (not yet ended) with this astrologer. */
    bookingFor: (astrologerId: string) => nextBookingFor(bookings, astrologerId, now),
    reloadBookings,
    bookSlotFor: bookSlotFor ?? requested,
    openBookSlot: customerOnly((astro: Astrologer) => (signedIn ? setBookSlotFor(astro) : openAuth())),
    closeBookSlot: () => { setBookSlotFor(null); clearBookParam(); },
    showBookings,
    openBookings: customerOnly(() => (signedIn ? setShowBookings(true) : openAuth())),
    closeBookings: () => setShowBookings(false),
    // Chats
    chat,
    history,
    addProductToCart,
    cartToast,
  };
}

export type ConsultModel = ReturnType<typeof useConsult>;
