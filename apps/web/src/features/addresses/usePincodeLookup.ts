// City and state for a PIN code, for pre-filling address forms.
import { useQuery } from "@tanstack/react-query";
import { lookupPincode } from "@/lib/pincode";

export function usePincodeLookup(pin: string) {
  const clean = String(pin || "").replace(/\D/g, "");
  const enabled = clean.length === 6;
  const q = useQuery({
    queryKey: ["pincode", clean],
    queryFn: () => lookupPincode(clean),
    enabled,
    staleTime: Infinity,
    retry: 0,
  });
  return { place: enabled ? q.data ?? null : null, isLooking: enabled && q.isFetching };
}
