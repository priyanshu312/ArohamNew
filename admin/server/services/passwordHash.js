import crypto from "crypto";

// Admin passwords are stored as scrypt with a random salt:
//   scrypt$<N>$<r>$<p>$<salt base64>$<hash base64>
// Older accounts hold a plain SHA-256 hex of a 4–6 digit MPIN. Those still sign
// in once, and the login upgrades the stored value to scrypt.

const N = 16384;
const R = 8;
const P = 1;
const KEYLEN = 32;
export const MIN_LENGTH = 12;
export const MAX_LENGTH = 128;

function scrypt(password, salt, n, r, p) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, KEYLEN, { N: n, r, p, maxmem: 64 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key));
  });
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(String(password), salt, N, R, P);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${key.toString("base64")}`;
}

function sameBytes(a, b) {
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function verifyPassword(password, stored) {
  const value = String(stored || "");
  const pw = String(password ?? "");
  if (value.startsWith("scrypt$")) {
    const [, n, r, p, salt, hash] = value.split("$");
    if (!salt || !hash) return false;
    const key = await scrypt(pw, Buffer.from(salt, "base64"), Number(n), Number(r), Number(p));
    return sameBytes(key, Buffer.from(hash, "base64"));
  }
  if (/^[0-9a-f]{64}$/i.test(value)) {
    const legacy = crypto.createHash("sha256").update(pw.trim()).digest("hex");
    return sameBytes(Buffer.from(legacy), Buffer.from(value.toLowerCase()));
  }
  return false;
}

export function needsRehash(stored) {
  return !String(stored || "").startsWith("scrypt$");
}

// The message to show, or null when the password is fine to set.
export function passwordProblem(password) {
  const pw = String(password ?? "");
  if (pw.length < MIN_LENGTH) return `Use at least ${MIN_LENGTH} characters for the password.`;
  if (pw.length > MAX_LENGTH) return `Use at most ${MAX_LENGTH} characters for the password.`;
  if (pw.trim() !== pw) return "The password can't start or end with a space.";
  return null;
}
