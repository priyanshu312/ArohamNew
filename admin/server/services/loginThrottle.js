// Slows down password guessing on the admin login. Kept in memory: the backend
// runs as one process, and a restart only gives a guesser a fresh 5 tries.
//
// Two counters per attempt:
// - mobile + IP: 5 wrong tries in 15 minutes locks that pair for 15 minutes.
// - mobile alone: 30 wrong tries in 15 minutes, from any mix of IPs, locks the
//   account for 15 minutes. It is set high so that one stranger can't keep the
//   real admin locked out from their own IP.

export const WINDOW_MS = 15 * 60 * 1000;
const LIMITS = { pair: 5, mobile: 30 };

export function createThrottle(now = () => Date.now()) {
  const fails = new Map(); // key -> { count, first, lockedUntil }

  const keys = (mobile, ip) => [
    [`pair:${mobile}|${ip || "?"}`, LIMITS.pair],
    [`mobile:${mobile}`, LIMITS.mobile],
  ];

  function entry(key) {
    const e = fails.get(key);
    if (!e) return null;
    const t = now();
    if (e.lockedUntil && e.lockedUntil <= t) { fails.delete(key); return null; }
    if (!e.lockedUntil && t - e.first > WINDOW_MS) { fails.delete(key); return null; }
    return e;
  }

  // Milliseconds until the attempt is allowed again; 0 when it is allowed now.
  function lockedFor(mobile, ip) {
    let wait = 0;
    for (const [key] of keys(mobile, ip)) {
      const e = entry(key);
      if (e?.lockedUntil) wait = Math.max(wait, e.lockedUntil - now());
    }
    return wait;
  }

  function fail(mobile, ip) {
    const t = now();
    for (const [key, limit] of keys(mobile, ip)) {
      const e = entry(key) || { count: 0, first: t, lockedUntil: 0 };
      e.count += 1;
      if (e.count >= limit) e.lockedUntil = t + WINDOW_MS;
      fails.set(key, e);
    }
    if (fails.size > 5000) {
      for (const key of [...fails.keys()]) entry(key);
      for (const key of fails.keys()) { if (fails.size <= 4000) break; fails.delete(key); }
    }
  }

  function succeed(mobile, ip) {
    fails.delete(keys(mobile, ip)[0][0]);
  }

  return { lockedFor, fail, succeed };
}

export const loginThrottle = createThrottle();
