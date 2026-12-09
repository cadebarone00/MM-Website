/**
 * Play leaderboard skins (project_specs.md "Play leaderboard skins", owner 2026-12-08): the look of the whole Play-tab
 * top scene. "general" = the normal scene; "christmas-1" adds Santa's sleigh flying across the sky every quarter hour.
 */
export type BoardSkin = "general" | "christmas-1";

/** The scene skin for an app theme: the Christmas app build gets the Christmas scene. */
export function boardSkinFor(appTheme: string): BoardSkin {
  return appTheme === "christmas-1" ? "christmas-1" : "general";
}

/** Santa only flies once it's dark (sky.ts `night`: 0 = day … 1 = full night); owner 2026-12-08. */
export const SANTA_NIGHT_FROM = 0.55;
export function santaFliesTonight(night: number): boolean {
  return night >= SANTA_NIGHT_FROM;
}

/** Santa flies every 15 minutes on the phone's clock (:00, :15, :30, :45). */
export const SANTA_EVERY_MS = 15 * 60 * 1000;
/** One flight across the sky, right edge to left edge. */
export const SANTA_FLIGHT_MS = 12 * 1000;

/** How far into the current quarter hour the phone's clock is, in ms. */
function intoQuarter(now: Date): number {
  return (now.getMinutes() % 15) * 60_000 + now.getSeconds() * 1000 + now.getMilliseconds();
}

/** How far along a flight is right now (0..1), or null when Santa isn't in the sky. */
export function santaProgress(now: Date): number | null {
  const into = intoQuarter(now);
  return into < SANTA_FLIGHT_MS ? into / SANTA_FLIGHT_MS : null;
}

/** Milliseconds until the next flight starts (never 0: a flight starting right now is `santaProgress` = 0). */
export function msToNextSanta(now: Date): number {
  return SANTA_EVERY_MS - intoQuarter(now);
}
