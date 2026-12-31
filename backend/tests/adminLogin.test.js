// Admin portal login: scrypt passwords, the wrong-password lockout, and
// sessions that end when the password changes or the account is deleted
// (admin/server/services/passwordHash.js, loginThrottle.js,
// middleware/adminAuth.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

process.env.JWT_SECRET = "test-secret-for-admin-login-0123456789";
process.env.SUPABASE_URL = "http://supabase.test";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key";

const mod = (p) => import(pathToFileURL(path.join(__dirname, "../../admin/server", p)).href);

// A tiny stand-in for the admin_portal_users table, answered through fetch.
const table = new Map();
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(String(url));
  if (u.host !== "supabase.test") return realFetch(url, init);
  const id = (u.searchParams.get("id") || "").replace(/^eq\./, "");
  const mobile = (u.searchParams.get("mobile_number") || "").replace(/^eq\./, "");
  const row = mobile ? [...table.values()].find((r) => r.mobile_number === mobile) : table.get(id);
  if (init.method === "PATCH") {
    if (row) table.set(row.id, { ...row, ...JSON.parse(init.body) });
    return new Response(null, { status: 204 });
  }
  const accept = String(new Headers(init.headers).get("accept") || "");
  const body = accept.includes("vnd.pgrst.object") ? row : row ? [row] : [];
  if (accept.includes("vnd.pgrst.object") && !row) {
    return new Response(JSON.stringify({ code: "PGRST116", message: "no rows" }), { status: 406, headers: { "content-type": "application/json" } });
  }
  return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
};

function run(middleware, token) {
  return new Promise((resolve) => {
    const req = { headers: token ? { authorization: `Bearer ${token}` } : {} };
    const res = {
      statusCode: 200,
      status(c) { this.statusCode = c; return this; },
      json(b) { resolve({ status: this.statusCode, body: b, req }); },
    };
    middleware(req, res, () => resolve({ status: 200, next: true, req }));
  });
}

test("scrypt hashes verify, differ per call, and reject a wrong password", async () => {
  const { hashPassword, verifyPassword, needsRehash } = await mod("services/passwordHash.js");
  const a = await hashPassword("correct horse battery");
  const b = await hashPassword("correct horse battery");
  assert.match(a, /^scrypt\$/);
  assert.notEqual(a, b);
  assert.equal(await verifyPassword("correct horse battery", a), true);
  assert.equal(await verifyPassword("correct horse batter", a), false);
  assert.equal(needsRehash(a), false);
});

test("old SHA-256 MPIN hashes still sign in once and are marked for upgrade", async () => {
  const { verifyPassword, needsRehash } = await mod("services/passwordHash.js");
  const legacy = crypto.createHash("sha256").update("482913").digest("hex");
  assert.equal(await verifyPassword("482913", legacy), true);
  assert.equal(await verifyPassword("482914", legacy), false);
  assert.equal(needsRehash(legacy), true);
  assert.equal(await verifyPassword("anything", ""), false);
  assert.equal(await verifyPassword("anything", "not-a-hash"), false);
});

test("new passwords need 12 to 128 characters and no outer spaces", async () => {
  const { passwordProblem } = await mod("services/passwordHash.js");
  assert.match(passwordProblem("short"), /at least 12/);
  assert.match(passwordProblem("x".repeat(129)), /at most 128/);
  assert.match(passwordProblem(" twelve chars ok"), /space/);
  assert.equal(passwordProblem("a long enough pass"), null);
});

test("5 wrong tries lock that phone + IP for 15 minutes; another IP still works", async () => {
  const { createThrottle, WINDOW_MS } = await mod("services/loginThrottle.js");
  let t = 1_000_000;
  const th = createThrottle(() => t);
  for (let i = 0; i < 4; i++) th.fail("9000000001", "1.1.1.1");
  assert.equal(th.lockedFor("9000000001", "1.1.1.1"), 0);
  th.fail("9000000001", "1.1.1.1");
  assert.equal(th.lockedFor("9000000001", "1.1.1.1"), WINDOW_MS);
  assert.equal(th.lockedFor("9000000001", "2.2.2.2"), 0);
  t += WINDOW_MS;
  assert.equal(th.lockedFor("9000000001", "1.1.1.1"), 0);
});

test("30 wrong tries from many IPs lock the account itself", async () => {
  const { createThrottle } = await mod("services/loginThrottle.js");
  const th = createThrottle(() => 5_000_000);
  for (let i = 0; i < 30; i++) th.fail("9000000002", `10.0.0.${i}`);
  assert.ok(th.lockedFor("9000000002", "99.99.99.99") > 0);
  assert.equal(th.lockedFor("9000000003", "99.99.99.99"), 0);
});

test("a right password clears that IP's wrong tries", async () => {
  const { createThrottle } = await mod("services/loginThrottle.js");
  const th = createThrottle(() => 7_000_000);
  for (let i = 0; i < 4; i++) th.fail("9000000004", "1.1.1.1");
  th.succeed("9000000004", "1.1.1.1");
  for (let i = 0; i < 4; i++) th.fail("9000000004", "1.1.1.1");
  assert.equal(th.lockedFor("9000000004", "1.1.1.1"), 0);
});

test("a session works until the password changes or the account is deleted", async () => {
  const { generateAdminToken, requireAdminAuth, forgetAccount } = await mod("middleware/adminAuth.js");
  const { hashPassword } = await mod("services/passwordHash.js");
  const row = { id: "a1", mobile_number: "9000000005", name: "Asha", role: "SUPER_ADMIN", mpin_hash: await hashPassword("first password 1") };
  table.set("a1", row);
  const token = generateAdminToken(row);

  const ok = await run(requireAdminAuth, token);
  assert.equal(ok.next, true);
  assert.equal(ok.req.admin.role, "SUPER_ADMIN");
  assert.equal(ok.req.admin.name, "Asha");

  table.set("a1", { ...row, mpin_hash: await hashPassword("second password 2") });
  forgetAccount("a1");
  const changed = await run(requireAdminAuth, token);
  assert.equal(changed.status, 401);

  table.delete("a1");
  forgetAccount("a1");
  const gone = await run(requireAdminAuth, generateAdminToken(row));
  assert.equal(gone.status, 401);
});

test("tokens without a session stamp, or signed with another key, are refused", async () => {
  const { requireAdminAuth } = await mod("middleware/adminAuth.js");
  table.set("a2", { id: "a2", mobile_number: "9000000006", name: "Ravi", role: "ADMIN", mpin_hash: "x" });
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const sign = (body, key) => {
    const h = b64({ alg: "HS256", typ: "JWT" });
    const p = b64(body);
    return `${h}.${p}.${crypto.createHmac("sha256", key).update(`${h}.${p}`).digest("base64url")}`;
  };
  const exp = Math.floor(Date.now() / 1000) + 600;
  assert.equal((await run(requireAdminAuth, sign({ id: "a2", role: "SUPER_ADMIN", exp }, process.env.JWT_SECRET))).status, 401);
  assert.equal((await run(requireAdminAuth, sign({ id: "a2", sv: "x", exp }, "some-other-key"))).status, 401);
  assert.equal((await run(requireAdminAuth, null)).status, 401);
});

test("login: right password signs in and upgrades an old MPIN hash; wrong ones lock out", async () => {
  const { loginAdmin } = await mod("services/authService.js");
  const { createThrottle } = await mod("services/loginThrottle.js");
  const { requireAdminAuth } = await mod("middleware/adminAuth.js");
  const legacy = crypto.createHash("sha256").update("482913").digest("hex");
  table.set("a3", { id: "a3", mobile_number: "9000000007", name: "Om", role: "SUPER_ADMIN", mpin_hash: legacy });
  const th = createThrottle(() => 9_000_000);

  const { token, admin } = await loginAdmin("9000000007", "482913", "3.3.3.3", th);
  assert.equal(admin.role, "SUPER_ADMIN");
  assert.match(table.get("a3").mpin_hash, /^scrypt\$/);
  assert.equal((await run(requireAdminAuth, token)).next, true);

  for (let i = 0; i < 5; i++) {
    await assert.rejects(loginAdmin("9000000007", "000000", "3.3.3.3", th), (e) => e.status === 401 && /Wrong mobile number or password/.test(e.message));
  }
  await assert.rejects(loginAdmin("9000000007", "482913", "3.3.3.3", th), (e) => e.status === 429);
  await assert.rejects(loginAdmin("9000000099", "whatever", "4.4.4.4", th), (e) => e.status === 401);
});
