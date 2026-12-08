/**
 * Turns the weather into what the Play box's live sky shows (project_specs.md "Live sky + real weather on the Play box",
 * part C, owner 2026-12-08). Pure and tested. The weather comes from our server's NWS reader (US only): a short condition
 * ("Partly Cloudy", "Chance Rain Showers", "Thunderstorms"…), wind like "10 to 15 mph" and a compass point like "SW".
 */

export type WeatherKind = "clear" | "few" | "partly" | "mostly" | "overcast" | "rain" | "heavyRain" | "thunder" | "snow" | "fog";

export type WeatherScene = {
  kind: WeatherKind;
  /** 0 clear .. 1 overcast. */
  clouds: number;
  /** 0 white clouds .. 1 dark grey storm clouds (also greys the sky and dims the light). */
  gloom: number;
  /** 0 .. 1 how hard it rains / snows. */
  rain: number;
  snow: number;
  lightning: boolean;
  /** 0 .. 1 fog / haze thickness. */
  fog: number;
  /** -1 .. 1 sideways drift across the photo (+ = moving right). The photo looks north, so a west wind blows right. */
  wind: number;
  /** -1 .. 1 drift along the view (+ = moving away from you, toward the horizon). A south wind blows away; north blows toward. */
  depth: number;
  /** 0 calm .. 1 palms bending hard. */
  sway: number;
  /** The wind speed in mph: sets how fast clouds move (cloudSpeed), so their speed shows how windy it is. */
  mph: number;
  /** 0 .. 1 how much the clouds hide the sun: shadows fade and soften. */
  shadowDim: number;
};

const BASE: Record<WeatherKind, Omit<WeatherScene, "kind" | "wind" | "depth" | "sway" | "mph">> = {
  clear: { clouds: 0.05, gloom: 0, rain: 0, snow: 0, lightning: false, fog: 0, shadowDim: 0 },
  few: { clouds: 0.2, gloom: 0, rain: 0, snow: 0, lightning: false, fog: 0, shadowDim: 0.05 },
  partly: { clouds: 0.4, gloom: 0.05, rain: 0, snow: 0, lightning: false, fog: 0, shadowDim: 0.2 },
  mostly: { clouds: 0.65, gloom: 0.2, rain: 0, snow: 0, lightning: false, fog: 0, shadowDim: 0.5 },
  overcast: { clouds: 0.95, gloom: 0.45, rain: 0, snow: 0, lightning: false, fog: 0.08, shadowDim: 0.85 },
  rain: { clouds: 0.95, gloom: 0.6, rain: 0.45, snow: 0, lightning: false, fog: 0.12, shadowDim: 0.9 },
  heavyRain: { clouds: 1, gloom: 0.8, rain: 1, snow: 0, lightning: false, fog: 0.2, shadowDim: 0.95 },
  thunder: { clouds: 1, gloom: 0.9, rain: 0.85, snow: 0, lightning: true, fog: 0.15, shadowDim: 0.95 },
  snow: { clouds: 0.95, gloom: 0.35, rain: 0, snow: 0.7, lightning: false, fog: 0.2, shadowDim: 0.9 },
  fog: { clouds: 0.5, gloom: 0.25, rain: 0, snow: 0, lightning: false, fog: 0.75, shadowDim: 0.8 },
};

/** Reads an NWS condition into one of our kinds. Unknown words → "few" (a pleasant default). */
export function kindFromCondition(condition: string | null | undefined): WeatherKind {
  const c = (condition ?? "").toLowerCase();
  if (!c) return "few";
  if (/thunder|t-storm|tstorm/.test(c)) return "thunder";
  if (/snow|flurr|sleet|ice pellet|blizzard|wintry/.test(c)) return "snow";
  if (/heavy rain|downpour/.test(c)) return "heavyRain";
  if (/rain|shower|drizzle/.test(c)) return "rain";
  if (/fog|haze|smoke|mist|dust/.test(c)) return "fog";
  if (/partly sunny|partly cloudy/.test(c)) return "partly";
  if (/mostly cloudy|considerable cloud/.test(c)) return "mostly";
  if (/overcast|cloudy|gloomy/.test(c)) return "overcast";
  if (/mostly sunny|mostly clear|few cloud/.test(c)) return "few";
  if (/sunny|clear|fair/.test(c)) return "clear";
  return "few";
}

/** "10 to 15 mph" → 15 (the top of the range). null / no number → 0. */
export function windMph(speed: string | null | undefined): number {
  const numbers = (speed ?? "").match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
  return numbers.length ? Math.max(...numbers) : 0;
}

const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

/**
 * How things drift on the photo for wind FROM a compass point at some mph. The photo looks north, so:
 * side (+ = right): west wind → right, east wind → left. depth (+ = away from you): south wind → away, north wind → toward.
 * Strength grows to full at 30 mph; even calm air drifts a little (the sky never freezes). Unknown direction → leftward.
 */
export function windMotion(mph: number, from: string | null | undefined): { side: number; depth: number } {
  const i = COMPASS.indexOf((from ?? "").toUpperCase());
  const strength = Math.min(1, 0.12 + mph / 30);
  if (i < 0) return { side: -strength, depth: 0 };
  // Moving toward from + 180°: its east part is sideways, its north part is away from you.
  const moving = ((i * 22.5 + 180) * Math.PI) / 180;
  const clamp = (n: number) => Math.max(-1, Math.min(1, n));
  const tidy = (n: number) => (Math.abs(n) < 1e-9 ? 0 : n);
  return { side: clamp(tidy(Math.sin(moving)) * strength), depth: clamp(tidy(Math.cos(moving)) * strength) };
}

/** Just the sideways part (kept for callers that only move things left / right). */
export function windDrift(mph: number, from: string | null | undefined): number {
  return windMotion(mph, from).side;
}

/** The whole scene for a condition + wind. Wind also sways the palms (from ~8 mph, full by ~35 mph). */
export function weatherScene(condition: string | null | undefined, windSpeed: string | null | undefined, windFrom: string | null | undefined): WeatherScene {
  const kind = kindFromCondition(condition);
  const mph = windMph(windSpeed);
  const motion = windMotion(mph, windFrom);
  return { kind, ...BASE[kind], wind: motion.side, depth: motion.depth, sway: Math.max(0, Math.min(1, (mph - 8) / 27)), mph };
}

/** A pretend scene for the simulator: a kind and a wind in mph from a direction. */
export function sceneFor(kind: WeatherKind, mph: number, from = "W"): WeatherScene {
  const motion = windMotion(mph, from);
  return { kind, ...BASE[kind], wind: motion.side, depth: motion.depth, sway: Math.max(0, Math.min(1, (mph - 8) / 27)), mph };
}

/** No weather known (outside the US, location off, or not loaded yet): a pleasant few-clouds sky with a light breeze. */
export const DEFAULT_SCENE: WeatherScene = sceneFor("few", 6, "W");

/** Clouds hiding the sun: the shadow fades and softens (0 = full sun, 1 = sun fully hidden). */
export function dimShadow<T extends { opacity: number; blur: number }>(shadow: T, dim: number): T {
  return { ...shadow, opacity: shadow.opacity * (1 - 0.85 * dim), blur: shadow.blur + (1 - shadow.blur) * dim };
}

/**
 * How fast clouds move, in points per second, straight from the wind speed (owner 2026-12-08: the clouds' speed should
 * show how windy it is). Calm barely creeps; a gusty day is quick but still believable. Near clouds go a little faster.
 */
export function cloudSpeed(mph: number, near = false): number {
  const base = 0.4 + Math.max(0, mph) * 0.13;
  return near ? base * 1.35 : base;
}
