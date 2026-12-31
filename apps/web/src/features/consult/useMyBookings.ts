// The signed-in customer's paid slots, refreshed every 10s so a slot's
// "Chat now" appears when it starts.
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@ishavya/shared-auth";
import { listMyBookings } from "./api";
import { isAstrologerUser } from "@/features/auth";

export const bookingKeys = { mine: (userId?: string) => ["consult-bookings", userId] as const };

export function useMyBookings() {
  const { isLoggedIn, user } = useAuth();
  // An astrologer token lists the astrologer's own sessions: not "your bookings".
  const userId = isLoggedIn && !isAstrologerUser(user as any) ? user?.id : undefined;
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: bookingKeys.mine(userId),
    queryFn: listMyBookings,
    enabled: !!userId,
    refetchInterval: 10_000,
  });
  return {
    bookings: userId ? query.data ?? [] : [],
    reload: () => qc.invalidateQueries({ queryKey: bookingKeys.mine(userId) }),
  };
}

/** The current time, updated every `intervalMs`. */
export function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}
