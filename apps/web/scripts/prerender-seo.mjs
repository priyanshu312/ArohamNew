// After `vite build`: writes dist/<page>/index.html for every public page, each
// a copy of dist/index.html with that page's <head> (title, description,
// canonical, share tags, structured data) baked in. Vercel serves these files
// before its SPA rewrite, so crawlers and link previews that don't run
// JavaScript still see the right page. The app itself is unchanged: React
// starts the same way on every copy.
//
// Also rewrites public/ + dist sitemap.xml with pages, products and blog posts.
// Metadata comes from src/seo/meta.ts, the same code the browser uses.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://lzzdfsphevmzbkkoskxb.supabase.co";
const KEY = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_hXI5tCwU5jA3BQtdLxuXoQ_L69CcRaZ";

async function loadSeo() {
  // esbuild always ships with Vite; load it through Vite's own resolution.
  const esbuild = createRequire(createRequire(import.meta.url).resolve("vite"))("esbuild");
  const out = path.join(root, "node_modules", ".cache", "seo-entry.mjs");
  await esbuild.build({ entryPoints: [path.join(root, "src/seo/build-entry.ts")], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "silent" });
  return import(pathToFileURL(out).href + `?t=${Date.now()}`);
}

async function rest(q) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${q}`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${q.split("?")[0]}`);
  return res.json();
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// JSON inside <script>: stop "</script>" and friends from closing the tag.
const ldJson = (o) => JSON.stringify(o).replace(/</g, "\\u003c");

function headFor(template, meta, seo) {
  const url = meta.path ? `${seo.SITE_URL}${meta.path}` : null;
  const image = meta.image ? (/^https?:/i.test(meta.image) ? meta.image : `${seo.SITE_URL}${meta.image}`) : null;
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(meta.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(meta.description)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(meta.title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(meta.description)}$2`)
    .replace(/(<meta property="og:type" content=")[^"]*(")/, `$1${meta.ogType || "website"}$2`);
  if (url) {
    html = html
      .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${esc(url)}$2`)
      .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${esc(url)}$2`);
  }
  if (image) {
    html = html
      .replace(/(<meta property="og:image" content=")[^"]*(")/, `$1${esc(image)}$2`)
      .replace(/(<meta name="twitter:image" content=")[^"]*(")/, `$1${esc(image)}$2`)
      .replace(/\s*<meta property="og:image:(width|height)" content="[^"]*" \/>/g, "")
      .replace(/(<meta property="og:image:alt" content=")[^"]*(")/, `$1${esc(meta.title)}$2`);
  }
  if (meta.preload) {
    const { href, srcset, sizes } = meta.preload;
    const link = `<link rel="preload" as="image" href="${esc(href)}" fetchpriority="high"${srcset ? ` imagesrcset="${esc(srcset)}" imagesizes="${esc(sizes || "100vw")}"` : ""} />`;
    html = html.replace("</head>", `  ${link}\n    </head>`);
  }
  const ld = (meta.jsonLd || []).map((o) => `<script type="application/ld+json" data-seo="ld">${ldJson(o)}</script>`).join("\n      ");
  if (ld) html = html.replace("</head>", `  ${ld}\n    </head>`);
  return html;
}

function writePage(p, html) {
  const dir = p === "/" ? dist : path.join(dist, ...p.split("/").filter(Boolean).map(decodeURIComponent));
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "index.html"), html);
}

export async function prerenderSeo() {
  const seo = await loadSeo();
  const template = readFileSync(path.join(dist, "index.html"), "utf8");
  const pages = [];

  for (const meta of Object.values(seo.STATIC_PAGES)) {
    const m = meta.path === "/faq" ? { ...meta, jsonLd: [seo.faqLd(seo.FAQ_TOPICS.flatMap((t) => seo.FAQS[t.id]))] } : meta;
    pages.push(m);
  }
  for (const post of seo.blogPosts()) pages.push(seo.articleMeta(post));

  let productCount = 0;
  try {
    const [products, reviews] = await Promise.all([
      rest("products?select=id,slug,name,subtitle,category,price,img,images,description,short_desc,stock&is_active=eq.true&order=id"),
      rest("product_reviews?select=product_id,rating").catch(() => []),
    ]);
    const stats = new Map();
    for (const r of reviews) {
      const s = stats.get(r.product_id) || { sum: 0, count: 0 };
      s.sum += Number(r.rating) || 0; s.count += 1; stats.set(r.product_id, s);
    }
    for (const p of products) {
      if (!p.slug) continue;
      const s = stats.get(p.id);
      pages.push(seo.productMeta({
        slug: p.slug, name: p.name, subtitle: p.subtitle || undefined, category: p.category || undefined,
        price: Number(p.price || 0) / 100, img: p.img || undefined,
        images: Array.isArray(p.images) ? p.images.filter((x) => typeof x === "string") : undefined,
        description: p.description || undefined, shortDesc: p.short_desc || undefined,
        stock: typeof p.stock === "number" ? p.stock : undefined,
        rating: s && s.count ? { average: s.sum / s.count, count: s.count } : undefined,
      }));
      productCount++;
    }
  } catch (e) {
    console.warn(`[seo] product fetch failed (${e.message}); product pages keep the default head.`);
  }

  // "/" last: it overwrites dist/index.html, the template every copy was made from.
  pages.sort((a, b) => (a.path === "/") - (b.path === "/"));
  for (const meta of pages) writePage(meta.path, headFor(template, meta, seo));

  const today = new Date().toISOString().slice(0, 10);
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...pages.map((m) => `  <url><loc>${esc(seo.SITE_URL + m.path)}</loc><lastmod>${today}</lastmod></url>`),
    "</urlset>",
    "",
  ].join("\n");
  writeFileSync(path.join(dist, "sitemap.xml"), xml);
  writeFileSync(path.join(root, "public", "sitemap.xml"), xml);
  console.log(`[seo] ${pages.length} pages pre-rendered (${productCount} products, ${seo.blogPosts().length} posts); sitemap written`);
}
