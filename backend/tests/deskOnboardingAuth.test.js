// Every admin API route must need an admin login. The review desk returns
// astrologer applications with Aadhaar, PAN and bank numbers in full, and
// GET /applications/:id plus POST /applications used to be open to anyone.
//
// CI installs only the backend's packages, so the admin routers (which import
// express from admin/) can't be loaded here. This reads their source instead:
// each route line must carry requireAdminAuth or requireSuperAdmin, except the
// few login routes that by nature run before anyone is signed in.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const ROUTES_DIR = path.join(__dirname, "../../admin/server/routes");
const ROUTE_LINE = /router\.(get|post|put|patch|delete)\(\s*["'`]([^"'`]+)["'`]/;

// Routes that must stay reachable without an admin session.
const PUBLIC = new Set([
  "authRoutes.js POST /send-otp",
  "authRoutes.js POST /verify-otp",
  "authRoutes.js POST /login",
  "authRoutes.js POST /register", // needs the server's invite code and an OTP
]);

function routesIn(file) {
  const src = fs.readFileSync(path.join(ROUTES_DIR, file), "utf8");
  return src.split("\n").flatMap((line) => {
    const m = line.match(ROUTE_LINE);
    if (!m) return [];
    return [{
      key: `${file} ${m[1].toUpperCase()} ${m[2]}`,
      guarded: /requireAdminAuth|requireSuperAdmin/.test(line),
    }];
  });
}

const files = fs.readdirSync(ROUTES_DIR).filter((f) => f.endsWith(".js"));
const all = files.flatMap(routesIn);

test("the admin route files were found and parsed", () => {
  assert.ok(files.includes("onboardingRoutes.js"));
  assert.ok(all.length > 15, `only ${all.length} routes found`);
});

test("every admin route except the login ones needs an admin login", () => {
  const open = all.filter((r) => !r.guarded && !PUBLIC.has(r.key)).map((r) => r.key);
  assert.deepStrictEqual(open, []);
});

test("reading one astrologer application needs an admin login", () => {
  const r = all.find((x) => x.key === "onboardingRoutes.js GET /applications/:id");
  assert.ok(r, "route missing");
  assert.ok(r.guarded);
});

test("the review desk no longer accepts new applications", () => {
  assert.ok(!all.some((x) => x.key === "onboardingRoutes.js POST /applications"));
});
