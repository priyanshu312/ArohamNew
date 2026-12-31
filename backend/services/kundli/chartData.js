// Birth details → the chart data the PDF template needs.
//
//   1. Place → coordinates: Photon (photon.komoot.io), then Nominatim
//      (nominatim.openstreetmap.org) if Photon can't be reached; both are free
//      OpenStreetMap geocoders. VedAstro dropped its own place lookup, and
//      Render's servers couldn't reach Photon on launch day.
//   2. Chart: the VedAstro API (vedastro.zaishi.net; api.vedastro.org no
//      longer exists). 3 calls per report: planets, houses, Panchang. Free
//      tier: 20 calls a minute, so about 6 reports a minute. Set
//      VEDASTRO_API_KEY (vedastro.org/Account.html, $1/month) for 300 a minute.
//
// It fails instead of guessing: an unknown place used to fall back to Delhi's
// coordinates (a wrong chart, silently), and a failed VedAstro call used to
// produce a PDF with empty tables.
const geoTz = require("geo-tz");
const moment = require("moment-timezone");
const avakhadaLookup = require("./avakhada_lookup.json");
const { getAvakhadaDetails } = require("./avakhadaEngine");
const { panchangOf, payaOf, yunjaOf } = require("./astroMath");

const VEDASTRO_BASE = (process.env.VEDASTRO_API_BASE || "https://vedastro.zaishi.net/api").replace(/\/+$/, "");
const PHOTON_URL = process.env.KUNDLI_GEOCODER_URL || "https://photon.komoot.io/api/";
const NOMINATIM_URL = process.env.KUNDLI_NOMINATIM_URL || "https://nominatim.openstreetmap.org/search";
// Nominatim's usage policy asks every app to name itself and give a contact.
const NOMINATIM_AGENT = process.env.KUNDLI_NOMINATIM_USER_AGENT || "IshavyaKundli/1.0 (+https://ishavya.com; support@ishavya.com)";
const CALL_TIMEOUT_MS = 20000;

const ZODIAC_SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
// The lookup's nakshatras, in order from Ashwini. VedAstro spells some
// differently ("Revathi", "Chitta"), so the nakshatra is found from the Moon's
// longitude, not by name.
const NAKSHATRAS = Object.keys(avakhadaLookup.Nakshatra);
const NAK_SPAN = 360 / 27;

class ChartError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
const placeNotFound = () => new ChartError("PLACE_NOT_FOUND", "We couldn't find that place. Try the nearest city, e.g. 'Varanasi, India'.");
const chartUnavailable = () => new ChartError("CHART_UNAVAILABLE", "The chart service is busy. Please try again in a minute.");

/** "9:05" → "09:05". The route has already checked it's a valid 24-hour time. */
function padTime(time) {
  const [h, m] = String(time).split(":");
  return `${h.padStart(2, "0")}:${m}`;
}

/** Which service and method a URL is, for logs. Never the birth details. */
function labelFor(url) {
  const m = /\/Calculate\/([A-Za-z]+)/.exec(url);
  if (m) return `VedAstro ${m[1]}`;
  return url.includes("nominatim") ? "geocoder Nominatim" : "geocoder Photon";
}

async function getJson(fetchImpl, url, headers = {}) {
  let res;
  try {
    res = await fetchImpl(url, { headers, signal: AbortSignal.timeout(CALL_TIMEOUT_MS) });
  } catch (e) {
    // fetch() hides the network reason (DNS, refused, TLS, timeout) in e.cause.
    const cause = e?.cause ? ` (${e.cause.code || e.cause.name || ""} ${e.cause.message || ""})` : "";
    console.error(`[Kundli] ${labelFor(url)} unreachable: ${e.name}: ${e.message}${cause}`);
    throw chartUnavailable();
  }
  if (!res.ok) {
    const body = typeof res.text === "function" ? await res.text().catch(() => "") : "";
    console.error(`[Kundli] ${labelFor(url)} HTTP ${res.status}: ${body.slice(0, 200).replace(/\s+/g, " ")}`);
    throw chartUnavailable();
  }
  return res.json();
}

// Settlements first, then districts and other areas, then anything else.
const PLACE_RANK = { city: 0, town: 0, village: 1, hamlet: 2, suburb: 2, county: 3, district: 3, state_district: 3, administrative: 3 };

/** Photon's answer → [{ lat, lon, kind, name, state, country }]. */
async function photonPlaces(fetchImpl, location) {
  const data = await getJson(fetchImpl, `${PHOTON_URL}?q=${encodeURIComponent(location)}&limit=5&lang=en`);
  return (data?.features || []).filter((f) => Array.isArray(f?.geometry?.coordinates)).map((f) => {
    const p = f.properties || {};
    return { lon: Number(f.geometry.coordinates[0]), lat: Number(f.geometry.coordinates[1]), kind: p.osm_value || p.type, name: p.name, state: p.state, country: p.country };
  });
}

/** Nominatim's answer, in the same shape. */
async function nominatimPlaces(fetchImpl, location) {
  const url = `${NOMINATIM_URL}?q=${encodeURIComponent(location)}&format=jsonv2&limit=5&accept-language=en&addressdetails=1`;
  const data = await getJson(fetchImpl, url, { "User-Agent": NOMINATIM_AGENT });
  return (Array.isArray(data) ? data : []).map((r) => ({
    lat: Number(r.lat), lon: Number(r.lon), kind: r.addresstype || r.type, name: r.name, state: r.address?.state, country: r.address?.country,
  }));
}

/** Coordinates for a place name. Unknown place → PLACE_NOT_FOUND; every geocoder down → CHART_UNAVAILABLE. */
async function findPlace(fetchImpl, location) {
  let places = null;
  for (const provider of [photonPlaces, nominatimPlaces]) {
    try {
      places = await provider(fetchImpl, location);
      break;
    } catch {
      // Logged in getJson; try the next one.
    }
  }
  if (!places) throw chartUnavailable();
  places = places.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon));
  if (!places.length) throw placeNotFound();
  const rank = (p) => PLACE_RANK[p.kind] ?? 4;
  // Stable: among equal ranks, keep the geocoder's order (its best match first).
  const best = places.map((p, i) => ({ p, i })).sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i)[0].p;
  const name = [...new Set([best.name, best.state, best.country].filter(Boolean))].join(", ") || location;
  return { Name: name, Latitude: best.lat.toFixed(4), Longitude: best.lon.toFixed(4) };
}

/** The UTC offset ("+05:30") at that place on that date, so births abroad and
 *  old Indian dates get the right one. Falls back to India's. */
function offsetFor(place, date, time) {
  try {
    const tzName = geoTz.find(parseFloat(place.Latitude), parseFloat(place.Longitude))[0];
    if (!tzName) return "+05:30";
    const [day, month, year] = date.split("/");
    return moment.tz(`${year}-${month}-${day} ${time}`, "YYYY-MM-DD HH:mm", tzName).format("Z");
  } catch (e) {
    console.error("[Kundli] Timezone detection error:", e.message);
    return "+05:30";
  }
}

/** "PurvaPhalguni" → "Purva Phalguni". */
const spaced = (name) => name.replace(/([a-z])([A-Z])/g, "$1 $2");

/** "05:35 15/08/1995 +05:30" → "05:35". */
const clockOf = (t) => (typeof t?.StdTime === "string" ? t.StdTime.split(" ")[0] : null);

function avakhadaFor(planets, houses) {
  const moon = planets.find((p) => p && p.Moon)?.Moon || {};
  const moonLongitude = parseFloat(moon.PlanetNirayanaLongitude?.TotalDegrees);
  const moonSign = moon.PlanetRasiD1Sign?.Name || "Unknown";
  const signLord = moon.PlanetLordOfZodiacSign?.Name || "Unknown";

  let nakKey = null;
  let charan = 1;
  if (Number.isFinite(moonLongitude)) {
    const lon = ((moonLongitude % 360) + 360) % 360;
    nakKey = NAKSHATRAS[Math.floor(lon / NAK_SPAN) % 27];
    charan = Math.floor((lon % NAK_SPAN) / (NAK_SPAN / 4)) + 1;
  }

  // Paya: the Moon's house counted from the ascendant.
  let paya = "Unknown";
  const lagnaSign = houses.find((h) => h && h.House1)?.House1?.HouseRasiSign?.Name;
  const lagnaIndex = ZODIAC_SIGNS.indexOf(lagnaSign);
  const moonIndex = ZODIAC_SIGNS.indexOf(moonSign);
  if (lagnaIndex !== -1 && moonIndex !== -1) {
    // (Gold and iron used to be swapped.)
    paya = payaOf(((moonIndex - lagnaIndex + 12) % 12) + 1);
  }

  const nakProps = (nakKey && avakhadaLookup.Nakshatra[nakKey]) || {};
  const rashiProps = avakhadaLookup.Rashi[moonSign] || {};
  const nakshatra = nakKey ? spaced(nakKey) : "Unknown";

  return {
    nakshatra,
    charan,
    avakhada: {
      Nakshatra: nakshatra,
      Charan: charan,
      NameAlphabet: nakProps.Syllables?.[charan - 1] || "Unknown",
      Sign: moonSign,
      SignLord: signLord,
      Paya: paya,
      Yunja: nakKey ? yunjaOf(NAKSHATRAS.indexOf(nakKey)) : "Unknown",
      Gan: nakProps.Gan || "Unknown",
      Nadi: nakProps.Nadi || "Unknown",
      Yoni: nakProps.Yoni || "Unknown",
      Varna: rashiProps.Varna || "Unknown",
      // Not in the lookup table; by sign and pada.
      Vashya: Number.isFinite(moonLongitude) ? getAvakhadaDetails(((moonLongitude % 360) + 360) % 360).Vashya : "Unknown",
      Tatva: rashiProps.Tatva || "Unknown",
    },
  };
}

/**
 * @param {{ location: string, date: string, time: string, coords?: { lat: number, lon: number } }} birth  date DD/MM/YYYY, time H:MM or HH:MM (24h), all already validated
 * @param {{ fetchImpl?: typeof fetch, apiKey?: string }} [deps]
 */
async function fetchChartData({ location, date, time, coords }, { fetchImpl = fetch, apiKey = process.env.VEDASTRO_API_KEY } = {}) {
  const hhmm = padTime(time);
  // Coordinates from the browser (the place the person picked) skip the lookup.
  const place = coords
    ? { Name: location, Latitude: coords.lat.toFixed(4), Longitude: coords.lon.toFixed(4) }
    : await findPlace(fetchImpl, location);
  const offset = offsetFor(place, date, hhmm);
  const params = `Location/${place.Latitude},${place.Longitude}/Time/${hhmm}/${date}/${offset}/Ayanamsa/LAHIRI`;
  const headers = apiKey ? { "x-api-key": apiKey } : {};
  const call = (method) => getJson(fetchImpl, `${VEDASTRO_BASE}/Calculate/${method}/${params}`, headers).catch(() => ({}));

  const [planetRes, houseRes, panchangRes] = await Promise.all([
    call("AllPlanetData/PlanetName/All"),
    call("AllHouseData/HouseName/All"),
    call("PanchangaTable"),
  ]);

  // Only the planets and houses are essential; the Panchang shows "Unknown"
  // if it's missing. (A rate-limited call comes back as Status "Fail".)
  const planets = planetRes?.Payload?.AllPlanetData;
  const houses = houseRes?.Payload?.AllHouseData;
  if (!Array.isArray(planets) || !planets.length || !Array.isArray(houses) || !houses.length) {
    for (const [name, r] of [["AllPlanetData", planetRes], ["AllHouseData", houseRes]]) {
      if (r?.Status !== "Pass") console.error(`[Kundli] VedAstro ${name} ${r?.Status || "no answer"}: ${String(typeof r?.Payload === "string" ? r.Payload : "").slice(0, 200).replace(/\s+/g, " ")}`);
    }
    throw chartUnavailable();
  }

  const p = panchangRes?.Payload?.PanchangaTable || {};
  const { nakshatra, charan, avakhada } = avakhadaFor(planets, houses);
  // Tithi, yoga and karana from the Sun and Moon, in standard spellings
  // (VedAstro's agree, but read "Panchimi", "Soola", "Garija"); VedAstro's are
  // the fallback.
  const lonOf = (name) => parseFloat(planets.find((x) => x && x[name])?.[name]?.PlanetNirayanaLongitude?.TotalDegrees);
  const own = Number.isFinite(lonOf("Sun")) && Number.isFinite(lonOf("Moon")) ? panchangOf(lonOf("Sun"), lonOf("Moon")) : null;
  const tithi = own?.tithi || (p.Tithi?.Name ? [p.Tithi.Paksha, p.Tithi.Name].filter(Boolean).join(" ") : null);

  return {
    time: hhmm,
    chart: {
      ResolvedExactLocation: place,
      // The birth place's UTC offset at the birth time, e.g. "+05:30".
      UtcOffset: offset,
      Panchang: {
        Tithi: tithi || "Unknown",
        Yoga: own?.yoga || p.Yoga?.Name || (typeof p.Yoga === "string" ? p.Yoga : null) || "Unknown",
        Karana: own?.karana || (typeof p.Karana === "string" ? p.Karana : p.Karana?.Name) || "Unknown",
        Sunrise: clockOf(p.Sunrise) || "Unknown",
        Sunset: clockOf(p.Sunset) || "Unknown",
        MoonNakshatra: nakshatra === "Unknown" ? nakshatra : `${nakshatra} (Pada ${charan})`,
        Avakhada: avakhada,
      },
      ChartData: { AllPlanetData: planets, AllHouseData: houses },
    },
  };
}

module.exports = { fetchChartData, ChartError, padTime, findPlace };
