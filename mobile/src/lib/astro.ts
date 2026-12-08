import type { Place } from "./sun.ts";

/**
 * Earth-sky math for the Play box (project_specs.md "Earth-sky simulator on the Play box", owner 2026-12-08): where the
 * moon and the stars are for a place and time, and the moon's phase. Standard formulas (the ones the open-source SunCalc
 * library uses), good to well under a degree — plenty for a sky picture. Pure and tested.
 */

const RAD = Math.PI / 180;
const DAY_MS = 86400000;
const J1970 = 2440588;
const J2000 = 2451545;
const OBLIQUITY = RAD * 23.4397;

/** Days since the year-2000 reference moment. */
function toDays(date: Date) {
  return date.getTime() / DAY_MS - 0.5 + J1970 - J2000;
}

function rightAscension(l: number, b: number) {
  return Math.atan2(Math.sin(l) * Math.cos(OBLIQUITY) - Math.tan(b) * Math.sin(OBLIQUITY), Math.cos(l));
}

function declination(l: number, b: number) {
  return Math.asin(Math.sin(b) * Math.cos(OBLIQUITY) + Math.cos(b) * Math.sin(OBLIQUITY) * Math.sin(l));
}

/** Local sidereal time (radians) — how far the sky has turned overhead. */
function siderealTime(days: number, lonWest: number) {
  return RAD * (280.16 + 360.9856235 * days) - lonWest;
}

export type SkyPoint = { azimuth: number; altitude: number };

/**
 * A point fixed on the sky (right ascension / declination, in degrees) → where it is for this place and time:
 * azimuth 0 = north, 90 = east; altitude 0 = horizon, 90 = straight up. (Stars turn 15° an hour with the earth.)
 */
export function skyPosition(raDeg: number, decDeg: number, date: Date, place: Place): SkyPoint {
  return toHorizon(RAD * raDeg, RAD * decDeg, toDays(date), place);
}

function toHorizon(ra: number, dec: number, days: number, place: Place): SkyPoint {
  const phi = RAD * place.lat;
  const H = siderealTime(days, RAD * -place.lon) - ra;
  const altitude = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  // Measured from south (SunCalc); +180° makes it from north.
  const fromSouth = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
  return { azimuth: ((fromSouth / RAD + 180) % 360 + 360) % 360, altitude: altitude / RAD };
}

function moonCoords(days: number) {
  const L = RAD * (218.316 + 13.176396 * days);
  const M = RAD * (134.963 + 13.064993 * days);
  const F = RAD * (93.272 + 13.22935 * days);
  const l = L + RAD * 6.289 * Math.sin(M);
  const b = RAD * 5.128 * Math.sin(F);
  return { ra: rightAscension(l, b), dec: declination(l, b), dist: 385001 - 20905 * Math.cos(M) };
}

function sunCoords(days: number) {
  const M = RAD * (357.5291 + 0.98560028 * days);
  const C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + RAD * 102.9372 + Math.PI;
  return { ra: rightAscension(L, 0), dec: declination(L, 0) };
}

/** Where the moon is in the sky right now. */
export function moonPosition(date: Date, place: Place): SkyPoint {
  const days = toDays(date);
  const c = moonCoords(days);
  return toHorizon(c.ra, c.dec, days, place);
}

/**
 * The moon's phase. fraction: how much is lit (0 new .. 1 full). waxing: growing (lit on the right, seen from the northern
 * half of the earth) vs. shrinking (lit on the left).
 */
export function moonPhase(date: Date): { fraction: number; waxing: boolean } {
  const days = toDays(date);
  const s = sunCoords(days);
  const m = moonCoords(days);
  const sunDist = 149598000;
  const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
  const inc = Math.atan2(sunDist * Math.sin(phi), m.dist - sunDist * Math.cos(phi));
  const angle = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra), Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
  return { fraction: (1 + Math.cos(inc)) / 2, waxing: angle < 0 };
}
