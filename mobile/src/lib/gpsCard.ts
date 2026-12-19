import type { HoleCard } from "@/lib/platform/golfGps/shots/card";
import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import { isWholeScore, pinDistance, strokesFromShots, type HoleShots } from "@/lib/platform/golfGps/shots/model";
import type { MyStats } from "./useRoundScoring.ts";

/** MyStats with hole `h` (0-based) filled from the card. Never changes `stats`. */
export function statsWithHole(stats: MyStats, h: number, card: HoleCard): MyStats {
  const at = <T,>(list: T[], value: T) => list.map((old, i) => (i === h ? value : old));
  return {
    putts: at(stats.putts, card.putts),
    fairways: at(stats.fairways, card.fairway),
    greens: at(stats.greens, card.green),
    penalties: at(stats.penalties, { ...card.penalties }),
  };
}

/** The score a finished GPS hole's shots give (the typed one on a Picked up / Conceded hole). */
export function gpsStrokes(hole: HoleShots): number {
  return hole.ending === "picked_up" && isWholeScore(hole.typedStrokes) ? hole.typedStrokes : strokesFromShots(hole.shots);
}

/** True when a typed score for a hole should flip its saved shots to manual. */
export function becomesManual(saved: HoleShots | undefined, typed: number | null): boolean {
  if (!saved || saved.manual || saved.ending === null || typed === null) return false;
  return typed !== gpsStrokes(saved);
}

/**
 * The live label while moving shot `index`'s dot to `point`: the distance from there to the pin, in feet only when that
 * shot is a putt that stayed on the green (stored lie "green"), else yards (fringe too).
 */
export function movedShotDistance(hole: HoleShots, index: number, point: GolfCoordinate): { value: number; unit: "yd" | "ft" } {
  return pinDistance(point, hole.pin, hole.shots[index]?.lie === "green");
}
