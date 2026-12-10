// City and state for an Indian PIN code, from India Post's public API.
// Used to pre-fill address forms. Returns null when unknown or unreachable;
// it never throws, because a failed lookup must not block typing an address.
export interface PincodePlace { city: string; state: string }

const cache = new Map<string, PincodePlace | null>();

export async function lookupPincode(pin: string, timeoutMs = 6000): Promise<PincodePlace | null> {
  const clean = String(pin || "").replace(/\D/g, "");
  if (clean.length !== 6) return null;
  if (cache.has(clean)) return cache.get(clean)!;
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${clean}`, { signal: AbortSignal.timeout(timeoutMs) });
    const data = await res.json();
    const office = data?.[0]?.Status === "Success" ? data[0].PostOffice?.[0] : null;
    const place = office
      ? { city: office.District || office.Block || office.Name || "", state: office.State || "" }
      : null;
    cache.set(clean, place);
    return place;
  } catch {
    return null;
  }
}

export const _clearPincodeCache = () => cache.clear();
