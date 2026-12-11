// Bulk product import from a CSV file.
//
// The file is the catalogue sheet: one row per option a buyer can pick, with a
// `product` column holding the listing name. Rows that share a product name
// become one listing with an option picker (products.variant_group), the same
// way the Baglamukhi yantra works on the shop.
//
// Nothing is written until every row has been checked. Rows that fail are
// reported with their line number, the column at fault and what to do about it;
// the rest can still be imported. Imported products arrive switched off
// (is_active = false) so they can be checked before customers see them.
import { supabase } from "../config/supabase.js";

const DEFAULT_STOCK = 5;

// ─── CSV reading ──────────────────────────────────────────────────────────────
// Handles quoted fields, commas and line breaks inside quotes, CRLF and a BOM.
// Each record keeps the file line it starts on, so errors can point at it.
export function parseCsv(text) {
  const src = String(text || "").replace(/^﻿/, "");
  const records = [];
  let field = "";
  let record = [];
  let line = 1;
  let recordLine = 1;
  let inQuotes = false;
  let sawAnything = false;

  const endField = () => { record.push(field); field = ""; };
  const endRecord = () => {
    endField();
    if (record.length > 1 || record[0].trim() !== "") records.push({ line: recordLine, values: record });
    record = [];
    // The next record starts on the next file line, so line numbers match what a
    // spreadsheet shows (header = line 1).
    recordLine = line + 1;
    sawAnything = false;
  };

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else {
        if (c === "\n") line++;
        field += c;
      }
      continue;
    }
    if (c === '"') { inQuotes = true; sawAnything = true; continue; }
    if (c === ",") { endField(); sawAnything = true; continue; }
    if (c === "\r") continue;
    if (c === "\n") { endRecord(); line++; continue; }
    field += c;
    sawAnything = sawAnything || c.trim() !== "";
  }
  if (field !== "" || record.length) endRecord();

  if (!records.length) return { headers: [], rows: [] };
  const headers = records[0].values.map((h) => h.trim());
  const rows = records.slice(1).map((r) => {
    const values = {};
    headers.forEach((h, i) => { values[normalise(h)] = (r.values[i] ?? "").trim(); });
    return { line: r.line, values };
  });
  return { headers, rows };
}

const normalise = (h) => h.toLowerCase().trim().replace(/[\s-]+/g, "_");

// Column names we accept, in order of preference.
const COLUMN = {
  product: ["product", "listing", "product_name"],
  option: ["option", "variant", "variant_label"],
  optionType: ["option_type", "options", "choice"],
  item: ["item", "full_name", "name"],
  category: ["category"],
  price: ["price_inr", "price", "price_rs"],
  mrp: ["mrp_inr", "mrp", "original_price", "original_price_inr"],
  photo: ["photo_url", "image_url", "image", "img", "photo"],
  size: ["size"],
  weight: ["weight"],
  material: ["material", "listing_material"],
  purpose: ["purpose"],
  shortDesc: ["short_desc", "subtitle", "tagline"],
  description: ["description", "details"],
  stock: ["stock", "quantity", "qty"],
  displayOrder: ["display_order", "shop_order", "position"],
};

const pick = (values, keys) => {
  for (const k of keys) if (values[k] !== undefined && values[k] !== "") return values[k];
  return "";
};

const toNumber = (raw) => {
  const cleaned = String(raw).replace(/[₹,\s]/g, "");
  if (cleaned === "" || !/^\d+(\.\d+)?$/.test(cleaned)) return null;
  return Number(cleaned);
};

export function slugify(name) {
  return String(name).toLowerCase().trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// ─── Checking ────────────────────────────────────────────────────────────────
/**
 * Reads the CSV and says, row by row, what would be created and what is wrong.
 * Never writes anything.
 */
export async function checkCsv(csvText) {
  const { headers, rows } = parseCsv(csvText);

  if (!headers.length) {
    return { summary: { total: 0, ready: 0, withErrors: 0, skipped: 0 }, fileErrors: ["The file is empty."], rows: [] };
  }
  const normalisedHeaders = headers.map(normalise);
  const missing = [];
  if (!COLUMN.product.some((h) => normalisedHeaders.includes(h)) && !COLUMN.item.some((h) => normalisedHeaders.includes(h))) missing.push("product (or name)");
  if (!COLUMN.category.some((h) => normalisedHeaders.includes(h))) missing.push("category");
  if (!COLUMN.price.some((h) => normalisedHeaders.includes(h))) missing.push("price_inr");
  if (missing.length) {
    return {
      summary: { total: rows.length, ready: 0, withErrors: 0, skipped: 0 },
      fileErrors: [`The file has no ${missing.join(" and no ")} column. Found: ${headers.join(", ")}`],
      rows: [],
    };
  }

  // The full catalogue sheet carries research rows too; only the catalogue ones are products.
  const hasDataset = normalisedHeaders.includes("dataset");

  const existing = await loadExistingProducts();
  const seenInFile = new Map(); // "product|option" -> line
  const optionsPerProduct = new Map(); // product -> [{ line, option }]
  const checked = [];

  for (const row of rows) {
    const v = row.values;
    if (hasDataset && v.dataset && v.dataset.toLowerCase() !== "shop catalog") {
      checked.push({ line: row.line, status: "skipped", reason: `Not a catalogue row (dataset: ${v.dataset})`, errors: [], warnings: [] });
      continue;
    }

    const errors = [];
    const warnings = [];
    const product = pick(v, COLUMN.product);
    const option = pick(v, COLUMN.option);
    const optionType = pick(v, COLUMN.optionType);
    const item = pick(v, COLUMN.item);
    const category = pick(v, COLUMN.category);
    const name = item || [product, option].filter(Boolean).join(" – ");

    if (!product && !item) errors.push({ column: "product", message: "No product name. Fill in the product column (or item)." });
    if (!category) errors.push({ column: "category", message: "No category. Use one of the shop's categories, for example Yantra, Pendant, Mala." });

    const priceRaw = pick(v, COLUMN.price);
    const price = toNumber(priceRaw);
    if (priceRaw === "") errors.push({ column: "price_inr", message: "No price. Add the price in rupees, for example 2100." });
    else if (price === null) errors.push({ column: "price_inr", message: `Price "${priceRaw}" is not a number. Write it as digits, for example 2100.` });
    else if (price <= 0) errors.push({ column: "price_inr", message: `Price is ${price}. It has to be more than 0.` });

    const mrpRaw = pick(v, COLUMN.mrp);
    let mrp = null;
    if (mrpRaw !== "") {
      mrp = toNumber(mrpRaw);
      if (mrp === null) errors.push({ column: "mrp_inr", message: `MRP "${mrpRaw}" is not a number.` });
      else if (price !== null && mrp < price) errors.push({ column: "mrp_inr", message: `MRP ${mrp} is below the price ${price}. The crossed-out price has to be the higher one.` });
    }

    const photo = pick(v, COLUMN.photo);
    if (!photo) errors.push({ column: "photo_url", message: "No photo. Add a link to the product photo, for example https://ishavya.com/images/products/....webp" });
    else if (photo.startsWith("data:")) errors.push({ column: "photo_url", message: "The photo is pasted into the file. Upload it to the site first and put its link here, otherwise the shop pages get very slow." });
    else if (!/^https?:\/\//i.test(photo)) errors.push({ column: "photo_url", message: `"${photo.slice(0, 60)}" is not a link. It has to start with https://` });

    const stockRaw = pick(v, COLUMN.stock);
    let stock = DEFAULT_STOCK;
    if (stockRaw !== "") {
      const n = toNumber(stockRaw);
      if (n === null || !Number.isInteger(n) || n < 0) errors.push({ column: "stock", message: `Stock "${stockRaw}" is not a whole number of pieces.` });
      else stock = n;
    }

    const orderRaw = pick(v, COLUMN.displayOrder);
    let displayOrder = null;
    if (orderRaw !== "") {
      const n = toNumber(orderRaw);
      if (n === null || !Number.isInteger(n) || n < 0) errors.push({ column: "display_order", message: `Shop position "${orderRaw}" is not a whole number. Lower numbers come first.` });
      else displayOrder = n;
    }

    // Same option twice in one file, and options missing where a product repeats.
    const key = `${product.toLowerCase()}|${option.toLowerCase()}`;
    if (product) {
      if (seenInFile.has(key)) {
        errors.push({ column: "option", message: `Same product and option as line ${seenInFile.get(key)}. Give each option its own name, or remove the repeat.` });
      } else {
        seenInFile.set(key, row.line);
      }
      const list = optionsPerProduct.get(product) || [];
      list.push({ line: row.line, option });
      optionsPerProduct.set(product, list);
    }

    // Already on the shop? An exact name is a duplicate; a matching slug is close
    // enough to be worth a second look, since "Silver, 4 inch" and "Silver (4 inch)"
    // are the same product to a shopper.
    const clash = existing.byName.get(name.toLowerCase());
    if (clash) {
      errors.push({ column: "item", message: `"${name}" is already on the shop (product #${clash.id}). Rename it here or delete the old one first.` });
    } else {
      const near = existing.bySlug.get(slugify(name));
      if (near) warnings.push({ column: "item", message: `"${near.name}" (product #${near.id}) is already on the shop under almost the same name. This would add a second one.` });
    }

    checked.push({
      line: row.line,
      status: errors.length ? "error" : "ready",
      errors,
      warnings,
      product: {
        name, product, option, optionType, category,
        price, mrp, photo, size: pick(v, COLUMN.size), weight: pick(v, COLUMN.weight),
        material: pick(v, COLUMN.material), purpose: pick(v, COLUMN.purpose),
        shortDesc: pick(v, COLUMN.shortDesc), description: pick(v, COLUMN.description),
        stock, stockFromFile: stockRaw !== "", displayOrder,
      },
    });
  }

  // A product listed more than once needs an option name on every row, or its picker has nothing to show.
  for (const [product, list] of optionsPerProduct) {
    if (list.length < 2) continue;
    for (const { line, option } of list) {
      if (option) continue;
      const row = checked.find((r) => r.line === line);
      if (!row) continue;
      row.errors.push({ column: "option", message: `"${product}" is on ${list.length} rows, so each row needs its own option name, for example "Silver, 4 inch".` });
      row.status = "error";
    }
  }

  await checkPhotosOpen(checked);

  const summary = {
    total: checked.length,
    ready: checked.filter((r) => r.status === "ready").length,
    withErrors: checked.filter((r) => r.status === "error").length,
    skipped: checked.filter((r) => r.status === "skipped").length,
  };
  return { summary, fileErrors: [], rows: checked };
}

async function loadExistingProducts() {
  const { data, error } = await supabase.from("products").select("id, name, slug");
  if (error) throw new Error(`Could not read the products already on the shop: ${error.message}`);
  const byName = new Map();
  const bySlug = new Map();
  const slugs = new Set();
  for (const p of data || []) {
    if (p.name) {
      byName.set(p.name.toLowerCase(), p);
      bySlug.set(slugify(p.name), p);
    }
    if (p.slug) slugs.add(p.slug);
  }
  return { byName, bySlug, slugs };
}

// A link that 404s is the kind of mistake worth catching before the import, but a
// flaky network shouldn't block one: unreachable links are warnings, not errors.
async function checkPhotosOpen(checked) {
  const urls = [...new Set(checked.filter((r) => r.status === "ready" && r.product?.photo).map((r) => r.product.photo))];
  const results = new Map();
  const queue = [...urls];
  const worker = async () => {
    while (queue.length) {
      const url = queue.shift();
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 8000);
      try {
        let res = await fetch(url, { method: "HEAD", signal: ctl.signal });
        if (res.status === 405 || res.status === 501) res = await fetch(url, { method: "GET", headers: { Range: "bytes=0-0" }, signal: ctl.signal });
        const type = res.headers.get("content-type") || "";
        if (!res.ok) {
          results.set(url, `The photo link answered HTTP ${res.status}. Check the address.`);
        } else if (!/^image\//i.test(type)) {
          // The website answers 200 with the website itself for a missing file, so
          // "it loaded" is not enough — it has to load an image.
          results.set(url, `The link opens a page, not an image (${type.split(";")[0] || "unknown type"}). Check the file name.`);
        } else {
          results.set(url, null);
        }
      } catch (e) {
        results.set(url, `The photo link could not be opened (${e.name === "AbortError" ? "timed out" : e.message}).`);
      } finally {
        clearTimeout(t);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, urls.length) }, worker));
  for (const row of checked) {
    const problem = row.product?.photo ? results.get(row.product.photo) : null;
    if (problem) row.warnings.push({ column: "photo_url", message: problem });
  }
}

// ─── Importing ───────────────────────────────────────────────────────────────
/**
 * Checks the file again (the browser is never trusted with what to write), then
 * inserts the rows that pass. Imported products are switched off.
 */
export async function importCsv(csvText) {
  const checkedFile = await checkCsv(csvText);
  if (checkedFile.fileErrors.length) return { ...checkedFile, created: [], failed: [] };

  const ready = checkedFile.rows.filter((r) => r.status === "ready");
  if (!ready.length) return { ...checkedFile, created: [], failed: [] };

  const existing = await loadExistingProducts();
  const usedSlugs = new Set(existing.slugs);

  // A product name on two or more rows becomes one listing with a picker.
  const rowsPerProduct = new Map();
  for (const r of ready) rowsPerProduct.set(r.product.product, (rowsPerProduct.get(r.product.product) || 0) + 1);

  const payloads = ready.map((r) => {
    const p = r.product;
    const grouped = p.product && rowsPerProduct.get(p.product) > 1;
    const pricePaise = Math.round(p.price * 100);
    return {
      line: r.line,
      row: {
        name: p.name,
        slug: uniqueSlug(p.name, usedSlugs),
        subtitle: p.shortDesc || p.option || null,
        category: p.category,
        purpose: p.purpose || null,
        price: pricePaise,
        original_price: p.mrp != null ? Math.round(p.mrp * 100) : pricePaise,
        rating: 0,
        reviews: 0,
        img: p.photo,
        badges: [],
        short_desc: p.shortDesc || null,
        description: p.description || null,
        size: p.size || null,
        material: p.material || null,
        weight: p.weight || null,
        stock: p.stock,
        is_active: false,
        variant_group: grouped ? p.product : null,
        variant_label: grouped ? p.option : null,
        ...(p.displayOrder != null ? { display_order: p.displayOrder } : {}),
      },
    };
  });

  const created = [];
  const failed = [];
  const { data, error } = await supabase.from("products").insert(payloads.map((p) => p.row)).select("id, name, variant_group, variant_label");

  if (!error) {
    created.push(...(data || []));
  } else {
    // One bad row shouldn't lose the rest, and the row at fault has to be named.
    for (const p of payloads) {
      const one = await supabase.from("products").insert(p.row).select("id, name, variant_group, variant_label").single();
      if (one.error) failed.push({ line: p.line, name: p.row.name, message: one.error.message });
      else created.push(one.data);
    }
  }

  return { ...checkedFile, created, failed };
}

function uniqueSlug(name, used) {
  const base = slugify(name) || "product";
  let slug = base;
  let n = 2;
  while (used.has(slug)) slug = `${base}-${n++}`;
  used.add(slug);
  return slug;
}

export const CSV_TEMPLATE_COLUMNS = [
  "product", "category", "option_type", "option", "price_inr", "mrp_inr",
  "photo_url", "size", "weight", "material", "short_desc", "description", "stock", "display_order",
];
