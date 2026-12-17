import { describe, expect, it } from "vitest";
import { describeAmount, type EarningItem } from "./useEarnings";

const item = (over: Partial<EarningItem>): EarningItem => ({
  id: "1", kind: "consultation", title: "x", gross: 1000, sharePercent: 70, amount: 700, status: "payable", date: "2026-12-17", ...over,
});

describe("describeAmount", () => {
  it("shows the share of the price paid", () => {
    expect(describeAmount(item({}))).toBe("₹700 (70% of ₹1,000)");
    expect(describeAmount(item({ kind: "product_commission", gross: 1200, sharePercent: 10, amount: 120 }))).toBe("₹120 (10% of ₹1,200)");
  });

  it("shows just the amount for older rows without a split", () => {
    expect(describeAmount(item({ gross: null, sharePercent: null, amount: 450 }))).toBe("₹450");
  });
});
