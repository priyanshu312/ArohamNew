// Product photos uploaded from the admin form arrive as base64 data URLs (the
// form needs them for its preview). Saving those straight into
// products.img / products.images put whole photos inside the database row,
// so every page that lists products downloaded them as text. Instead the photo
// goes to the public "product-images" Storage bucket and only its URL is saved.
import crypto from "node:crypto";

export const PRODUCT_IMAGE_BUCKET = "product-images";
export const ASTROLOGER_PHOTO_BUCKET = "astrologer-photos";
const MAX_BYTES = 8 * 1024 * 1024; // the admin form allows up to 8 MB
const DATA_URL = /^data:(image\/(?:png|jpe?g|webp|gif|avif));base64,([A-Za-z0-9+/=\s]+)$/i;
const EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };

export function isDataUrl(value) {
  return typeof value === "string" && value.trimStart().startsWith("data:");
}

// Returns a URL to store: links are returned unchanged, data URLs are uploaded.
// Files are named by their content hash, so uploading the same photo twice
// reuses one file and the URL can be cached forever. `client` is the Supabase
// service client (passed in so this file has no config side effects).
// `bucket` and `folder` default to product photos; astrologer photos pass
// their own.
export async function storeImage(value, client, { bucket: bucketName = PRODUCT_IMAGE_BUCKET, folder = "products" } = {}) {
  if (!isDataUrl(value)) return value;
  const match = value.trim().match(DATA_URL);
  if (!match) throw new Error("Unsupported image. Upload a PNG, JPG, WEBP, GIF or AVIF file.");
  let type = match[1].toLowerCase();
  if (type === "image/jpg") type = "image/jpeg";
  const bytes = Buffer.from(match[2].replace(/\s/g, ""), "base64");
  if (!bytes.length) throw new Error("The uploaded image is empty.");
  if (bytes.length > MAX_BYTES) throw new Error("Image is larger than 8 MB. Please choose a smaller image.");

  const hash = crypto.createHash("sha256").update(bytes).digest("hex").slice(0, 32);
  const path = `${folder}/${hash}.${EXT[type]}`;
  const bucket = client.storage.from(bucketName);
  const { error } = await bucket.upload(path, bytes, { contentType: type, cacheControl: "31536000", upsert: true });
  if (error) throw new Error(`Couldn't save the image: ${error.message}`);
  return bucket.getPublicUrl(path).data.publicUrl;
}
