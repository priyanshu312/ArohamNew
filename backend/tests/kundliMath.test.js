// Kundli maths against independent references: Swiss Ephemeris 2.10 (pyswisseph,
// Lahiri and Krishnamurti ayanamsas, Placidus) and the classical Parashara rules.
// Test births: 17 Sep 1950 11:00 IST Vadnagar (Narendra Modi's published chart),
// 15 Aug 1995 10:30 IST Varanasi, 1 Jun 1985 08:00 EDT New York, plus Sydney
// and Oslo for the southern hemisphere and a high latitude.
// Run: pnpm test   (node --test)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const m = require("../services/kundli/astroMath");
const { calculateKPHouses } = require("../services/kundli/kpCusps");
const { calculateAshtakvarga } = require("../services/kundli/ashtakvargaEngine");

const arcmin = (a, b) => Math.abs(((a - b + 540) % 360) - 180) * 60;

test("Lahiri ayanamsa matches Swiss Ephemeris within 1″ from 1900 to 2050", () => {
  for (const [year, want] of [[1900, 22.460531], [1925, 22.809609], [1950, 23.158725], [1975, 23.50788], [2000, 23.857073], [2026, 24.220304], [2050, 24.555613]]) {
    const got = m.lahiriAyanamsa(m.julianDay(year, 1, 1, 0));
    assert.ok(Math.abs(got - want) * 3600 < 1, `${year}: ${got} vs ${want}`);
    assert.ok(Math.abs(m.kpAyanamsa(m.julianDay(year, 1, 1, 0)) - (want - 0.096852)) * 3600 < 1);
  }
});

// Swiss Ephemeris houses_ex(jd, lat, lon, 'P', SIDEREAL) with SIDM_KRISHNAMURTI.
const KP_REFERENCE = {
  vadnagar: { birth: [1950, 9, 17, 11, 0, 23.7858, 72.639, 330], cusps: [211.348, 240.892, 272.426, 305.499, 337.669, 6.356, 31.348, 60.892, 92.426, 125.499, 157.669, 186.356] },
  varanasi: { birth: [1995, 8, 15, 10, 30, 25.3176, 82.9739, 330], cusps: [184.254, 213.281, 243.705, 275.275, 307.149, 337.366, 4.254, 33.281, 63.705, 95.275, 127.149, 157.366] },
  newYork: { birth: [1985, 6, 1, 8, 0, 40.7128, -74.006, -240], cusps: [81.961, 101.498, 123.789, 151.988, 188.035, 227.562, 261.961, 281.498, 303.789, 331.988, 8.035, 47.562] },
  sydney: { birth: [2001, 3, 10, 13, 15, -33.8688, 151.2093, 660], cusps: [45.159, 77.033, 112.901, 148.373, 178.728, 203.578, 225.159, 257.033, 292.901, 328.373, 358.728, 23.578] },
  oslo: { birth: [1999, 12, 31, 19, 0, 59.9139, 10.7522, 60], cusps: [113.322, 127.704, 147.937, 178.383, 222.754, 264.904, 293.322, 307.704, 327.937, 358.383, 42.754, 84.904] },
};

test("KP cusps (Placidus, KP ayanamsa) match Swiss Ephemeris within 0.5′, with local time converted to UTC", () => {
  for (const [name, { birth, cusps }] of Object.entries(KP_REFERENCE)) {
    const got = calculateKPHouses(...birth);
    assert.equal(got.length, 12);
    got.forEach((c, i) => {
      assert.equal(c.houseNumber, i + 1);
      assert.ok(arcmin(c.degree, cusps[i]) < 0.5, `${name} cusp ${i + 1}: ${c.degree.toFixed(3)} vs ${cusps[i]}`);
    });
  }
  // Vadnagar: ascendant in Vishakha (Jupiter's star), just inside Rahu's sub.
  const asc = calculateKPHouses(...KP_REFERENCE.vadnagar.birth)[0];
  assert.deepEqual([asc.signLord, asc.starLord, asc.subLord], ["Mars", "Jupiter", "Rahu"]);
});

// Vadnagar 1950: Swiss Ephemeris (Lahiri) longitudes, and the sign (0 = Aries)
// each lands in per divisional chart, by an independent implementation of the
// Parashara rules. D2, D7 and D30 are the ones VedAstro gets wrong.
const LON = { Sun: 150.591744, Moon: 218.807932, Mars: 210.929736, Mercury: 150.784701, Jupiter: 306.594812, Venus: 135.687273, Saturn: 149.651389, Ascendant: 211.25097 };
const VARGA_SIGNS = {
  Sun: { 2: 3, 3: 5, 4: 5, 7: 11, 9: 9, 10: 1, 12: 5, 16: 8, 20: 4, 24: 3, 27: 3, 30: 1, 40: 6, 45: 8, 60: 6 },
  Moon: { 2: 3, 3: 7, 4: 10, 7: 3, 9: 5, 10: 5, 12: 10, 16: 8, 20: 1, 24: 10, 27: 4, 30: 5, 40: 5, 45: 5, 60: 0 },
  Mars: { 2: 3, 3: 7, 4: 7, 7: 1, 9: 3, 10: 3, 12: 7, 16: 4, 20: 8, 24: 3, 27: 9, 30: 1, 40: 7, 45: 5, 60: 8 },
  Mercury: { 2: 3, 3: 5, 4: 5, 7: 11, 9: 9, 10: 1, 12: 5, 16: 8, 20: 4, 24: 3, 27: 3, 30: 1, 40: 7, 45: 9, 60: 6 },
  Jupiter: { 2: 4, 3: 10, 4: 10, 7: 11, 9: 7, 10: 0, 12: 0, 16: 7, 20: 0, 24: 9, 27: 11, 30: 10, 40: 8, 45: 1, 60: 11 },
  Venus: { 2: 3, 3: 8, 4: 10, 7: 7, 9: 4, 10: 9, 12: 10, 16: 0, 20: 6, 24: 4, 27: 2, 30: 8, 40: 8, 45: 3, 60: 11 },
  Saturn: { 2: 3, 3: 0, 4: 1, 7: 10, 9: 8, 10: 1, 12: 3, 16: 7, 20: 3, 24: 3, 27: 2, 30: 6, 40: 3, 45: 0, 60: 3 },
  Ascendant: { 2: 3, 3: 7, 4: 7, 7: 1, 9: 3, 10: 3, 12: 7, 16: 4, 20: 8, 24: 4, 27: 10, 30: 1, 40: 7, 45: 5, 60: 9 },
};

test("divisional charts D2–D60 follow the Parashara rules", () => {
  for (const [planet, signs] of Object.entries(VARGA_SIGNS)) {
    for (const [n, want] of Object.entries(signs)) {
      assert.equal(m.vargaSign(Number(n), LON[planet]), want, `${planet} D${n}`);
    }
  }
  // Hora: odd signs Leo then Cancer, even signs Cancer then Leo; Trimshamsha boundaries.
  assert.deepEqual([m.vargaSign(2, 10), m.vargaSign(2, 20), m.vargaSign(2, 40), m.vargaSign(2, 50)], [4, 3, 3, 4]);
  assert.deepEqual([4.9, 5, 10, 18, 25].map((d) => m.vargaSign(30, d)), [0, 10, 8, 2, 6]);
  assert.deepEqual([4.9, 5, 12, 20, 25].map((d) => m.vargaSign(30, 30 + d)), [1, 5, 11, 9, 7]);
});

test("nakshatra, pada and lord in standard spellings", () => {
  assert.deepEqual(m.nakshatraOf(LON.Moon), { index: 16, name: "Anuradha", pada: 2, lord: "Saturn" });
  assert.deepEqual(m.nakshatraOf(LON.Mars), { index: 15, name: "Vishakha", pada: 4, lord: "Jupiter" });
  assert.deepEqual(m.nakshatraOf(354.9275), { index: 26, name: "Revati", pada: 3, lord: "Mercury" });
  assert.equal(m.nakshatraOf(0).name, "Ashwini");
});

test("tithi, yoga and karana at birth match Swiss Ephemeris", () => {
  assert.deepEqual(m.panchangOf(LON.Sun, LON.Moon), { tithi: "Shukla Shashthi", yoga: "Vishkambha", karana: "Taitila" });
  // Varanasi 1995 and New York 1985 (Swiss Ephemeris Sun and Moon).
  assert.deepEqual(m.panchangOf(118.1194, 354.9275), { tithi: "Krishna Panchami", yoga: "Shula", karana: "Taitila" });
  assert.deepEqual(m.panchangOf(47.2817, 204.2206), { tithi: "Shukla Chaturdashi", yoga: "Parigha", karana: "Garaja" });
  assert.equal(m.panchangOf(0, 179.9).tithi, "Shukla Purnima");
  assert.equal(m.panchangOf(0, 359.9).tithi, "Krishna Amavasya");
  assert.equal(m.panchangOf(0, 3).karana, "Kimstughna");
  assert.equal(m.panchangOf(0, 357).karana, "Naga");
});

test("Paya by the Moon's house and Yunja by nakshatra", () => {
  assert.deepEqual([1, 6, 11, 2, 5, 9, 3, 7, 10, 4, 8, 12].map(m.payaOf), [
    "Swarna (Gold)", "Swarna (Gold)", "Swarna (Gold)", "Rajat (Silver)", "Rajat (Silver)", "Rajat (Silver)",
    "Tamra (Copper)", "Tamra (Copper)", "Tamra (Copper)", "Loha (Iron)", "Loha (Iron)", "Loha (Iron)",
  ]);
  assert.deepEqual([26, 0, 4, 5, 16, 17, 25].map(m.yunjaOf), ["Purva", "Purva", "Purva", "Madhya", "Madhya", "Para", "Para"]);
});

test("Ashtakvarga: classical bindu totals (337) and the chart's own lagna", () => {
  const signs = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
  const planets = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"].map((name) => ({ name, sign: signs[Math.floor(LON[name] / 30)] }));
  const { bav, sav } = calculateAshtakvarga(planets, "Scorpio");
  const totals = Object.fromEntries(Object.entries(bav).map(([p, row]) => [p, row.reduce((a, b) => a + b, 0)]));
  assert.deepEqual(totals, { Sun: 48, Moon: 49, Mars: 39, Mercury: 54, Jupiter: 56, Venus: 52, Saturn: 39 });
  assert.equal(sav.reduce((a, b) => a + b, 0), 337);
  // The lagna changes where the bindus fall.
  assert.notDeepEqual(calculateAshtakvarga(planets, "Aries").sav, sav);
});
