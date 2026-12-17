// The admin review desk (/api/admin/desk/onboarding) returns applications with
// Aadhaar, PAN and bank numbers in full, so every route must need an admin
// login. GET /applications/:id and POST /applications used to be open to anyone.
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const express = require("express");

process.env.SUPABASE_URL = process.env.SUPABASE_URL || "http://127.0.0.1:9";
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "test-service-key";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";

let server;
let base;

test.before(async () => {
  const { default: router } = await import(
    path.join(__dirname, "../../admin/server/routes/onboardingRoutes.js")
  );
  const app = express();
  app.use(express.json());
  app.use("/api/admin/desk/onboarding", router);
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api/admin/desk/onboarding`;
});

test.after(() => new Promise((resolve) => server.close(resolve)));

test("reading one application without an admin login is refused", async () => {
  const res = await fetch(`${base}/applications/some-astrologer-id`);
  assert.strictEqual(res.status, 401);
});

test("reading one application with a forged token is refused", async () => {
  const res = await fetch(`${base}/applications/some-astrologer-id`, {
    headers: { Authorization: "Bearer not.a.real-token" },
  });
  assert.strictEqual(res.status, 401);
});

test("listing applications without an admin login is refused", async () => {
  const res = await fetch(`${base}/applications`);
  assert.strictEqual(res.status, 401);
});

test("the desk no longer accepts new applications from anyone", async () => {
  const res = await fetch(`${base}/applications`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: "fake", full_name: "Fake" }),
  });
  assert.strictEqual(res.status, 404);
});
