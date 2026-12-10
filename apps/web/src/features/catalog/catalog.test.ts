import { describe, expect, it } from "vitest";
import type { IshavyaProduct } from "@ishavya/shared-types/product";
import {
  collapseFamilies, compareProducts, displayTitleFor, filterAndSort,
  filtersFromParams, filtersToParams, isSameCategory, matchesFilters, matchesQuery, type ShopFilters,
} from "./shopFilters";

const p = (over: Partial<IshavyaProduct>): IshavyaProduct =>
  ({ id: 1, name: "Item", slug: "item", price: 100, category: "Yantra", ...over }) as IshavyaProduct;
const none: ShopFilters = { cats: [], prps: [], cols: [], price: "any", q: "", sort: "featured" };

describe("isSameCategory", () => {
  it("ignores case, spaces and a plural s", () => {
    expect(isSameCategory(" Yantras ", "yantra")).toBe(true);
    expect(isSameCategory("Ring", "Rings")).toBe(true);
    expect(isSameCategory("Ring", "Mala")).toBe(false);
    expect(isSameCategory(undefined, "Ring")).toBe(false);
  });
});

describe("matchesFilters", () => {
  it("keeps everything with no filters", () => {
    expect(matchesFilters(p({}), none)).toBe(true);
  });
  it("filters by category, purpose and price", () => {
    const item = p({ category: "Ring", purpose: "Wealth ", price: 900 });
    expect(matchesFilters(item, { ...none, cats: ["Pendant", "Rings"] })).toBe(true);
    expect(matchesFilters(item, { ...none, cats: ["Pendant"] })).toBe(false);
    expect(matchesFilters(item, { ...none, prps: ["wealth"] })).toBe(true);
    expect(matchesFilters(item, { ...none, prps: ["Love"] })).toBe(false);
    expect(matchesFilters(item, { ...none, price: "u5" })).toBe(false);
    expect(matchesFilters(item, { ...none, price: "u1" })).toBe(true);
    expect(matchesFilters(p({ price: 1000 }), { ...none, price: "u5" })).toBe(true);
    expect(matchesFilters(p({ price: 25001 }), { ...none, price: "o25" })).toBe(true);
  });
  it("applies known collections and ignores unknown ones", () => {
    const onSale = p({ price: 80, original: 100 });
    const full = p({ price: 100 });
    expect(matchesFilters(onSale, { ...none, cols: ["Discounts"] })).toBe(true);
    expect(matchesFilters(full, { ...none, cols: ["Discounts"] })).toBe(false);
    expect(matchesFilters(p({ rating: 4.8 }), { ...none, cols: ["Trending"] })).toBe(true);
    expect(matchesFilters(p({ badges: ["Bestseller"] }), { ...none, cols: ["Trending"] })).toBe(true);
    expect(matchesFilters(full, { ...none, cols: ["Trending"] })).toBe(false);
    expect(matchesFilters(p({ reviews: 250 }), { ...none, cols: ["Customer Favourites"] })).toBe(true);
    expect(matchesFilters(full, { ...none, cols: ["Diwali Specials"] })).toBe(true);
    // Combos never empty the shop.
    expect(matchesFilters(full, { ...none, cols: ["Combos"] })).toBe(true);
  });
});

describe("compareProducts", () => {
  const a = p({ id: 1, price: 300, rating: 4.9, reviews: 0, displayOrder: 2 });
  const b = p({ id: 2, price: 100, rating: 4.1, reviews: 5, displayOrder: 1 });
  const c = p({ id: 3, price: 200, rating: 4.5, reviews: 9 });
  const order = (sort: string) => [a, b, c].sort(compareProducts(sort)).map(x => x.id);

  it("sorts by price, newest and curated order", () => {
    expect(order("price-asc")).toEqual([2, 3, 1]);
    expect(order("price-desc")).toEqual([1, 3, 2]);
    expect(order("newest")).toEqual([3, 2, 1]);
    expect(order("featured")).toEqual([2, 1, 3]);
  });
  it("ranks unrated products below rated ones", () => {
    expect(order("rating")).toEqual([3, 2, 1]);
  });
});

describe("URL round trip", () => {
  it("reads single and multiple values", () => {
    const f = filtersFromParams(new URLSearchParams("categories=Ring,Mala&purpose=Love&title=Trending&price=u5&q=ganesh&sort=rating"));
    expect(f).toEqual({ cats: ["Ring", "Mala"], prps: ["Love"], cols: ["Trending"], price: "u5", q: "ganesh", sort: "rating" });
  });
  it("falls back to defaults for missing or invalid values", () => {
    expect(filtersFromParams(new URLSearchParams("price=bogus&collection=Sale"))).toEqual({ ...none, cols: ["Sale"] });
    expect(filtersFromParams(new URLSearchParams(""))).toEqual(none);
  });
  it("writes only what is set, and keeps the family", () => {
    expect(filtersToParams(none, "").toString()).toBe("");
    const f: ShopFilters = { cats: ["Ring"], prps: ["Love", "Peace"], cols: ["Sale"], price: "u1", q: "", sort: "newest" };
    expect(filtersToParams(f, "bhojpatra").toString())
      .toBe("family=bhojpatra&category=Ring&purposes=Love%2CPeace&title=Sale&price=u1&sort=newest");
    expect(filtersFromParams(filtersToParams(f, ""))).toEqual(f);
  });
});

describe("displayTitleFor", () => {
  it("names the shelf, single category, or a mix", () => {
    expect(displayTitleFor(none, "")).toBe("Sacred Products");
    expect(displayTitleFor({ ...none, cats: ["Pendant", "Ring", "Gemstone"] }, "")).toBe("Gemstones & Jewellery");
    expect(displayTitleFor({ ...none, cats: ["Ring"] }, "")).toBe("Ring");
    expect(displayTitleFor({ ...none, cats: ["Ring", "Mala"] }, "")).toBe("Filtered Products");
    expect(displayTitleFor({ ...none, prps: ["Love"] }, "")).toBe("Love");
    expect(displayTitleFor({ ...none, cols: ["Sale"] }, "Sale")).toBe("Sale");
  });
});

describe("layout helpers", () => {
  it("collapses a family into one card at the cheapest price", () => {
    const list = [
      p({ id: 1, name: "Ganesh Bhojpatra", price: 500 }),
      p({ id: 2, name: "Ring", category: "Ring" }),
      p({ id: 3, name: "Durga Bhojpatra", price: 300 }),
    ];
    const out = collapseFamilies(list);
    expect(out.map(x => x.name)).toEqual(["Bhojpatra Yantra", "Ring"]);
    expect(out[0]).toMatchObject({ price: 300, familyKey: "bhojpatra", familyCount: 2 });
  });
  it("leaves a lone family member as it is", () => {
    expect(collapseFamilies([p({ name: "Ganesh Bhojpatra" })])[0].name).toBe("Ganesh Bhojpatra");
  });
  it("search matches every word across name, subtitle, category and purpose", () => {
    const item = p({ name: "Shree Yantra", subtitle: "Brass", category: "Yantra", purpose: "Wealth" });
    expect(matchesQuery(item, "brass  shree")).toBe(true);
    expect(matchesQuery(item, "WEALTH")).toBe(true);
    expect(matchesQuery(item, "brass silver")).toBe(false);
    expect(matchesFilters(item, { ...none, q: "silver" })).toBe(false);
  });
  it("filterAndSort combines both", () => {
    const list = [p({ id: 1, price: 50 }), p({ id: 2, price: 10 }), p({ id: 3, price: 99999 })];
    expect(filterAndSort(list, { ...none, price: "u1", sort: "price-asc" }).map(x => x.id)).toEqual([2, 1]);
  });
});
