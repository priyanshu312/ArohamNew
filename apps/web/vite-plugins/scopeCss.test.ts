import { readFileSync, readdirSync } from "node:fs";
import postcss from "postcss";
import { describe, expect, it } from "vitest";
import { MOBILE_SCOPE, scopeCss, scopeFor, scopeSelector } from "./scopeCss";

describe("scopeSelector", () => {
  it("moves selectors under .ish", () => {
    expect(scopeSelector(".btn")).toBe(".ish .btn");
    expect(scopeSelector("header.site.scrolled")).toBe(".ish header.site.scrolled");
    expect(scopeSelector("h1")).toBe(".ish h1");
  });
  it("turns the document roots into the scope element", () => {
    expect(scopeSelector(":root")).toBe(".ish");
    expect(scopeSelector("body")).toBe(".ish");
    expect(scopeSelector("html")).toBe(".ish");
    expect(scopeSelector("body.has-mbar footer")).toBe(".ish.has-mbar footer");
  });
  it("covers the scope element itself for *", () => {
    expect(scopeSelector("*")).toBe(".ish, .ish *");
  });
});

describe("scopeCss", () => {
  it("leaves keyframes alone and scopes rules inside media queries", () => {
    const out = scopeCss("@keyframes spin{from{opacity:0}to{opacity:1}}@media (max-width:600px){.nav,a{color:red}}");
    expect(out).toContain("from{opacity:0}");
    expect(out).toContain(".ish .nav,.ish a{color:red}");
  });
  it("leaves no unscoped rule in the agency stylesheet", () => {
    const root = postcss.parse(scopeCss(readFileSync("src/styles/agency/site.css", "utf8")));
    const unscoped: string[] = [];
    root.walkRules(rule => {
      if (rule.parent?.type === "atrule" && /keyframes$/i.test((rule.parent as any).name)) return;
      for (const sel of rule.selectors) if (!sel.startsWith(".ish")) unscoped.push(sel);
    });
    expect(unscoped).toEqual([]);
  });
  it("leaves no unscoped rule in the shared blocks and phone stylesheets", () => {
    for (const [file, scope] of [["blocks.css", ".ish"], ["mobile.css", MOBILE_SCOPE]] as const) {
      const root = postcss.parse(scopeCss(readFileSync(`src/styles/agency/${file}`, "utf8"), scope));
      root.walkRules(rule => {
        if (rule.parent?.type === "atrule" && /keyframes$/i.test((rule.parent as any).name)) return;
        for (const sel of rule.selectors) expect(sel.startsWith(scope), `${file}: ${sel}`).toBe(true);
      });
    }
  });
  it("leaves no unscoped rule in any page stylesheet", () => {
    for (const file of readdirSync("src/styles/agency/pages")) {
      const scope = scopeFor(`/x/src/styles/agency/pages/${file}`)!;
      const root = postcss.parse(scopeCss(readFileSync(`src/styles/agency/pages/${file}`, "utf8"), scope));
      root.walkRules(rule => {
        if (rule.parent?.type === "atrule" && /keyframes$/i.test((rule.parent as any).name)) return;
        for (const sel of rule.selectors) expect(sel.startsWith(scope), `${file}: ${sel}`).toBe(true);
      });
    }
  });
});

describe("scopeFor", () => {
  it("scopes the shared sheet to .ish and each page sheet to its own page", () => {
    expect(scopeFor("/a/src/styles/agency/site.css")).toBe(".ish");
    expect(scopeFor("/a/src/styles/agency/pages/about.css?direct")).toBe(".ish.pg-about");
    expect(scopeFor("C:\\a\\src\\styles\\agency\\pages\\404.css")).toBe(".ish.pg-404");
    expect(scopeFor("/a/src/styles/agency/blocks.css")).toBe(".ish");
    expect(scopeFor("/a/src/styles/agency/mobile.css")).toBe(MOBILE_SCOPE);
    expect(scopeFor("/a/src/styles/agency/bridge.css")).toBeNull();
    expect(scopeFor("/a/src/styles/index.css")).toBeNull();
  });
});

describe("phone stylesheet", () => {
  // Specificity as [ids, classes, types], enough for the selectors used here.
  const spec = (sel: string) => [
    (sel.match(/#[\w-]+/g) || []).length,
    (sel.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) || []).length,
    (sel.replace(/[#.:][\w-]+|\[[^\]]+\]/g, " ").match(/[a-z][\w-]*/gi) || []).length,
  ];
  const cmp = (a: number[], b: number[]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  it("beats a page rule with the same selector, whatever loads last", () => {
    const page = scopeCss(".hero-grid{gap:36px}", scopeFor("/a/src/styles/agency/pages/about.css")!);
    const phone = scopeCss(".hero-grid{gap:16px}", MOBILE_SCOPE);
    const sel = (css: string) => postcss.parse(css).first as postcss.Rule;
    expect(cmp(spec(sel(phone).selector), spec(sel(page).selector))).toBeGreaterThan(0);
  });
  it("doesn't beat a page rule that was more specific in the agency's own files", () => {
    const page = scopeCss(".consult-hero .hero-stats{gap:14px}", scopeFor("/a/src/styles/agency/pages/astrologers.css")!);
    const phone = scopeCss(".hero-stats{gap:6px}", MOBILE_SCOPE);
    const sel = (css: string) => (postcss.parse(css).first as postcss.Rule).selector;
    expect(cmp(spec(sel(phone)), spec(sel(page)))).toBeLessThanOrEqual(0);
  });
});
