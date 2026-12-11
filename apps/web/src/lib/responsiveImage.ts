// srcset for Unsplash photos, so phones download a phone-sized file instead of
// the 1600px desktop one. Unsplash resizes on the fly from the `w` parameter;
// `h` is scaled with it to keep the crop. Any other URL gets no srcset.
const WIDTHS = [480, 800, 1200, 1600];

export function unsplashSrcSet(url: string, maxWidth?: number): string | undefined {
  let u: URL;
  try { u = new URL(url); } catch { return undefined; }
  if (u.hostname !== "images.unsplash.com") return undefined;
  const w = Number(u.searchParams.get("w"));
  if (!w) return undefined;
  const h = Number(u.searchParams.get("h"));
  const cap = maxWidth ?? w;
  const widths = WIDTHS.filter(x => x < cap);
  widths.push(cap);
  return widths
    .map(x => {
      const v = new URL(url);
      v.searchParams.set("w", String(x));
      if (h) v.searchParams.set("h", String(Math.round((h * x) / w)));
      return `${v.toString()} ${x}w`;
    })
    .join(", ");
}
