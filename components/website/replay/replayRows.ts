import { distanceMeters } from "@/lib/platform/golfGps/distance";
import { curveLabel, guessApexFeet } from "@/lib/platform/golfGps/shots/flight";
import { gpsStrokes, shotStart, type HoleShots, type Lie } from "@/lib/platform/golfGps/shots/model";

/** The replay's shot list, one row per shot, in plain words (design "Replay on the computer"). Pure. */
export type ShotRow = {
  /** 0-based index into hole.shots. */
  index: number;
  club: string;
  /** "245 yds"; "" for a lost ball. */
  yards: string;
  finish: string;
  /** "92 ft", "Rolled" for a putt; "" for a lost ball. */
  apex: string;
  shape: string;
  /** "+1" / "+2", or null. */
  penalty: string | null;
  /** A lost ball (no spot): listed, never flown. */
  lost: boolean;
};

const LIE_WORDS: Record<Lie, string> = {
  tee: "Tee", fairway: "Fairway", rough: "Rough", fringe: "Fringe", green: "Green", sand: "Sand",
  water: "Water", penalty_area: "Penalty area", out_of_bounds: "Out of bounds",
};

export function shotRows(hole: HoleShots): ShotRow[] {
  return hole.shots.map((shot, index) => {
    const penalty = shot.penalty ? `+${shot.penalty}` : null;
    const club = shot.club ?? "No club";
    if (!shot.end) return { index, club, yards: "", finish: "Lost ball", apex: "", shape: "", penalty, lost: true };
    const start = shotStart(hole, index);
    const meters = distanceMeters(start.point, shot.end);
    const roll = start.lie === "green";
    return {
      index, club,
      yards: `${Math.round(meters / 0.9144)} yds`,
      finish: shot.holed ? "Holed" : shot.lie ? LIE_WORDS[shot.lie] : "",
      apex: roll ? "Rolled" : `${Math.round(shot.apexFeet ?? guessApexFeet(meters))} ft`,
      shape: curveLabel(roll ? null : shot.curve ?? null),
      penalty, lost: false,
    };
  });
}

/** "Score 4" (the typed score on a picked-up hole). */
export function scoreText(hole: HoleShots): string {
  return `Score ${gpsStrokes(hole)}`;
}
