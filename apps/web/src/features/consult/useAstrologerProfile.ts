// One astrologer's public profile page: the astrologer (shown at once from
// the list already loaded, then refreshed from the server), their next open
// slot, the customer's next booking with them, and booking.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@ishavya/shared-auth";
import { getAstrologer, listSlots } from "./api";
import { useAstrologers } from "./useAstrologers";
import { useMyBookings, useNow } from "./useMyBookings";
import { nextBookingFor } from "./bookingState";

export function useAstrologerProfile(id: string) {
  const { isLoggedIn, user, openAuth } = useAuth();
  const signedIn = isLoggedIn && !!user?.id;
  const { astrologers } = useAstrologers();
  const fromList = astrologers.find(a => a.id === id);

  const profile = useQuery({
    queryKey: ["astrologer", id],
    queryFn: () => getAstrologer(id),
    enabled: !!id,
    staleTime: 60_000,
  });
  const astrologer = profile.data ?? (profile.isPending ? fromList ?? null : null);

  const slots = useQuery({
    queryKey: ["astrologer-slots", id],
    queryFn: () => listSlots(id),
    enabled: !!astrologer,
    staleTime: 60_000,
  });
  const now = useNow(30_000);
  const nextSlot = (slots.data?.slots || []).find(s => new Date(s.start).getTime() > now) || null;

  const { bookings, reload } = useMyBookings();
  const [booking, setBooking] = useState(false);

  return {
    astrologer,
    isLoading: profile.isPending && !fromList,
    notFound: !profile.isPending && !profile.data && !profile.isError,
    failed: profile.isError && !astrologer,
    nextSlot,
    slotsLoading: slots.isPending && !!astrologer,
    booking: astrologer ? nextBookingFor(bookings, astrologer.id, now) : null,
    bookOpen: booking,
    openBook: () => (signedIn ? setBooking(true) : openAuth()),
    closeBook: () => setBooking(false),
    onBooked: reload,
  };
}
