/** How dark the green tint over the Fairway Background is when a page doesn't pick (0 = none, 1 = solid). */
export const DEFAULT_FAIRWAY_TINT = 0.45;

/** Moving video only when the phone has the video player and the person hasn't asked for less motion. */
export function chooseFairwayMode(o: { videoAvailable: boolean; reduceMotion: boolean }): "video" | "poster" {
  return o.videoAvailable && !o.reduceMotion ? "video" : "poster";
}

/** Keeps a page's tint between 0 and 1; missing or broken values fall back to the default. */
export function clampTint(t: number | undefined): number {
  if (t === undefined || Number.isNaN(t)) return DEFAULT_FAIRWAY_TINT;
  return Math.min(1, Math.max(0, t));
}
