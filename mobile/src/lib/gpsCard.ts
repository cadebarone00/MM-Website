import { holeCardFromShots, type HoleCard } from "@/lib/platform/golfGps/shots/card";
import type { GpsScoringCourse } from "@/lib/platform/golfGps/courseMap/gpsScoringCourse";
import { puttLengths } from "@/lib/platform/golfGps/shots/putting";
import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import { lieAt } from "@/lib/platform/golfGps/shots/lie";
import type { CourseMapFeature } from "@/lib/platform/golfGps/courseMap/features";
import { gpsStrokes, pinDistance, type HoleShots } from "@/lib/platform/golfGps/shots/model";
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

/** True when a typed score for a hole should flip its saved shots to manual. */
export function becomesManual(saved: HoleShots | undefined, typed: number | null): boolean {
  if (!saved || saved.manual || saved.ending === null || typed === null) return false;
  return typed !== gpsStrokes(saved);
}

/**
 * The live label while moving shot `index`'s dot to `point`: the distance from there to the pin, in feet while it is over
 * the green, else yards. Without the hole's shapes: feet when the shot was on the green.
 */
export function movedShotDistance(hole: HoleShots, index: number, point: GolfCoordinate, features?: CourseMapFeature[]): { value: number; unit: "yd" | "ft" } {
  return pinDistance(point, hole.pin, features ? lieAt(point, features).lie === "green" : hole.shots[index]?.lie === "green");
}

export interface GpsStatsSoFar { holes: number; fairways: [hit: number, of: number]; greens: [hit: number, of: number]; putts: number; firstPutt: number | null; longestMade: number | null }

/** The stats the submitted holes' shots give (GPS Scoring simulator → Stats so far). Counted from the shots, not from corrections in the rundown. */
export function gpsStatsSoFar(holes: HoleShots[], course: GpsScoringCourse): GpsStatsSoFar {
  const out: GpsStatsSoFar = { holes: 0, fairways: [0, 0], greens: [0, 0], putts: 0, firstPutt: null, longestMade: null };
  const firsts: number[] = [], made: number[] = [];
  for (const hole of holes) {
    const on = course.holes.find((h) => h.number === hole.hole);
    if (!on || hole.ending === null) continue;
    const card = holeCardFromShots(hole, on.par, on.features), lengths = puttLengths(hole);
    out.holes++;
    if (card.fairway) { out.fairways[1]++; if (card.fairway === "center") out.fairways[0]++; }
    if (card.green) { out.greens[1]++; if (card.green === "center") out.greens[0]++; }
    out.putts += card.putts ?? 0;
    if (lengths.length) { firsts.push(lengths[0]); if (hole.ending === "holed") made.push(lengths[lengths.length - 1]); }
  }
  if (firsts.length) out.firstPutt = Math.round(firsts.reduce((a, b) => a + b, 0) / firsts.length);
  if (made.length) out.longestMade = Math.max(...made);
  return out;
}
