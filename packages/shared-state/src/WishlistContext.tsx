import { createContext, useContext, useState, useEffect, useRef, ReactNode } from "react";
import { NakshraProduct } from "@nakshra/shared-types/product";
import { api } from "@nakshra/shared-api";
import { useAuth } from "@nakshra/shared-auth";
import { safeLocalStorage } from "@nakshra/shared-utils/storage";

interface WishlistContextValue {
  wishlist: NakshraProduct[];
  addToWishlist: (product: NakshraProduct) => void;
  removeFromWishlist: (productId: number) => void;
  toggleWishlist: (product: NakshraProduct) => void;
  isInWishlist: (productId: number) => boolean;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { isLoggedIn, user } = useAuth();
  const [wishlist, setWishlist] = useState<NakshraProduct[]>([]);
  
  // Track previous login state to detect logout
  const prevIsLoggedIn = useRef<boolean | null>(null);
  const isLoggingOut = useRef(false);
  // Don't write to Supabase until the remote wishlist for this user has loaded,
  // otherwise the persist effect races ahead and re-uploads a stale local cache
  // (which resurrects items the user removed on another device).
  const hydrated = useRef(false);

  // Load wishlist from local storage/db based on login status
  useEffect(() => {
    const justLoggedOut = prevIsLoggedIn.current === true && !isLoggedIn;
    if (justLoggedOut) isLoggingOut.current = true;
    prevIsLoggedIn.current = isLoggedIn;

    const isAstro = user?.role === "astrologer" || user?.user_metadata?.role === "astrologer";

    if (justLoggedOut) {
      setWishlist([]);
      safeLocalStorage.removeItem("Nakshra_wishlist");
      setTimeout(() => { isLoggingOut.current = false; }, 100);
    } else if (user?.id && !isAstro) {
      // Carry over any guest wishlist items into the account on login, then clear guest cache.
      const guestCached = safeLocalStorage.getItem("Nakshra_wishlist");
      let guestList: NakshraProduct[] = [];
      if (guestCached) {
        try { guestList = JSON.parse(guestCached); } catch (e) {}
      }
      hydrated.current = false;
      setWishlist(guestList);

      // Fetch the authoritative wishlist from the backend API (no localStorage duplication).
      api("/wishlist")
        .then((res: any) => {
          const remote: any[] | null = Array.isArray(res?.items) ? res.items : null;
          if (remote) {
            setWishlist(prev => {
              const merged = [...remote];
              prev.forEach((item) => { if (!merged.some(p => p.id === item.id)) merged.push(item); });
              return merged;
            });
          }
          safeLocalStorage.removeItem("Nakshra_wishlist");
          safeLocalStorage.removeItem(`Nakshra_user_wishlist_${user.id}`);
          hydrated.current = true;
        }, () => { hydrated.current = true; });
    } else {
      // Load guest wishlist
      const guestCached = safeLocalStorage.getItem("Nakshra_wishlist");
      if (guestCached) {
        try { setWishlist(JSON.parse(guestCached)); } catch (e) {}
      }
    }
  }, [isLoggedIn, user?.id]);

  // Persist changes (skip empty arrays and astrologer sessions)
  useEffect(() => {
    if (isLoggingOut.current) return;

    const isAstro = user?.role === "astrologer" || user?.user_metadata?.role === "astrologer";
    if (isAstro) return;

    if (user?.id) {
      // Wait until the remote copy has loaded so we don't overwrite it on mount.
      if (!hydrated.current) return;
      api("/wishlist", {
        method: "PUT",
        body: JSON.stringify({ items: wishlist }),
      }).catch(() => {});
    } else {
      if (wishlist.length > 0) safeLocalStorage.setItem("Nakshra_wishlist", JSON.stringify(wishlist));
      else safeLocalStorage.removeItem("Nakshra_wishlist");
    }
  }, [wishlist, user?.id]);

  const addToWishlist = (product: NakshraProduct) => {
    setWishlist(prev => {
      if (prev.some(p => p.id === product.id)) return prev;
      return [...prev, product];
    });
  };

  const removeFromWishlist = (productId: number) => {
    setWishlist(prev => prev.filter(p => p.id !== productId));
  };

  const toggleWishlist = (product: NakshraProduct) => {
    const exists = wishlist.some(p => p.id === product.id);
    if (exists) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  };

  const isInWishlist = (productId: number) => {
    return wishlist.some(p => p.id === productId);
  };

  return (
    <WishlistContext.Provider value={{ wishlist, addToWishlist, removeFromWishlist, toggleWishlist, isInWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
