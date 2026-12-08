/**
 * Where the sun is, worked out on the phone (project_specs.md "Living sky + sun shadows on the Play box", owner 2026-12-08).
 * The standard NOAA solar formulas: no service, no permission. Pure, so it's tested.
 */

/** Degrees. azimuth: 0 = north, 90 = east, 180 = south, 270 = west. elevation: 0 = horizon, below 0 = night. */
export type SunPosition = { azimuth: number; elevation: number };
export type Place = { lat: number; lon: number };

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export function sunPosition(date: Date, place: Place): SunPosition {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const t = (jd - 2451545) / 36525;
  const L = (((280.46646 + t * (36000.76983 + t * 0.0003032)) % 360) + 360) % 360;
  const M = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const C = Math.sin(rad(M)) * (1.914602 - t * (0.004817 + 0.000014 * t)) + Math.sin(rad(2 * M)) * (0.019993 - 0.000101 * t) + Math.sin(rad(3 * M)) * 0.000289;
  const omega = 125.04 - 1934.136 * t;
  const appLong = L + C - 0.00569 - 0.00478 * Math.sin(rad(omega));
  const meanObliq = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const obliq = meanObliq + 0.00256 * Math.cos(rad(omega));
  const decl = Math.asin(Math.sin(rad(obliq)) * Math.sin(rad(appLong)));
  const y = Math.tan(rad(obliq / 2)) ** 2;
  const eqTime = 4 * deg(y * Math.sin(2 * rad(L)) - 2 * e * Math.sin(rad(M)) + 4 * e * y * Math.sin(rad(M)) * Math.cos(2 * rad(L))
    - 0.5 * y * y * Math.sin(4 * rad(L)) - 1.25 * e * e * Math.sin(2 * rad(M)));
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const solarTime = (((utcMinutes + eqTime + 4 * place.lon) % 1440) + 1440) % 1440;
  const hourAngle = solarTime / 4 < 0 ? solarTime / 4 + 180 : solarTime / 4 - 180;
  const lat = rad(place.lat);
  const cosZenith = Math.min(1, Math.max(-1, Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(rad(hourAngle))));
  const zenith = Math.acos(cosZenith);
  const denom = Math.cos(lat) * Math.sin(zenith);
  const acosArg = denom === 0 ? 0 : Math.min(1, Math.max(-1, (Math.sin(lat) * Math.cos(zenith) - Math.sin(decl)) / denom));
  const a = deg(Math.acos(acosArg));
  const azimuth = hourAngle > 0 ? (a + 180) % 360 : (540 - a) % 360;
  return { azimuth, elevation: 90 - deg(zenith) };
}

/**
 * A rough place from the phone's clock, so we never ask for location (owner-approved Option A): longitude from the
 * time zone's standard offset (15° per hour), latitude 35° north — or 33° south when daylight saving falls in January.
 * Sunrise / sunset land within about 30–45 minutes of the real ones, plenty for shadows and sky colors.
 */
export function placeFromClock(now: Date): Place {
  const jan = new Date(now.getFullYear(), 0, 1).getTimezoneOffset();
  const jul = new Date(now.getFullYear(), 6, 1).getTimezoneOffset();
  const standard = Math.max(jan, jul);
  const southern = jan < jul;
  return { lat: southern ? -33 : 35, lon: (-standard / 60) * 15 };
}

/** Today's sunrise and sunset (the sun's top edge at the horizon), found by stepping through the day. null = none today. */
export function sunTimes(day: Date, place: Place): { sunrise: Date | null; sunset: Date | null } {
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0);
  const STEP = 5 * 60000;
  let sunrise: Date | null = null;
  let sunset: Date | null = null;
  let before = sunPosition(start, place).elevation > -0.833;
  for (let ms = STEP; ms <= 24 * 3600000; ms += STEP) {
    const at = new Date(start.getTime() + ms);
    const up = sunPosition(at, place).elevation > -0.833;
    if (up && !before && !sunrise) sunrise = at;
    if (!up && before && !sunset) sunset = at;
    before = up;
  }
  return { sunrise, sunset };
}

/**
 * The shadow everything on the Play box casts, for a photo looking north (east = right side of the photo, west = left).
 * dx: sideways (+ = to the right). away: along the ground (+ = away from you, toward the green). Both are a direction
 * (length 1). length: how long it is (low sun = long). opacity: how dark (faint at night). blur: how soft (low sun = softer).
 */
export type Shadow = { dx: number; away: number; length: number; opacity: number; blur: number };

export function shadowFromSun(sun: SunPosition): Shadow {
  // Shadows point away from the sun.
  const dx = -Math.sin(rad(sun.azimuth));
  const away = -Math.cos(rad(sun.azimuth));
  if (sun.elevation <= 0) return { dx, away, length: 0.6, opacity: 0.1, blur: 1 };
  const length = Math.min(3, Math.max(0.35, 1 / Math.tan(rad(Math.max(sun.elevation, 1)))));
  const high = Math.min(1, sun.elevation / 60);
  return { dx, away, length, opacity: 0.22 + 0.26 * high, blur: 1 - 0.6 * high };
}

/** A gentle midday shadow, for anything drawn before the clock is known. */
export const NOON_SHADOW: Shadow = { dx: 0, away: 0.6, length: 0.5, opacity: 0.4, blur: 0.5 };
