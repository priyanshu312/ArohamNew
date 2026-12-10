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

/** Vite plugin: scopes the agency stylesheet when it's imported. */
export function scopeAgencyCss(): Plugin {
  return {
    name: "ishavya-scope-agency-css",
    enforce: "pre",
    transform(code, id) {
      if (!/[\\/]styles[\\/]agency[\\/]site\.css(\?|$)/.test(id)) return null;
      return { code: scopeCss(code), map: null };
    },
  };
}
