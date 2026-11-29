import crypto from "crypto";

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

export function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized: Missing authentication token" });
  }

  const token = authHeader.split(" ")[1];
  try {
    req.admin = verifyJwtHs256(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: "Unauthorized: Invalid or expired admin session token" });
  }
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

export function generateAdminToken(payload) {
  return signJwtHs256(payload, JWT_SECRET, 24 * 60 * 60);
}
