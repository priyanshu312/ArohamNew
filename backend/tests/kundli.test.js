// Free Kundli: one per account, signed-in only, failing clearly instead of
// guessing, and one Chrome render at a time.
// Run: pnpm test   (node --test)
const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { createFakeSupabase } = require("./helpers/fakeSupabase");
const { createKundliRouter, validateBirth } = require("../routes/kundli");
const { createRenderQueue } = require("../services/kundli/renderQueue");
const reports = require("../services/kundli/reports");
const { fetchChartData, padTime } = require("../services/kundli/chartData");

const fake = createFakeSupabase();
const silent = { log: (...a) => process.env.KDEBUG && console.log(...a), error: (...a) => process.env.KDEBUG && console.log(...a) };

// The test controls what the chart step and the PDF step do.
let chartImpl;
let pdfImpl;
const pass = (req, res, next) => next();
const fakeAuth = (req, res, next) => {
  const user = req.headers["x-test-user"];
  if (!user) return res.status(401).json({ error: "Missing auth token" });
  req.user = { id: user };
  next();
};

let queue;
const app = express();
app.use(express.json());
app.use("/api/kundli", (req, res, next) =>
  createKundliRouter({
    db: fake.client,
    requireAuth: fakeAuth,
    limiter: pass,
    fetchChartData: (b) => chartImpl(b),
    compilePdf: (...a) => pdfImpl(...a),
    queue,
    reports,
    log: silent,
  })(req, res, next));
const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}/api/kundli`;
after(() => server.close());

const BIRTH = { name: "Asha", gender: "Female", location: "Varanasi, India", date: "15/08/1995", time: "10:30" };
const CHART = { chart: { ResolvedExactLocation: {} }, time: "10:30" };

function generate(body = BIRTH, user = "u1") {
  return fetch(`${base}/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(user ? { "x-test-user": user } : {}) },
    body: JSON.stringify(body),
  });
}
const rows = () => fake.state.db.kundli_reports || [];
// The report is marked used after the response has gone out.
const settle = () => new Promise((r) => setTimeout(r, 20));

beforeEach(() => {
  fake.reset({});
  queue = createRenderQueue({ maxWaiting: 3 });
  chartImpl = async () => CHART;
  pdfImpl = async () => Buffer.from("%PDF-1.4 fake");
});

test("not signed in → 401, nothing claimed", async () => {
  const r = await generate(BIRTH, null);
  assert.equal(r.status, 401);
  assert.equal(rows().length, 0);
});

test("bad details → 400 before anything is claimed", async () => {
  for (const bad of [
    { ...BIRTH, date: "45/13/2000" },
    { ...BIRTH, date: "31/02/2000" },
    { ...BIRTH, date: "01/01/1899" },
    { ...BIRTH, date: "01/01/2999" },
    { ...BIRTH, time: "25:99" },
    { ...BIRTH, location: "" },
    { ...BIRTH, location: "x".repeat(121) },
    { ...BIRTH, gender: "Other" },
  ]) {
    const r = await generate(bad);
    assert.equal(r.status, 400, JSON.stringify(bad));
  }
  assert.equal(rows().length, 0);
});

test("first report: the PDF, and the account is marked done", async () => {
  let args;
  pdfImpl = async (...a) => { args = a; return Buffer.from("%PDF-1.4 fake"); };
  const r = await generate();
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("content-type"), "application/pdf");
  assert.match(r.headers.get("content-disposition"), /Kundli-Asha\.pdf/);
  assert.equal(Buffer.from(await r.arrayBuffer()).toString(), "%PDF-1.4 fake");
  assert.deepEqual(args.slice(1), ["10:30", "15/08/1995", "Asha", "", "Female"]);
  await settle();
  assert.equal(rows().length, 1);
  assert.equal(rows()[0].status, "done");
  assert.equal(global.kundaliProfiles?.Asha, undefined, "birth profile is no longer cached");
});

test("second report on the same account → 409 KUNDLI_USED; another account is fine", async () => {
  assert.equal((await generate()).status, 200);
  await settle();
  const again = await generate({ ...BIRTH, name: "Someone else" });
  assert.equal(again.status, 409);
  assert.equal((await again.json()).code, "KUNDLI_USED");
  assert.equal((await generate(BIRTH, "u2")).status, 200);
});

test("status: null, then done", async () => {
  const get = () => fetch(`${base}/status`, { headers: { "x-test-user": "u1" } }).then((r) => r.json());
  assert.deepEqual(await get(), { status: null });
  await generate();
  await settle();
  assert.deepEqual(await get(), { status: "done" });
  assert.equal((await fetch(`${base}/status`)).status, 401);
});

test("two requests at once on one account: one PDF, the other 409 KUNDLI_PENDING", async () => {
  let release;
  chartImpl = () => new Promise((res) => { release = () => res(CHART); });
  const first = generate();
  await new Promise((r) => setTimeout(r, 30));
  const second = await generate();
  assert.equal(second.status, 409);
  assert.equal((await second.json()).code, "KUNDLI_PENDING");
  release();
  assert.equal((await first).status, 200);
});

test("unknown place → 400, and the claim is dropped so they can try again", async () => {
  chartImpl = async () => { throw Object.assign(new Error("We couldn't find that place."), { code: "PLACE_NOT_FOUND" }); };
  const r = await generate();
  assert.equal(r.status, 400);
  assert.equal((await r.json()).code, "PLACE_NOT_FOUND");
  assert.equal(rows().length, 0);
  chartImpl = async () => CHART;
  assert.equal((await generate()).status, 200);
});

test("VedAstro down → 502; Chrome crash → 500; neither uses up the report", async () => {
  chartImpl = async () => { throw Object.assign(new Error("busy"), { code: "CHART_UNAVAILABLE" }); };
  assert.equal((await generate()).status, 502);
  chartImpl = async () => CHART;
  pdfImpl = async () => { throw new Error("Timed out waiting for the WS endpoint"); };
  const r = await generate();
  assert.equal(r.status, 500);
  assert.doesNotMatch(JSON.stringify(await r.json()), /WS endpoint/, "internal errors aren't sent to the browser");
  assert.equal(rows().length, 0);
});

test("queue full → 503 with Retry-After, and that report isn't used up", async () => {
  queue = createRenderQueue({ maxWaiting: 0 });
  let release;
  pdfImpl = () => new Promise((res) => { release = () => res(Buffer.from("%PDF")); });
  const first = generate(BIRTH, "u1");
  await new Promise((r) => setTimeout(r, 30));
  const busy = await generate(BIRTH, "u2");
  assert.equal(busy.status, 503);
  assert.equal(busy.headers.get("retry-after"), "30");
  release();
  assert.equal((await first).status, 200);
  assert.equal(rows().find((r) => r.user_id === "u2"), undefined);
});

test("render queue: one at a time, in order", async () => {
  const q = createRenderQueue({ maxWaiting: 3 });
  let running = 0;
  let maxRunning = 0;
  const order = [];
  const task = (n) => q.run(async () => {
    running++; maxRunning = Math.max(maxRunning, running);
    await new Promise((r) => setTimeout(r, 10));
    order.push(n); running--;
    return n;
  });
  assert.deepEqual(await Promise.all([task(1), task(2), task(3), task(4)]), [1, 2, 3, 4]);
  assert.equal(maxRunning, 1);
  assert.deepEqual(order, [1, 2, 3, 4]);
  await assert.rejects(Promise.all([task(5), task(6), task(7), task(8), task(9)]), { code: "KUNDLI_BUSY" });
});

test("a claim left pending by a crash is taken over after 10 minutes", async () => {
  const old = new Date(Date.now() - reports.STALE_MS - 1000).toISOString();
  fake.reset({ kundli_reports: [{ user_id: "u1", status: "pending", created_at: old }] });
  assert.equal(await reports.reportStatus(fake.client, "u1"), null);
  assert.equal((await generate()).status, 200);
  await settle();
  assert.equal(rows()[0].status, "done");
});

test("the browser leaves before the PDF is sent: the report isn't used up", async () => {
  let release;
  pdfImpl = () => new Promise((res) => { release = () => res(Buffer.from("%PDF")); });
  const ctrl = new AbortController();
  const aborted = fetch(`${base}/generate`, {
    method: "POST", signal: ctrl.signal,
    headers: { "Content-Type": "application/json", "x-test-user": "u1" },
    body: JSON.stringify(BIRTH),
  }).catch(() => "aborted");
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(rows()[0].status, "pending");
  ctrl.abort();
  assert.equal(await aborted, "aborted");
  await settle(); // let the server see the connection close
  release();
  await settle();
  assert.equal(rows().length, 0);
});

test("validateBirth: coordinates from the browser are checked and kept", () => {
  assert.deepEqual(validateBirth({ ...BIRTH, lat: 25.3356, lon: "83.0076" }).birth.coords, { lat: 25.3356, lon: 83.0076 });
  assert.equal(validateBirth(BIRTH).birth.coords, undefined);
  for (const bad of [{ lat: 91, lon: 10 }, { lat: 10, lon: 181 }, { lat: "x", lon: 1 }, { lat: 0, lon: 0 }, { lat: 10 }]) {
    assert.match(validateBirth({ ...BIRTH, ...bad }).error, /coordinates/, JSON.stringify(bad));
  }
});

test("chartData: coordinates from the browser skip the geocoder", async () => {
  const v = fakeServices({ geoDown: true });
  const { chart } = await fetchChartData({ ...BIRTH_V, location: "Varanasi, Uttar Pradesh, India", coords: { lat: 25.33564, lon: 83.00763 } }, { fetchImpl: v.impl });
  assert.deepEqual(chart.ResolvedExactLocation, { Name: "Varanasi, Uttar Pradesh, India", Latitude: "25.3356", Longitude: "83.0076" });
  assert.equal(v.urls.filter((u) => !u.url.includes("/Calculate/")).length, 0);
});

test("validateBirth trims, caps the name and defaults it", () => {
  assert.equal(validateBirth({ ...BIRTH, name: "  " }).birth.name, "Devotee");
  assert.equal(validateBirth({ ...BIRTH, name: "a".repeat(100) }).birth.name.length, 60);
  assert.equal(validateBirth({ ...BIRTH, location: "  Pune " }).birth.location, "Pune");
  assert.equal(padTime("9:05"), "09:05");
});

// --- chartData against a fake geocoder and VedAstro ---

const MOON = { PlanetRasiD1Sign: { Name: "Pisces" }, PlanetLordOfZodiacSign: { Name: "Jupiter" }, PlanetNirayanaLongitude: { TotalDegrees: "354.9275" } };
const PANCHANG = {
  PanchangaTable: {
    Tithi: { Name: "Panchimi", Paksha: "Krishna" }, Nakshatra: "Revathi - 3", Yoga: { Name: "Soola" }, Karana: "Taitula",
    Sunrise: { StdTime: "05:35 15/08/1995 +05:30" }, Sunset: { StdTime: "18:29 15/08/1995 +05:30" },
  },
};
const VARANASI = { features: [{ geometry: { coordinates: [83.0076, 25.3356] }, properties: { name: "Varanasi", state: "Uttar Pradesh", country: "India", osm_value: "city" } }] };

const NOMINATIM_JHUNJHUNU = [
  { lat: "28.0798944", lon: "75.5424211", name: "Jhunjhunu", addresstype: "state_district", address: { state: "Rajasthan", country: "India" } },
  { lat: "28.1287995", lon: "75.3992581", name: "Jhunjhunu", addresstype: "city", address: { state: "Rajasthan", country: "India" } },
];

function fakeServices({ geo = VARANASI, nominatim = [], planets = [{ Sun: {} }, { Moon: MOON }], houses = [{ House1: { HouseRasiSign: { Name: "Libra" } } }], panchang = PANCHANG, down = false, geoDown = false, photonDown = false }) {
  const urls = [];
  const impl = async (url, opts = {}) => {
    urls.push({ url, headers: opts.headers || {} });
    const isPhoton = url.includes("photon");
    const isNominatim = url.includes("nominatim");
    const isGeo = isPhoton || isNominatim;
    if (isPhoton && (photonDown || geoDown)) throw new TypeError("fetch failed");
    if ((isNominatim && geoDown) || (!isGeo && down)) return { ok: false, json: async () => ({}) };
    let body = {};
    if (isPhoton) body = geo;
    else if (isNominatim) body = nominatim;
    else if (url.includes("AllPlanetData/PlanetName/All/")) body = { Status: "Pass", Payload: { AllPlanetData: planets } };
    else if (url.includes("AllHouseData")) body = { Status: "Pass", Payload: { AllHouseData: houses } };
    else if (url.includes("PanchangaTable")) body = { Status: "Pass", Payload: panchang };
    return { ok: true, json: async () => body };
  };
  return { impl, urls };
}
const BIRTH_V = { location: "Varanasi", date: "15/08/1995", time: "9:05" };

test("chartData: 3 VedAstro calls with coordinates, the local offset and a padded time", async () => {
  const v = fakeServices({});
  const out = await fetchChartData(BIRTH_V, { fetchImpl: v.impl, apiKey: "" });
  assert.equal(out.time, "09:05");
  assert.deepEqual(out.chart.ResolvedExactLocation, { Name: "Varanasi, Uttar Pradesh, India", Latitude: "25.3356", Longitude: "83.0076" });
  const chartCalls = v.urls.filter((u) => !u.url.includes("photon") && !u.url.includes("nominatim"));
  assert.equal(chartCalls.length, 3);
  for (const c of chartCalls) {
    assert.ok(c.url.startsWith("https://vedastro.zaishi.net/api/Calculate/"), c.url);
    assert.ok(c.url.endsWith("/Location/25.3356,83.0076/Time/09:05/15/08/1995/+05:30/Ayanamsa/LAHIRI"), c.url);
    assert.equal(c.headers["x-api-key"], undefined);
  }
});

test("chartData: the API key goes in the x-api-key header when set", async () => {
  const v = fakeServices({});
  await fetchChartData(BIRTH_V, { fetchImpl: v.impl, apiKey: "k123" });
  assert.ok(v.urls.filter((u) => u.url.includes("/Calculate/")).every((u) => u.headers["x-api-key"] === "k123"));
});

test("chartData: Panchang and Avakhada, with the nakshatra from the Moon's longitude", async () => {
  const { chart } = await fetchChartData(BIRTH_V, { fetchImpl: fakeServices({}).impl });
  assert.deepEqual(
    { Tithi: chart.Panchang.Tithi, Yoga: chart.Panchang.Yoga, Karana: chart.Panchang.Karana, Sunrise: chart.Panchang.Sunrise, Sunset: chart.Panchang.Sunset, MoonNakshatra: chart.Panchang.MoonNakshatra },
    { Tithi: "Krishna Panchimi", Yoga: "Soola", Karana: "Taitula", Sunrise: "05:35", Sunset: "18:29", MoonNakshatra: "Revati (Pada 3)" });
  // VedAstro says "Revathi"; the lookup table says "Revati". The longitude decides.
  assert.deepEqual(chart.Panchang.Avakhada, {
    // Moon in the 6th from a Libra lagna: gold.
    Nakshatra: "Revati", Charan: 3, NameAlphabet: "Cha", Sign: "Pisces", SignLord: "Jupiter", Paya: "Swarna (Gold)",
    Yunja: "Purva", Gan: "Dev", Nadi: "Antya", Yoni: "Gaja", Varna: "Brahmin", Vashya: "Jalchar (Water)", Tatva: "Water",
  });
  assert.equal(chart.UtcOffset, "+05:30");
});

test("chartData: tithi, yoga and karana from the Sun and Moon, in standard spellings", async () => {
  const planets = [{ Sun: { PlanetNirayanaLongitude: { TotalDegrees: "118.1194" } } }, { Moon: MOON }];
  const { chart } = await fetchChartData(BIRTH_V, { fetchImpl: fakeServices({ planets }).impl });
  // VedAstro's own names would be "Krishna Panchimi", "Soola", "Taitula".
  assert.deepEqual([chart.Panchang.Tithi, chart.Panchang.Yoga, chart.Panchang.Karana], ["Krishna Panchami", "Shula", "Taitila"]);
});

test("chartData: no Panchang still makes a chart, with Unknown in those rows", async () => {
  const { chart } = await fetchChartData(BIRTH_V, { fetchImpl: fakeServices({ panchang: "Free tier rate limit exceeded" }).impl });
  assert.equal(chart.Panchang.Tithi, "Unknown");
  assert.equal(chart.Panchang.MoonNakshatra, "Revati (Pada 3)");
});

test("chartData: the geocoder prefers a town over a same-named area", async () => {
  const geo = { features: [
    { geometry: { coordinates: [1, 2] }, properties: { name: "Pune", osm_value: "administrative", country: "India" } },
    { geometry: { coordinates: [73.8545, 18.5214] }, properties: { name: "Pune", state: "Maharashtra", country: "India", osm_value: "city" } },
  ] };
  const { chart } = await fetchChartData({ ...BIRTH_V, location: "Pune" }, { fetchImpl: fakeServices({ geo }).impl });
  assert.equal(chart.ResolvedExactLocation.Latitude, "18.5214");
});

test("chartData: Photon unreachable → Nominatim, with its User-Agent, preferring the town", async () => {
  const v = fakeServices({ photonDown: true, nominatim: NOMINATIM_JHUNJHUNU });
  const { chart } = await fetchChartData({ ...BIRTH_V, location: "Jhunjhunu" }, { fetchImpl: v.impl });
  assert.deepEqual(chart.ResolvedExactLocation, { Name: "Jhunjhunu, Rajasthan, India", Latitude: "28.1288", Longitude: "75.3993" });
  const nom = v.urls.find((u) => u.url.includes("nominatim"));
  assert.match(nom.headers["User-Agent"], /IshavyaKundli/);
});

test("chartData: Photon unreachable and Nominatim finds nothing → PLACE_NOT_FOUND", async () => {
  await assert.rejects(fetchChartData(BIRTH_V, { fetchImpl: fakeServices({ photonDown: true, nominatim: [] }).impl }), { code: "PLACE_NOT_FOUND" });
});

test("chartData: an unknown place is PLACE_NOT_FOUND, not Delhi", async () => {
  for (const geo of [{ features: [] }, {}, { features: [{ properties: {} }] }]) {
    const v = fakeServices({ geo });
    await assert.rejects(fetchChartData({ ...BIRTH_V, location: "Nowhere" }, { fetchImpl: v.impl }), { code: "PLACE_NOT_FOUND" });
    assert.equal(v.urls.length, 1, "no chart calls after the place lookup fails");
  }
});

test("chartData: geocoder or VedAstro down, or no planet data (e.g. rate limited), is CHART_UNAVAILABLE", async () => {
  await assert.rejects(fetchChartData(BIRTH_V, { fetchImpl: fakeServices({ geoDown: true }).impl }), { code: "CHART_UNAVAILABLE" });
  await assert.rejects(fetchChartData(BIRTH_V, { fetchImpl: fakeServices({ down: true }).impl }), { code: "CHART_UNAVAILABLE" });
  await assert.rejects(fetchChartData(BIRTH_V, { fetchImpl: fakeServices({ planets: [] }).impl }), { code: "CHART_UNAVAILABLE" });
});
