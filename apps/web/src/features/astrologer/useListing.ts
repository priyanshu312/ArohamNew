// Whether customers can see this astrologer, and what is missing if not
// (backend listingStatus: approval, blocked, bio, slots). The profile editor
// and the slots panel refresh it after saving.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@ishavya/shared-api";

export type ListingNeed = "approval" | "blocked" | "bio" | "slots";
export interface Listing {
  live: boolean;
  missing: ListingNeed[];
}

const KEY = ["astrologer-listing"] as const;

export function useListing(enabled = true) {
  return useQuery({
    queryKey: KEY,
    enabled,
    staleTime: 30_000,
    queryFn: async () => {
      const res: any = await api("/admin/onboarding/profile");
      return (res?.listing ?? null) as Listing | null;
    },
  });
}

export function useSetListing() {
  const qc = useQueryClient();
  return (listing: Listing | null | undefined) => {
    if (listing) qc.setQueryData(KEY, listing);
    else qc.invalidateQueries({ queryKey: KEY });
  };
}
