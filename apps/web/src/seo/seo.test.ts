import { afterEach, describe, expect, it } from "vitest";
import { applySeo } from "./useSeo";
import { PRIVATE_PAGES, STATIC_PAGES, articleMeta, blogPosts, productMeta } from "./meta";

const base = { slug: "rudra-mala", name: "Rudraksha Mala", price: 1250, img: "/images/products/rudra.webp", description: "108 beads from Nepal.", stock: 5, category: "Mala" };

describe("productMeta", () => {
  it("builds a canonical path, description and Product data in rupees", () => {
    const m = productMeta(base);
    expect(m.path).toBe("/shop/rudra-mala");
    expect(m.description).toContain("₹1,250");
    expect(m.description.length).toBeLessThanOrEqual(160);
    const product = m.jsonLd![0] as Record<string, any>;
    expect(product["@type"]).toBe("Product");
    expect(product.offers.price).toBe(1250);
    expect(product.offers.priceCurrency).toBe("INR");
    expect(product.offers.availability).toMatch(/InStock$/);
    expect(product.image[0]).toBe("https://ishavya.com/images/products/rudra.webp");
  });

  it("adds a rating only from real reviews", () => {
    expect((productMeta(base).jsonLd![0] as any).aggregateRating).toBeUndefined();
    const rated = productMeta({ ...base, rating: { average: 4.66, count: 3 } }).jsonLd![0] as any;
    expect(rated.aggregateRating).toMatchObject({ ratingValue: 4.7, reviewCount: 3 });
  });

  it("marks sold-out products as out of stock", () => {
    expect((productMeta({ ...base, stock: 0 }).jsonLd![0] as any).offers.availability).toMatch(/OutOfStock$/);
  });
});

describe("articleMeta", () => {
  it("covers every blog post with an Article and the linked author", () => {
    for (const post of blogPosts()) {
      const m = articleMeta(post, "Manish Dhiman");
      expect(m.path).toBe(`/blog/${post.slug}`);
      expect((m.jsonLd![0] as any).author.name).toBe("Manish Dhiman");
    }
  });
});

describe("applySeo", () => {
  afterEach(() => { document.head.innerHTML = ""; });

  it("sets title, description, canonical and structured data", () => {
    applySeo(productMeta(base));
    expect(document.title).toContain("Rudraksha Mala");
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://ishavya.com/shop/rudra-mala");
    expect(document.head.querySelectorAll('script[data-seo="ld"]')).toHaveLength(2);
  });

  it("private pages are noindex, with no canonical or structured data", () => {
    applySeo(STATIC_PAGES["/"]);
    applySeo(PRIVATE_PAGES.cart);
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex, follow");
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.head.querySelectorAll('script[data-seo="ld"]')).toHaveLength(0);
  });

  it("every indexable static page has a unique title and a description that fits", () => {
    const pages = Object.values(STATIC_PAGES);
    expect(new Set(pages.map(p => p.title)).size).toBe(pages.length);
    for (const p of pages) expect(p.description.length).toBeLessThanOrEqual(160);
  });
});
