// Filter chips over the home page's astrologer grid, built from the
// specialties our astrologers actually list.
import type { Astrologer } from "@/features/consult";

export const ALL = "All";
const MAX_CHIPS = 5;
/** Cards shown under "All", as in the design. */
export const ALL_LIMIT = 4;

export function specialtyChips(list: Astrologer[]): string[] {
  const counts = new Map<string, number>();
  for (const a of list) for (const s of a.specialties) counts.set(s, (counts.get(s) || 0) + 1);
  const chips = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([s]) => s);
  return [ALL, ...chips.slice(0, MAX_CHIPS)];
}

export function bySpecialty(list: Astrologer[], chip: string): Astrologer[] {
  return chip === ALL ? list.slice(0, ALL_LIMIT) : list.filter(a => a.specialties.includes(chip));
}
