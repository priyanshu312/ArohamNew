import { supabase } from "../config/supabase.js";
import { storeImage } from "./imageStorage.js";

function generateSlug(name) {
  return name.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}

function formatImageUrl(url) {
  if (!url || typeof url !== "string") return url;
  const driveMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
  }
  return url;
}

export async function getAllProducts() {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .neq("is_active", false)
    .order("id", { ascending: false });

  if (error) throw new Error(error.message);
  return data.map(p => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    subtitle: p.subtitle || p.short_desc || "",
    category: p.category || "Other",
    purpose: p.purpose || "Sacred Harmony",
    price: (p.price || 0) / 100, // convert paise to ₹
    originalPrice: p.original_price ? p.original_price / 100 : ((p.price || 0) / 100) * 1.25,
    img: formatImageUrl(p.img || p.image || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=400&q=80&fm=webp"),
    description: p.description || p.short_desc || "",
    weight: p.weight || "NA",
    size: p.size || "NA",
    stock: p.stock || 100,
    // The storefront's photo gallery. An empty array means "one photo", and the
    // product page then shows `img` alone with no dots and no thumbnail row.
    images: Array.isArray(p.images) ? p.images.filter(u => typeof u === "string" && u.trim()).map(formatImageUrl) : []
  }));
}

// The storefront opens the gallery on the photo the shopper clicked in the grid,
// so images[0] has to be `img`. When `heroImg` is provided, we update `img`
// as well and rebuild `images` around the new hero.
export async function updateProductImages(productId, images, heroImg) {
  if (!Array.isArray(images)) throw new Error("images must be an array of photo URLs");

  const parsedId = !isNaN(Number(productId)) ? Number(productId) : productId;

  const { data: row, error: readError } = await supabase
    .from("products")
    .select("id, img")
    .eq("id", parsedId)
    .single();

  if (readError) throw new Error(readError.message);
  if (!row) throw new Error("Product not found");

  let hero;
  if (heroImg !== undefined) {
    hero = formatImageUrl(typeof heroImg === "string" ? await storeImage(heroImg.trim(), supabase) : "");
    if (!hero) throw new Error("Product hero image is required");
  } else {
    hero = formatImageUrl((row.img || "").trim());
    if (!hero) throw new Error("This product has no main image yet, so it can't have a gallery.");
  }

  const extras = [];
  for (const raw of images) {
    if (typeof raw !== "string") continue;
    const url = formatImageUrl(raw.trim() ? await storeImage(raw.trim(), supabase) : "");
    if (!url) continue; // blank slots are dropped, never saved as ""
    if (url === hero) continue; // the hero belongs at index 0 only
    if (extras.includes(url)) continue;
    extras.push(url);
  }

  // No extra photos means a genuinely empty array, not [hero] and not [""].
  const finalImages = extras.length ? [hero, ...extras] : [];

  const updatePatch = heroImg !== undefined
    ? { img: hero, images: finalImages }
    : { images: finalImages };

  const { data, error } = await supabase
    .from("products")
    .update(updatePatch)
    .eq("id", parsedId)
    .select("id, img, images")
    .single();

  if (error) throw new Error(error.message);
  return { id: data.id, img: data.img, images: Array.isArray(data.images) ? data.images : [] };
}

// The website rewrites unknown paths to index.html, so a missing photo answers
// 200 text/html. Only the content type tells us whether a URL is really an image.
export async function checkImageUrls(urls) {
  if (!Array.isArray(urls)) throw new Error("urls must be an array");

  const unique = [...new Set(urls.filter(u => typeof u === "string" && u.trim()).map(u => u.trim()))].slice(0, 30);

  return Promise.all(unique.map(async url => {
    if (url.startsWith("data:image/")) return { url, ok: true, contentType: "inline image data" };

    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return { url, ok: false, error: "Not a valid URL" };
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { url, ok: false, error: "Only http(s) image links can be checked" };
    }

    const look = async method => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(url, { method, redirect: "follow", signal: controller.signal });
        return { status: res.status, contentType: (res.headers.get("content-type") || "").split(";")[0].trim() };
      } finally {
        clearTimeout(timer);
      }
    };

    try {
      let probe = await look("HEAD");
      // Some hosts don't answer HEAD properly; fall back to a GET before judging.
      if (!probe.contentType || probe.status >= 400) probe = await look("GET");

      if (probe.contentType.startsWith("image/")) {
        return { url, ok: true, status: probe.status, contentType: probe.contentType };
      }
      return {
        url,
        ok: false,
        status: probe.status,
        contentType: probe.contentType,
        error: probe.contentType
          ? `Not an image — the server sent ${probe.contentType}`
          : `No image here (HTTP ${probe.status})`
      };
    } catch (err) {
      return { url, ok: false, error: err.name === "AbortError" ? "Timed out after 8s" : `Could not be reached (${err.message})` };
    }
  }));
}

export async function createProduct(payload) {
  const { category, customCategory, purpose, name, img, price, description, weight, size } = payload;
  
  if (!name || !name.trim()) throw new Error("Product name is required");
  if (!price || Number(price) <= 0) throw new Error("Valid product price is required");
  if (!img || typeof img !== "string" || !img.trim()) throw new Error("Product hero image is required");

  const finalCategory = category === "Other" ? (customCategory?.trim() || "Other") : category;
  const finalPurpose = (purpose && purpose.trim()) ? purpose.trim() : "Wealth";
  const priceInPaise = Math.round(Number(price) * 100);
  const originalPriceInPaise = Math.round(priceInPaise * 1.25);
  const finalWeight = (weight && weight.trim()) ? weight.trim() : "NA";
  const finalSize = (size && size.trim()) ? size.trim() : "NA";
  const finalImg = formatImageUrl(await storeImage(img.trim(), supabase));

  const slug = generateSlug(name) + "-" + Date.now().toString().slice(-4);

  const productData = {
    name: name.trim(),
    slug,
    subtitle: "Vedic Energized & Authentic",
    category: finalCategory,
    purpose: finalPurpose,
    price: priceInPaise,
    original_price: originalPriceInPaise,
    rating: 0,
    reviews: 0,
    img: finalImg,
    badges: ["Authentic", "Energized"],
    short_desc: description ? description.trim().slice(0, 120) : "Vedic energized product.",
    description: description ? description.trim() : "Sacred authentic product from Ishavya.",
    weight: finalWeight,
    size: finalSize,
    stock: 100,
    is_active: true
  };

  const { data, error } = await supabase
    .from("products")
    .insert(productData)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateProduct(productId, payload) {
  const parsedId = !isNaN(Number(productId)) ? Number(productId) : productId;
  const { category, customCategory, purpose, name, img, price, description, weight, size } = payload;

  if (!name || !name.trim()) throw new Error("Product name is required");
  if (!price || Number(price) <= 0) throw new Error("Valid product price is required");
  if (!img || typeof img !== "string" || !img.trim()) throw new Error("Product hero image is required");

  const finalCategory = category === "Other" ? (customCategory?.trim() || "Other") : category;
  const finalPurpose = (purpose && purpose.trim()) ? purpose.trim() : "Wealth";
  const priceInPaise = Math.round(Number(price) * 100);
  const originalPriceInPaise = Math.round(priceInPaise * 1.25);
  const finalImg = formatImageUrl(await storeImage(img.trim(), supabase));

  const { data: existing } = await supabase
    .from("products")
    .select("img, images")
    .eq("id", parsedId)
    .single();

  const patch = {
    name: name.trim(),
    category: finalCategory,
    purpose: finalPurpose,
    price: priceInPaise,
    original_price: originalPriceInPaise,
    img: finalImg,
    short_desc: description ? description.trim().slice(0, 120) : "Vedic energized product.",
    description: description ? description.trim() : "Sacred authentic product from Ishavya.",
    weight: (weight && weight.trim()) ? weight.trim() : "NA",
    size: (size && size.trim()) ? size.trim() : "NA",
  };

  if (existing && Array.isArray(existing.images) && existing.images.length > 0) {
    const oldHero = formatImageUrl((existing.img || "").trim());
    const extras = existing.images.filter(u => u && u !== oldHero && u !== finalImg);
    patch.images = extras.length ? [finalImg, ...extras] : [];
  }

  const { data, error } = await supabase
    .from("products")
    .update(patch)
    .eq("id", parsedId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteProduct(productId) {
  const parsedId = !isNaN(Number(productId)) ? Number(productId) : productId;

  // Remove any active cart references first so unused products can hard-delete cleanly.
  try {
    await supabase.from("cart_items").delete().eq("product_id", parsedId);
  } catch {}

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", parsedId);

  if (error) {
    // 23503 = foreign_key_violation (e.g. order_items_product_id_fkey).
    // Preserve historical order records by archiving (soft-deleting) the product.
    if (error.code === "23503" || /foreign key constraint/i.test(error.message || "")) {
      const { error: archErr } = await supabase
        .from("products")
        .update({ is_active: false, stock: 0 })
        .eq("id", parsedId);
      if (archErr) throw new Error(archErr.message);
      return { success: true, archived: true };
    }
    throw new Error(error.message);
  }
  return { success: true, archived: false };
}
