# Kundli accuracy check (31 Dec 2026)

Checked against Swiss Ephemeris 2.10 (pyswisseph), published charts and the
classical (Parashara) rules. Test births: 17 Sep 1950 11:00 IST Vadnagar
(Narendra Modi, as published by PanchangBodh), 15 Aug 1995 10:30 IST Varanasi,
1 Jun 1985 08:00 EDT New York; Sydney and Oslo for the cusp maths.

| Part | Source | Result |
| --- | --- | --- |
| Planets, ascendant, retrograde | VedAstro (Lahiri, mean node) | within 0.1′ of Swiss Ephemeris; Modi's matches PanchangBodh to 0.01° |
| Tithi, yoga, karana | own maths from Sun and Moon (`astroMath.panchangOf`) | match Swiss Ephemeris |
| Sunrise / sunset | VedAstro | Hindu rule (centre of the disc, no refraction); Drik Panchang-style upper-limb times are 3–4 min earlier |
| D1, D3, D4, D9–D60 except D30 | VedAstro | match Parashara |
| D2, D7, D30 | own maths (`astroMath.vargaSign`) | VedAstro used non-classical variants; now Parashara |
| KP cusps | own Placidus, KP ayanamsa (`astroMath.kpCuspLongitudes`) | within 0.3′; the old library was up to 1° off |
| KP lords of planets and ascendant | `kpEngine`, KP ayanamsa (Lahiri − 0.096852°) | |
| Ashtakvarga | `ashtakvargaEngine` | fixed: lagna was always Aries; 2 missing bindus; totals now 337 |
| Vimshottari, Yogini | `dashaEngine` | correct start and balance; now from the birth moment, not server midnight |
| Gana, Nadi, Yoni, Varna, Vashya, Tatva, name letter | lookup table | match standard tables |
| Paya | Moon's house from lagna | fixed: gold and iron were swapped |
| Yunja | by nakshatra | fixed; Purva Revati–Mrigashira, Madhya Ardra–Anuradha, Para Jyeshtha–U. Bhadrapada (sources differ) |
| Shadbala, Bhav Bala | VedAstro | not independently checked |

Tests: `backend/tests/kundliMath.test.js` pins these to the Swiss Ephemeris numbers.
