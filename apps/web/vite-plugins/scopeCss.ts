// Keeps the agency stylesheet (src/styles/agency/site.css) to the agency
// pages. Every selector is moved under SCOPE, so their global rules
// (body, h1–h4, a, img {display:block}, * {margin:0}) can't restyle the pages
// that still use the current design, the astrologer dashboard or admin.
// The file itself stays exactly as the agency wrote it.
import postcss, { type Plugin as PostcssPlugin } from "postcss";
import type { Plugin } from "vite";

export const SCOPE = ".ish";

/** One selector, moved under the scope. */
export function scopeSelector(sel: string, scope = SCOPE): string {
  const s = sel.trim();
  if (!s) return s;
  // The document roots become the scope element itself.
  const root = s.match(/^(:root|html|body)((?:[.#:[][^\s>+~]*)?)(.*)$/);
  if (root) {
    const [, , compound, rest] = root;
    return `${scope}${compound}${rest}`;
  }
  if (s === "*") return `${scope}, ${scope} *`;
  return `${scope} ${s}`;
}

export function scopeCssPlugin(scope = SCOPE): PostcssPlugin {
  return {
    postcssPlugin: "ishavya-scope-agency-css",
    Rule(rule) {
      // Keyframe steps (from, to, 50%) aren't selectors.
      const parent = rule.parent;
      if (parent && parent.type === "atrule" && /keyframes$/i.test((parent as any).name)) return;
      if ((rule as any)._scoped) return;
      rule.selectors = rule.selectors.flatMap(sel => scopeSelector(sel, scope).split(/,\s*/));
      (rule as any)._scoped = true;
    },
  };
}

export function scopeCss(css: string, scope = SCOPE): string {
  return postcss([scopeCssPlugin(scope)]).process(css, { from: undefined }).css;
}

/** The scope for an agency stylesheet: site.css applies inside any .ish;
 *  pages/<name>.css (one page's own <style> block) only inside that page,
 *  .ish.pg-<name>, so one page's rules can't restyle another. Null for
 *  anything else. */
export function scopeFor(id: string): string | null {
  const file = id.split("?")[0].replace(/\\/g, "/");
  if (/\/styles\/agency\/site\.css$/.test(file)) return SCOPE;
  const page = file.match(/\/styles\/agency\/pages\/([a-z0-9-]+)\.css$/);
  return page ? `${SCOPE}.pg-${page[1]}` : null;
}

/** Vite plugin: scopes the agency stylesheets when they're imported. */
export function scopeAgencyCss(): Plugin {
  return {
    name: "ishavya-scope-agency-css",
    enforce: "pre",
    transform(code, id) {
      const scope = scopeFor(id);
      return scope ? { code: scopeCss(code, scope), map: null } : null;
    },
  };
}
