import { QueryClient } from "@tanstack/react-query";

// One cache for all server data (addresses, orders, astrologers, bookings...).
// - staleTime: data counts as fresh for 30 s, so moving between pages does not refetch.
// - retry: one quiet retry covers a sleeping or flaky backend; then the error is shown.
// - Writes (mutations) never retry: a payment or an order must not be sent twice.
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
      mutations: { retry: 0 },
    },
  });
}

export const queryClient = createQueryClient();
