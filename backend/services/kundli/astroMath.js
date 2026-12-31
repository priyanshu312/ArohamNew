// Classical Vedic maths the report does itself instead of taking from VedAstro
// or a library, each checked against Swiss Ephemeris (see tests/kundliMath.test.js):
//
// - Placidus house cusps for the KP table: the circular-natal-horoscope-js
//   library put the in-between cusps up to 1° off and its sidereal conversion
//   was inconsistent, which changed cusp sub lords.
// - D2 Hora, D7 Saptamsha and D30 Trimshamsha: VedAstro uses non-classical
//   variants; these follow Parashara, as the popular Indian apps do.
// - Nakshatra, tithi, yoga and karana names, from the longitudes, in standard
//   spellings (VedAstro writes "Vishhaka", "Pubba", "Panchimi", "Garija").

const DEG = Math.PI / 180;
const norm = (x) => ((x % 360) + 360) % 360;

/** Julian day (UT) for a Gregorian date and a UT hour (may be fractional or negative). */
function julianDay(year, month, day, hourUT) {
  let y = year;
  let m = month;
  if (m <= 2) { y -= 1; m += 12; }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5 + hourUT / 24;
}

/** Julian day (UT) of a local birth time, the offset in minutes east of UTC (IST = 330). */
function birthJulianDay(year, month, day, hour, minute, offsetMinutes) {
  return julianDay(year, month, day, hour + minute / 60 - offsetMinutes / 60);
}

/**
 * Lahiri (Chitrapaksha) ayanamsa in degrees: a quadratic fitted to Swiss
 * Ephemeris' SIDM_LAHIRI, within 0.0001° from 1900 to 2050.
 */
function lahiriAyanamsa(jd) {
  const t = (jd - 2451545.0) / 36525;
  return 23.857073 + 1.396901 * t + 0.000359 * t * t;
}

/** The KP (Krishnamurti) ayanamsa is Lahiri less a fixed 0.096852° (Swiss Ephemeris SIDM_KRISHNAMURTI). */
const KP_FROM_LAHIRI = 0.096852;
const kpAyanamsa = (jd) => lahiriAyanamsa(jd) - KP_FROM_LAHIRI;

/** Placidus cusps, tropical, houses 1–12. */
function placidusCusps(jd, latitude, longitude) {
  const t = (jd - 2451545.0) / 36525;
  // Mean sidereal time and obliquity (IAU), plus the main nutation term, which
  // Swiss Ephemeris includes; it moves the cusps by up to 0.3′.
  const omega = (125.04452 - 1934.136261 * t) * DEG;
  const dPsi = (-17.2 * Math.sin(omega)) / 3600;
  const dEps = (9.2 * Math.cos(omega)) / 3600;
  const eps = (23.439291111 - 0.0130041667 * t - 1.6667e-7 * t * t + 5.0277e-7 * t * t * t + dEps) * DEG;
  const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * t * t - (t * t * t) / 38710000;
  const ramc = norm(gmst + dPsi * Math.cos(eps) + longitude);
  const phi = latitude * DEG;

  // The ecliptic point with a given right ascension.
  const eclipticAt = (ra) => norm(Math.atan2(Math.sin(ra * DEG), Math.cos(ra * DEG) * Math.cos(eps)) / DEG);
  const mc = eclipticAt(ramc);
  const asc = norm(Math.atan2(Math.cos(ramc * DEG), -(Math.sin(ramc * DEG) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps))) / DEG);
  // Placidus: the cusp is the point that has covered a fixed part of its
  // semi-arc, so solve by iteration. Near the poles, where a point never
  // rises or sets, the arc is clamped.
  const semiArc = (lambda) => {
    const dec = Math.asin(Math.sin(eps) * Math.sin(lambda * DEG));
    const x = Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(dec)));
    return Math.acos(x) / DEG;
  };
  const solve = (raOf) => {
    let ra = raOf(90);
    for (let i = 0; i < 50; i++) {
      const next = raOf(semiArc(eclipticAt(ra)));
      if (Math.abs(norm(next - ra + 180) - 180) < 1e-9) { ra = next; break; }
      ra = next;
    }
    return eclipticAt(ra);
  };
  const c11 = solve((sa) => ramc + sa / 3);
  const c12 = solve((sa) => ramc + (2 * sa) / 3);
  const c2 = solve((sa) => ramc + 180 - (2 * (180 - sa)) / 3);
  const c3 = solve((sa) => ramc + 180 - (180 - sa) / 3);
  const opp = (x) => norm(x + 180);
  return [asc, c2, c3, opp(mc), opp(c11), opp(c12), opp(asc), opp(c2), opp(c3), mc, c11, c12];
}

/** KP cusps: Placidus in the KP ayanamsa, houses 1–12, degrees 0–360. */
function kpCuspLongitudes(jd, latitude, longitude) {
  const ayan = kpAyanamsa(jd);
  return placidusCusps(jd, latitude, longitude).map((c) => norm(c - ayan));
}

// --- Divisional charts (Parashara) ---

const isOdd = (s) => s % 2 === 0; // Aries (0) is an odd sign
const isMovable = (s) => s % 3 === 0;
const isFixed = (s) => s % 3 === 1;

/** The sign (0 = Aries) a sidereal longitude falls in, in divisional chart Dn. */
function vargaSign(n, longitude) {
  const L = norm(longitude);
  const s = Math.floor(L / 30);
  const d = L % 30;
  const startBy = (movable, fixed, dual) => (isMovable(s) ? movable : isFixed(s) ? fixed : dual);
  switch (n) {
    case 1: return s;
    case 2: return (d < 15) === isOdd(s) ? 4 : 3; // odd: Sun (Leo) then Moon (Cancer); even: the reverse
    case 3: return (s + 4 * Math.floor(d / 10)) % 12;
    case 4: return (s + 3 * Math.floor(d / 7.5)) % 12;
    case 7: return ((isOdd(s) ? s : s + 6) + Math.floor(d / (30 / 7))) % 12;
    case 9: return Math.floor(L / (10 / 3)) % 12;
    case 10: return ((isOdd(s) ? s : s + 8) + Math.floor(d / 3)) % 12;
    case 12: return (s + Math.floor(d / 2.5)) % 12;
    case 16: return (startBy(0, 4, 8) + Math.floor(d / 1.875)) % 12;
    case 20: return (startBy(0, 8, 4) + Math.floor(d / 1.5)) % 12;
    case 24: return ((isOdd(s) ? 4 : 3) + Math.floor(d / 1.25)) % 12;
    case 27: return Math.floor(L / (30 / 27)) % 12;
    case 30:
      // Odd: Mars 5°, Saturn 5°, Jupiter 8°, Mercury 7°, Venus 5° (Aries, Aquarius, Sagittarius, Gemini, Libra).
      // Even: Venus 5°, Mercury 7°, Jupiter 8°, Saturn 5°, Mars 5° (Taurus, Virgo, Pisces, Capricorn, Scorpio).
      if (isOdd(s)) return d < 5 ? 0 : d < 10 ? 10 : d < 18 ? 8 : d < 25 ? 2 : 6;
      return d < 5 ? 1 : d < 12 ? 5 : d < 20 ? 11 : d < 25 ? 9 : 7;
    case 40: return ((isOdd(s) ? 0 : 6) + Math.floor(d / 0.75)) % 12;
    case 45: return (startBy(0, 4, 8) + Math.floor(d / (2 / 3))) % 12;
    case 60: return (s + Math.floor(d * 2)) % 12;
    default: throw new Error(`No rule for D${n}`);
  }
}

// --- Names ---

const NAKSHATRA_NAMES = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
  "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];
const DASHA_LORDS = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
const NAK_SPAN = 360 / 27;

/** Nakshatra (0 = Ashwini), its name, pada (1–4) and lord. */
function nakshatraOf(longitude) {
  const L = norm(longitude);
  const index = Math.floor(L / NAK_SPAN) % 27;
  return { index, name: NAKSHATRA_NAMES[index], pada: Math.floor((L % NAK_SPAN) / (NAK_SPAN / 4)) + 1, lord: DASHA_LORDS[index % 9] };
}

const TITHI_NAMES = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi"];
const YOGA_NAMES = [
  "Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda", "Sukarma", "Dhriti", "Shula", "Ganda", "Vriddhi", "Dhruva", "Vyaghata", "Harshana",
  "Vajra", "Siddhi", "Vyatipata", "Variyan", "Parigha", "Shiva", "Siddha", "Sadhya", "Shubha", "Shukla", "Brahma", "Indra", "Vaidhriti",
];
const MOVABLE_KARANAS = ["Bava", "Balava", "Kaulava", "Taitila", "Garaja", "Vanija", "Vishti"];

/** Tithi, yoga and karana at the moment of birth, from the sidereal Sun and Moon. */
function panchangOf(sunLongitude, moonLongitude) {
  const elong = norm(moonLongitude - sunLongitude);
  const t = Math.floor(elong / 12); // 0–29
  const paksha = t < 15 ? "Shukla" : "Krishna";
  const tithi = t === 14 ? "Shukla Purnima" : t === 29 ? "Krishna Amavasya" : `${paksha} ${TITHI_NAMES[t % 15]}`;
  const yoga = YOGA_NAMES[Math.floor(norm(sunLongitude + moonLongitude) / NAK_SPAN) % 27];
  const k = Math.floor(elong / 6); // 0–59 half-tithis
  const karana = k === 0 ? "Kimstughna" : k >= 57 ? ["Shakuni", "Chatushpada", "Naga"][k - 57] : MOVABLE_KARANAS[(k - 1) % 7];
  return { tithi, yoga, karana };
}

/** Paya by the Moon's house from the ascendant: 1, 6, 11 gold; 2, 5, 9 silver; 3, 7, 10 copper; 4, 8, 12 iron. */
function payaOf(moonHouse) {
  if ([1, 6, 11].includes(moonHouse)) return "Swarna (Gold)";
  if ([2, 5, 9].includes(moonHouse)) return "Rajat (Silver)";
  if ([3, 7, 10].includes(moonHouse)) return "Tamra (Copper)";
  return "Loha (Iron)";
}

/** Yunja by nakshatra: Purva Revati–Mrigashira, Madhya Ardra–Anuradha, Para Jyeshtha–Uttara Bhadrapada. */
function yunjaOf(nakIndex) {
  if (nakIndex === 26 || nakIndex <= 4) return "Purva";
  if (nakIndex <= 16) return "Madhya";
  return "Para";
}

module.exports = {
  julianDay, birthJulianDay, lahiriAyanamsa, kpAyanamsa, KP_FROM_LAHIRI, placidusCusps, kpCuspLongitudes,
  vargaSign, nakshatraOf, panchangOf, payaOf, yunjaOf, NAKSHATRA_NAMES,
};
