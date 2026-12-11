import { describe, expect, it } from "vitest";
import { unsplashSrcSet } from "./responsiveImage";

describe("unsplashSrcSet", () => {
  it("offers smaller widths and scales the height to keep the crop", () => {
    const s = unsplashSrcSet("https://images.unsplash.com/photo-1?auto=format&fit=crop&w=1600&h=640&q=75")!;
    const parts = s.split(", ");
    expect(parts.map(p => p.split(" ")[1])).toEqual(["480w", "800w", "1200w", "1600w"]);
    expect(parts[0]).toContain("w=480");
    expect(parts[0]).toContain("h=192");
  });
  it("never goes above the original width", () => {
    const s = unsplashSrcSet("https://images.unsplash.com/photo-1?w=800&h=600")!;
    expect(s.split(", ").map(p => p.split(" ")[1])).toEqual(["480w", "800w"]);
  });
  it("leaves other images alone", () => {
    expect(unsplashSrcSet("https://ishavya.com/images/products/a.webp")).toBeUndefined();
    expect(unsplashSrcSet("not a url")).toBeUndefined();
  });
});
