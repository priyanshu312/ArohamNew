"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateKPHouses = calculateKPHouses;
// KP cusps: Placidus in the KP ayanamsa (see astroMath.js), with each cusp's
// sign, star and sub lords.
const kpEngine_1 = require("./kpEngine");
const astroMath_1 = require("./astroMath");
/** Local birth date and time, the offset in minutes east of UTC (IST = 330). */
function calculateKPHouses(year, month, date, hour, minute, latitude, longitude, offsetMinutes) {
    const jd = (0, astroMath_1.birthJulianDay)(year, month, date, hour, minute, offsetMinutes);
    return (0, astroMath_1.kpCuspLongitudes)(jd, latitude, longitude).map((degree, i) => {
        const kpData = (0, kpEngine_1.getKPData)(degree);
        return {
            houseNumber: i + 1,
            degree: degree,
            signLord: kpData.signLord,
            starLord: kpData.starLord,
            subLord: kpData.subLord
        };
    });
}
