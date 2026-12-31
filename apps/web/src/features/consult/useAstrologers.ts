// The astrologers customers can book, refreshed every 30s and on focus so
// online status stays current.
import { useQuery } from "@tanstack/react-query";
import { localStore } from "@/lib/storage";
import { listAstrologers } from "./api";
import { MIN_REVIEWS, hasCompletedProfile } from "./astrologers";
import type { Astrologer } from "./types";

// Last list seen on this device, shown at once while the server answers.
// The astrologer dashboard reads the same key.
const CACHE_KEY = "Ishavya_registered_astrologers";

function cachedAstrologers(): Astrologer[] | undefined {
  const list = localStore.getJSON<Astrologer[]>(CACHE_KEY);
  if (!Array.isArray(list)) return undefined;
  const shown = list
    .filter(hasCompletedProfile)
    .map(a => ({
      ...a,
      status: (a.status === "busy" ? "busy" : a.status === "online" ? "online" : "offline") as Astrologer["status"],
      // Lists saved before "New" carried the column's default 5.0.
      rating: Number(a.reviews) >= MIN_REVIEWS ? a.rating : 0,
    }));
  return shown.length ? shown : undefined;
}

export const astrologerKeys = { all: ["astrologers"] as const };

export function useAstrologers() {
  const query = useQuery({
    queryKey: astrologerKeys.all,
    queryFn: async () => {
      const list = await listAstrologers();
      localStore.set(CACHE_KEY, list);
      return list;
    },
    initialData: cachedAstrologers,
    initialDataUpdatedAt: 0, // the cache is only a placeholder: always refresh
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
  return { astrologers: query.data ?? [], isLoading: query.isPending };
}
