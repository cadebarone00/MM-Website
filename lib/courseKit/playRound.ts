/**
 * Play a Round (graphic 3 in the HQ Graphics showroom, owner 2026-12-20; rules in project_specs.md): watching one
 * player's round shot by shot on the 3D course. This file is the words on screen and the sample round: no three.js,
 * no React. A round here is the same thing the phone saves for a GPS-scored round (one `HoleShots` per hole), so a
 * real round plugs straight in.
 */
import { lineLength, pointOnLine } from "../../components/website/replay/sampleHole";
import { distanceMeters } from "../platform/golfGps/distance";
import { type Club } from "../platform/golfGps/shots/flight";
import { shotStart, strokesFromShots, type HoleShots, type Shot } from "../platform/golfGps/shots/model";

type LatLng = { lat: number; lng: number };
const YARD = 0.9144;

/** What a hole score is called: "Birdie", "Par", "Double bogey"… */
export function scoreName(strokes: number, par: number): string {
  if (strokes === 1) return "Hole in one";
  const diff = strokes - par;
  return diff <= -3 ? "Albatross" : diff === -2 ? "Eagle" : diff === -1 ? "Birdie" : diff === 0 ? "Par" : diff === 1 ? "Bogey" : diff === 2 ? "Double bogey" : diff === 3 ? "Triple bogey" : `+${diff}`;
}

/** The club a sample shot of this many yards is hit with. */
export function clubFor(yards: number): Club {
  const table: [number, Club][] = [[232, "Driver"], [215, "3 Wood"], [202, "5 Wood"], [190, "Hybrid"], [180, "4 Iron"], [170, "5 Iron"], [160, "6 Iron"], [149, "7 Iron"], [138, "8 Iron"], [126, "9 Iron"], [110, "PW"], [90, "GW"], [60, "SW"]];
  return table.find(([least]) => yards >= least)?.[1] ?? "LW";
}

/** One shot of a round as the page shows it. */
export interface RoundShotInfo {
  /** 1-based. */
  shot: number;
  /** Strokes on the hole once this shot is played (penalties included). */
  strokes: number;
  putt: boolean;
  /** "Driver", "7 Iron", "Putter". */
  club: string;
  /** How far the shot went: feet for a putt, yards otherwise. */
  distance: number; unit: "ft" | "yd";
  holed: boolean;
}
export function shotInfo(hole: HoleShots, index: number): RoundShotInfo | null {
  const shot = hole.shots[index];
  if (!shot) return null;
  const start = shotStart(hole, index), putt = start.lie === "green", meters = shot.end ? distanceMeters(start.point, shot.end) : 0;
  return {
    shot: index + 1, strokes: strokesFromShots(hole.shots.slice(0, index + 1)), putt,
    club: putt ? "Putter" : shot.club ?? clubFor(meters / YARD),
    distance: putt ? Math.max(1, Math.round(meters * 3.28084)) : Math.round(meters / YARD), unit: putt ? "ft" : "yd",
    holed: shot.holed === true,
  };
}

/**
 * The two short lines a leaderboard shows for a shot. Before it is played: a putt says what it is for and how long
 * ("For birdie", "12 feet"); any other shot says the hole and the shot ("Hole 7, par 4", "Shot 2, 164 yards").
 * After the ball is holed: the hole and what was made ("Hole 7", "Birdie").
 */
export function roundMoment(hole: HoleShots, par: number, index: number, when: "before" | "after"): [string, string] {
  const info = shotInfo(hole, index);
  if (!info) return [`Hole ${hole.hole}`, `Par ${par}`];
  if (when === "after" && info.holed) return [`Hole ${hole.hole}`, scoreName(info.strokes, par)];
  if (info.putt) return [`For ${scoreName(info.strokes, par).toLowerCase()}`, `${info.distance} ${info.distance === 1 ? "foot" : "feet"}`];
  return [`Hole ${hole.hole}, par ${par}`, `${info.shot === 1 ? "Tee shot" : `Shot ${info.shot}`}, ${info.distance} yards`];
}

/** The player's score to par over the holes finished so far (holes before `holeIndex`, plus that hole when `finished`). */
export function toParThrough(round: readonly HoleShots[], pars: readonly number[], holeIndex: number, finished: boolean): number {
  let total = 0;
  for (let i = 0; i < round.length && (i < holeIndex || (i === holeIndex && finished)); i++) total += strokesFromShots(round[i].shots) - (pars[i] ?? 0);
  return total;
}

// ---------------------------------------------------------------------------------------------------------------
// The sample round (made up; the page says "Sample data").

export interface RoundHole { number: number; par: number; /** The hole's line, [lng, lat], tee first. */ line: [number, number][] }
/** How the sample player scores each hole against par: five over, with two birdies and a double in it. */
const SAMPLE_DIFFS = [0, 1, 0, -1, 0, 0, 1, 0, 2, 0, 0, 1, -1, 0, 0, 1, 1, 0];
export const SAMPLE_ROUND_PLAYER = "Cole Brennan";

/**
 * Eighteen holes of believable shots made from each hole's own line: drives down the line, approaches at the green,
 * a chip where the green was missed, putts that roll up and drop. The same every time for the same course.
 */
export function sampleRound(holes: readonly RoundHole[]): HoleShots[] {
  return holes.filter((h) => h.line.length >= 2).map((h, i): HoleShots => {
    const diff = SAMPLE_DIFFS[i % SAMPLE_DIFFS.length] + (h.par <= 3 && SAMPLE_DIFFS[i % SAMPLE_DIFFS.length] < -1 ? 1 : 0), strokes = h.par + diff;
    const wob = (salt: number) => { const n = Math.sin((h.number * 53 + salt * 19) * 12.9898) * 43758.5453; return n - Math.floor(n) - 0.5; };
    const length = lineLength(h.line), tee: LatLng = { lat: h.line[0][1], lng: h.line[0][0] }, pin: LatLng = { lat: h.line[h.line.length - 1][1], lng: h.line[h.line.length - 1][0] };
    // A spot `meters` from the pin, in the direction `turn` (radians, 0 = back toward the tee side, measured around the pin).
    const nearPin = (meters: number, turn: number): LatLng => pointOnLine(h.line, length - Math.cos(turn) * meters, Math.sin(turn) * meters);
    const shots: Shot[] = [];
    const full = (end: LatLng, lie: Shot["lie"], from: LatLng, tee1 = false) => {
      const yards = distanceMeters(from, end) / YARD;
      shots.push({ end, lie, club: tee1 && h.par >= 4 ? "Driver" : clubFor(yards), curve: Number((wob(shots.length + 2) * (tee1 ? 0.9 : 0.5)).toFixed(2)) });
      return end;
    };
    // The long game: one shot on a par 3, two on a par 4, three on a par 5. The last of them is the approach.
    let at = tee;
    if (h.par >= 4) at = full(pointOnLine(h.line, Math.min(length * 0.62, 228 + wob(1) * 26), wob(2) * 26), "fairway", at, true);
    if (h.par >= 5) at = full(pointOnLine(h.line, length - (82 + wob(3) * 18), wob(4) * 16), "fairway", at);
    const turn = wob(5) * Math.PI * 1.6;
    if (diff >= 1) {
      // Missed the green: the approach finishes in the rough beside it, then a chip on.
      at = full(nearPin(15 + wob(6) * 5, turn), "rough", at, h.par === 3);
      at = nearPin(diff >= 2 ? 5.5 : 3.2, turn + 0.4);
      shots.push({ end: at, lie: "green", club: "SW", apexFeet: 12 });
    } else at = full(nearPin(diff <= -1 ? 2.3 + wob(7) : 7.5 + wob(7) * 3, turn), "green", at, h.par === 3);
    // Putts: whatever strokes are left. Each one before the last rolls up close; the last drops.
    const putts = Math.max(1, strokes - shots.length);
    for (let k = putts; k > 1; k--) shots.push({ end: nearPin(k === 2 ? 0.55 : 1.9, turn + 2.6 + (putts - k) * 0.5), lie: "green" });
    shots.push({ end: pin, lie: "green", holed: true });
    return { hole: h.number, tee, pin, shots, ending: "holed" };
  });
}
