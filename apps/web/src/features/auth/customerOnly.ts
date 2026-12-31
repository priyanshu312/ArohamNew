// Astrologer logins can browse the site, but they can't buy, save favourites
// or book: the backend saves orders, carts, wishlists and bookings against
// customer accounts. Actions that would do that show a short note instead.
import { useAuth } from "@ishavya/shared-auth";

type MaybeAstrologer = { role?: string; user_metadata?: { role?: string } } | null | undefined;

export function isAstrologerUser(user: MaybeAstrologer): boolean {
  return user?.role === "astrologer" || user?.user_metadata?.role === "astrologer";
}

export function useIsAstrologer(): boolean {
  const { isLoggedIn, user } = useAuth();
  return isLoggedIn && isAstrologerUser(user as MaybeAstrologer);
}

export const CUSTOMER_ONLY_EVENT = "ish:customer-only";
export const CUSTOMER_ONLY_MESSAGE = "Astrologer accounts can't buy or book. Sign in with a customer account to do this.";

export function showCustomerOnlyNote() {
  window.dispatchEvent(new Event(CUSTOMER_ONLY_EVENT));
}

/** Wraps an action so an astrologer login gets the note instead. */
export function useCustomerOnly() {
  const astrologer = useIsAstrologer();
  return function guard<A extends unknown[]>(action: (...args: A) => void) {
    return (...args: A) => (astrologer ? showCustomerOnlyNote() : action(...args));
  };
}
