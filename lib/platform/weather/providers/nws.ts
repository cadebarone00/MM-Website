import type { RoundConditions, WeatherData } from "../types.ts";

/**
 * National Weather Service (api.weather.gov): the only file that knows NWS's URLs and reply shapes. Server-only.
 * Free, no key; NWS asks every app to identify itself in the User-Agent. US locations only.
 *
 * Cache: every request goes through Next.js's server fetch cache, keyed by its URL, so everyone viewing a trip at
 * the same place shares one copy. Only status-200 replies are stored, so failures are never cached.
 */

const BASE = "https://api.weather.gov";
const TIMEOUT_MS = 5000;
/** The grid for a spot almost never changes. */
export const POINTS_CACHE_SECONDS = 24 * 60 * 60;
export const FORECAST_CACHE_SECONDS = 30 * 60;

type Fetch = typeof fetch;

/** NWS had no forecast for this spot (outside the US): not a failure, there's just nothing to show. */
export class NwsNotCovered extends Error {}

export function nwsUserAgent(contact?: string): string {
  const who = contact?.trim();
  return who ? `The Maroon App (${who})` : "The Maroon App";
}

/** NWS allows at most 4 decimals (more gets a redirect); toFixed then Number drops trailing zeros the same way NWS does. */
export function pointsUrl(latitude: number, longitude: number): string {
  return `${BASE}/points/${Number(latitude.toFixed(4))},${Number(longitude.toFixed(4))}`;
}

/** Current conditions and high/low at a spot. Throws NwsNotCovered outside NWS's area, or an Error on any failure. */
export async function nwsWeather(latitude: number, longitude: number, contact?: string, fetchImpl: Fetch = fetch, now = new Date()): Promise<WeatherData> {
  const get = async (url: string, revalidate: number, { notFoundMeansNotCovered = false } = {}) => {
    const response = await fetchImpl(url, {
      headers: { "User-Agent": nwsUserAgent(contact), Accept: "application/geo+json" },
      next: { revalidate },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    } as RequestInit);
    if (response.status === 404 && notFoundMeansNotCovered) throw new NwsNotCovered("NWS has no forecast for this location");
    if (!response.ok) throw new Error(`NWS answered ${response.status} for ${url}`);
    return response.json() as Promise<unknown>;
  };

  const links = parsePoints(await get(pointsUrl(latitude, longitude), POINTS_CACHE_SECONDS, { notFoundMeansNotCovered: true }));
  if (!links) throw new Error("NWS points reply had no forecast links");
  const [daily, hourly] = await Promise.all([get(links.forecast, FORECAST_CACHE_SECONDS), get(links.forecastHourly, FORECAST_CACHE_SECONDS)]);
  const weather = parseForecasts(daily, hourly, now);
  if (!weather) throw new Error("NWS forecast replies had no periods");
  return weather;
}

const record = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
const num = (value: unknown): number | null => typeof value === "number" && Number.isFinite(value) ? value : null;
const str = (value: unknown): string | null => typeof value === "string" && value.trim() ? value.trim() : null;

/** The forecast URLs exactly as NWS gave them (we never build grid URLs ourselves). Only NWS's own https URLs are used. */
export function parsePoints(json: unknown): { forecast: string; forecastHourly: string } | null {
  const properties = record(record(json)?.properties);
  const forecast = str(properties?.forecast);
  const forecastHourly = str(properties?.forecastHourly);
  const nws = (url: string | null) => url !== null && url.startsWith(`${BASE}/`);
  return nws(forecast) && nws(forecastHourly) ? { forecast: forecast!, forecastHourly: forecastHourly! } : null;
}

interface Period { start: number; end: number; isDaytime: boolean | null; temperature: number | null; unit: string | null;
  rain: number | null; windSpeed: string | null; windDirection: string | null; condition: string | null }

function periods(json: unknown): { list: Period[]; updatedAt: string | null } {
  const properties = record(record(json)?.properties);
  const raw = Array.isArray(properties?.periods) ? properties.periods : [];
  const list = raw.map(record).filter((p): p is Record<string, unknown> => p !== null).map((p) => ({
    start: Date.parse(String(p.startTime)), end: Date.parse(String(p.endTime)),
    isDaytime: typeof p.isDaytime === "boolean" ? p.isDaytime : null,
    temperature: num(p.temperature), unit: str(p.temperatureUnit),
    rain: num(record(p.probabilityOfPrecipitation)?.value),
    windSpeed: str(p.windSpeed), windDirection: str(p.windDirection), condition: str(p.shortForecast),
  }));
  return { list, updatedAt: str(properties?.updateTime) ?? str(properties?.generatedAt) };
}

/**
 * Current = the hourly period happening now (else the first one). High = the next daytime period's temperature,
 * low = the next night period's, from the daily forecast. Null when neither reply has any periods.
 */
export function parseForecasts(dailyJson: unknown, hourlyJson: unknown, now = new Date()): WeatherData | null {
  const daily = periods(dailyJson);
  const hourly = periods(hourlyJson);
  const time = now.getTime();
  const current = hourly.list.find((p) => p.start <= time && time < p.end) ?? hourly.list[0] ?? daily.list[0];
  if (!current) return null;
  const upcoming = daily.list.filter((p) => !(p.end <= time));
  const unit = current.unit === "C" ? "C" : "F";
  return {
    temperature: current.temperature,
    temperatureUnit: unit,
    condition: current.condition,
    high: upcoming.find((p) => p.isDaytime === true)?.temperature ?? null,
    low: upcoming.find((p) => p.isDaytime === false)?.temperature ?? null,
    precipitationChance: current.rain,
    windSpeed: current.windSpeed,
    windDirection: current.windDirection,
    updatedAt: hourly.updatedAt ?? daily.updatedAt ?? now.toISOString(),
  };
}

/**
 * Each date's golf-hours forecast (owner 2026-12-17, Predict weather): the hourly forecast (about 7 days ahead) for the
 * hours 8am–5pm local time on that date. A date with no hours in the forecast is left out.
 */
export async function nwsRoundConditions(latitude: number, longitude: number, dates: string[], contact?: string, fetchImpl: Fetch = fetch): Promise<Record<string, RoundConditions>> {
  const get = async (url: string, revalidate: number, notFoundMeansNotCovered = false) => {
    const response = await fetchImpl(url, {
      headers: { "User-Agent": nwsUserAgent(contact), Accept: "application/geo+json" },
      next: { revalidate },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    } as RequestInit);
    if (response.status === 404 && notFoundMeansNotCovered) throw new NwsNotCovered("NWS has no forecast for this location");
    if (!response.ok) throw new Error(`NWS answered ${response.status} for ${url}`);
    return response.json() as Promise<unknown>;
  };
  const links = parsePoints(await get(pointsUrl(latitude, longitude), POINTS_CACHE_SECONDS, true));
  if (!links) throw new Error("NWS points reply had no forecast links");
  const hourly = await get(links.forecastHourly, FORECAST_CACHE_SECONDS);
  const out: Record<string, RoundConditions> = {};
  for (const date of dates) { const c = parseRoundConditions(hourly, date); if (c) out[date] = c; }
  return out;
}

const mph = (text: unknown): number | null => {
  if (typeof text !== "string") return null;
  const numbers = (text.match(/\d+(\.\d+)?/g) ?? []).map(Number);
  if (!numbers.length) return null;
  const top = Math.max(...numbers); // "10 to 15 mph" → 15
  return /km\/h/i.test(text) ? top * 0.621 : top;
};

/** One date's golf hours (8am–5pm, the forecast's own local time) from NWS's hourly reply; null when it has none. */
export function parseRoundConditions(hourlyJson: unknown, date: string): RoundConditions | null {
  const properties = record(record(hourlyJson)?.properties);
  const raw = Array.isArray(properties?.periods) ? properties.periods : [];
  const hours = raw.map(record).filter((p): p is Record<string, unknown> => {
    const start = typeof p?.startTime === "string" ? p.startTime : "";
    const hour = Number(start.slice(11, 13));
    return start.slice(0, 10) === date && hour >= 8 && hour <= 17;
  });
  if (!hours.length) return null;
  const winds = hours.map((p) => mph(p.windSpeed)).filter((x): x is number => x !== null);
  const temps = hours.map((p) => { const t = num(p.temperature); return t === null ? null : p.temperatureUnit === "C" ? t * 9 / 5 + 32 : t; })
    .filter((x): x is number => x !== null);
  const rains = hours.map((p) => num(record(p.probabilityOfPrecipitation)?.value) ?? 0);
  if (!winds.length || !temps.length) return null;
  return { windMph: winds.reduce((a, b) => a + b, 0) / winds.length, rainChance: Math.max(...rains), tempF: Math.min(...temps) };
}
