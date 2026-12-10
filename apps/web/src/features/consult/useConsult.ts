// Everything the consult page does, apart from how it looks.
import { useRef, useState } from "react";
import { useAuth } from "@ishavya/shared-auth";
import { useCart } from "@ishavya/shared-state";
import { filterAstrologers } from "./astrologers";
import { useAstrologers } from "./useAstrologers";
import { useMyBookings, useNow } from "./useMyBookings";
import { useConsultChat } from "./useConsultChat";
import { useChatHistory } from "./useChatHistory";
import type { Astrologer } from "./types";

export function useConsult() {
  const { isLoggedIn, user, openAuth } = useAuth();
  const signedIn = isLoggedIn && !!user?.id;
  const { addToCart } = useCart();

  const { astrologers, isLoading } = useAstrologers();
  const [topic, setTopic] = useState("All");
  const [search, setSearch] = useState("");

  const { bookings, reload: reloadBookings } = useMyBookings();
  const now = useNow();
  const [bookSlotFor, setBookSlotFor] = useState<Astrologer | null>(null);
  const [showBookings, setShowBookings] = useState(false);

  const chat = useConsultChat({ onBookingsChanged: reloadBookings });
  const history = useChatHistory();

  // Chat modals sit above the page's own "added to cart" notice, so they
  // show their own.
  const [cartToast, setCartToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addProductToCart = (product: any) => {
    if (!product) return;
    addToCart(product, 1);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setCartToast(product.name);
    toastTimer.current = setTimeout(() => setCartToast(null), 2200);
  };

  return {
    // Astrologers
    astrologers,
    isLoading,
    filtered: filterAstrologers(astrologers, topic, search),
    onlineCount: astrologers.filter(a => a.status === "online").length,
    topic, setTopic, search, setSearch,
    clearFilters: () => { setTopic("All"); setSearch(""); },
    // Bookings
    bookings,
    now,
    bookingFor: (astrologerId: string) => bookings.find(b => b.astrologerId === astrologerId) || null,
    reloadBookings,
    bookSlotFor,
    openBookSlot: (astro: Astrologer) => (signedIn ? setBookSlotFor(astro) : openAuth()),
    closeBookSlot: () => setBookSlotFor(null),
    showBookings,
    openBookings: () => (signedIn ? setShowBookings(true) : openAuth()),
    closeBookings: () => setShowBookings(false),
    // Chats
    chat,
    history,
    addProductToCart,
    cartToast,
  };
}

export type ConsultModel = ReturnType<typeof useConsult>;
