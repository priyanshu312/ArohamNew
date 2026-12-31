import crypto from "crypto";
import { supabase } from "../config/supabase.js";

// No fallback secret: a known signing key lets anyone mint an admin session.
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET must be set. Add it to .env locally, or to the project's environment variables on the host.");
}

const SUPER_ADMIN_MOBILES = (process.env.SUPER_ADMIN_MOBILES || "")
  .split(",")
  .map((m) => m.replace(/\D/g, ""))
  .filter(Boolean);

const b64url = (buf) => Buffer.from(buf).toString("base64url");

function signJwtHs256(payload, secret, expiresInSeconds = 86400) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify({ ...payload, iat: now, exp: now + expiresInSeconds }));
  const sig = crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${sig}`;
}

function verifyJwtHs256(token, secret) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) throw new Error("Malformed token");
  const [header, body, sig] = parts;
  const expected = crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new Error("Invalid signature");
  }
  const decoded = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  if (decoded.exp && Math.floor(Date.now() / 1000) >= decoded.exp) {
    throw new Error("Token expired");
  }
  return decoded;
}

// A session is tied to the account's stored password hash. Changing the
// password, or deleting the account, ends every session made before it,
// because the stamp in the token no longer matches.
export function sessionStamp(id, hash) {
  return crypto.createHmac("sha256", JWT_SECRET).update(`admin-session:${id}:${hash || ""}`).digest("base64url").slice(0, 22);
}

export function roleFor(row) {
  if (row?.role === "SUPER_ADMIN") return "SUPER_ADMIN";
  if (isSuperAdminMobile(row?.mobile_number)) return "SUPER_ADMIN";
  return "ADMIN";
}

export function adminPayload(row) {
  return {
    id: row.id,
    mobile: row.mobile_number,
    mobileNumber: row.mobile_number,
    name: row.name || "Admin",
    role: roleFor(row),
  };
}

// Each request re-reads the account, cached briefly so a page that fires ten
// requests at once costs one lookup. A deleted account stops working within
// CACHE_MS.
const CACHE_MS = 20 * 1000;
const accounts = new Map();

async function loadAccount(id) {
  const hit = accounts.get(String(id));
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.row;
  const { data, error } = await supabase.from("admin_portal_users").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  accounts.set(String(id), { row: data || null, at: Date.now() });
  return data || null;
}

export function forgetAccount(id) {
  accounts.delete(String(id));
}

function sameText(a, b) {
  const x = Buffer.from(String(a || ""));
  const y = Buffer.from(String(b || ""));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export async function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized: Missing authentication token" });
  }

  let decoded;
  try {
    decoded = verifyJwtHs256(authHeader.split(" ")[1], JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ error: "Unauthorized: Invalid or expired admin session token" });
  }

  let row;
  try {
    row = decoded.id ? await loadAccount(decoded.id) : null;
  } catch (err) {
    console.error("[adminAuth] account lookup failed:", err.message || err);
    return res.status(503).json({ error: "Couldn't check your admin session. Try again in a moment." });
  }
  if (!row || !row.mpin_hash || !sameText(decoded.sv, sessionStamp(row.id, row.mpin_hash))) {
    return res.status(401).json({ error: "Your admin session has ended. Sign in again." });
  }

  req.admin = adminPayload(row);
  next();
}

export function requireSuperAdmin(req, res, next) {
  requireAdminAuth(req, res, () => {
    const mobile = (req.admin?.mobile || req.admin?.mobileNumber || "").replace(/\D/g, "");
    const role = req.admin?.role;
    const isSuperAdmin = role === "SUPER_ADMIN" || SUPER_ADMIN_MOBILES.includes(mobile);

    if (!isSuperAdmin) {
      return res.status(403).json({
        error: "Forbidden: deleting is limited to super admins.",
      });
    }
    next();
  });
}

export function isSuperAdminMobile(mobile) {
  return SUPER_ADMIN_MOBILES.includes(String(mobile || "").replace(/\D/g, ""));
}

// row: the admin_portal_users row, including its current mpin_hash.
export function generateAdminToken(row) {
  const payload = { ...adminPayload(row), sv: sessionStamp(row.id, row.mpin_hash) };
  return signJwtHs256(payload, JWT_SECRET, 24 * 60 * 60);
}
