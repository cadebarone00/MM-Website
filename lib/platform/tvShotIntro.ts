import { scoreName } from "../courseKit/playRound.ts";
import { distanceMeters } from "./golfGps/distance.ts";
import { shotStart, strokesFromShots, type HoleShots } from "./golfGps/shots/model.ts";

/**
 * What Balata Live says in the pause before a shot (owner 2026-12-31): which shot it is, how far, and what it is for.
 * Only what is known before the ball is hit, never how it turned out. Pure.
 */
export interface ShotIntro { title: string; detail: string; /** What a good one does; null = nothing worth saying (a long shot that can't reach). */ meaning: string | null }

const YARD = 0.9144;
/** From further out than this, the green isn't what the shot is about. */
const REACH_YARDS = 235, CHIP_YARDS = 40;
const FROM: Record<string, string> = { rough: "From the Rough", sand: "From the Sand", fairway: "From the Fairway", fringe: "From the Fringe" };
const title = (text: string) => text.replace(/(^|\s)[a-z]/g, (c) => c.toUpperCase());
const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const forScore = (strokes: number, par: number) => title(scoreName(strokes, par));
const a = (word: string) => `${/^[AEIOU]/.test(word) ? "an" : "a"} ${word}`;

export function shotIntro(hole: HoleShots, par: number, index: number, holeYards = 0): ShotIntro | null {
  if (!hole.shots[index]) return null;
  const from = shotStart(hole, index), meters = distanceMeters(from.point, hole.pin), yards = Math.round(meters / YARD), feet = Math.max(1, Math.round(meters * 3.28084));
  /** The stroke about to be played, penalties so far included. */
  const stroke = strokesFromShots(hole.shots.slice(0, index)) + 1;
  if (from.lie === "green") return { title: `Putt for ${forScore(stroke, par)}`, detail: `${feet} ${feet === 1 ? "Foot" : "Feet"}`, meaning: null };
  const next = forScore(stroke + 1, par), away = `${yards} ${yards === 1 ? "Yard" : "Yards"} to the Pin`;
  const onGreen = yards <= REACH_YARDS ? `Hit the green for ${a(next)} putt` : null;
  if (index === 0) return { title: "Tee Shot", detail: par === 3 || !holeYards ? `Par ${par}, ${away}` : `Par ${par}, ${holeYards} Yards`, meaning: par === 3 ? onGreen : "Find the fairway" };
  const detail = [away, FROM[from.lie ?? ""]].filter(Boolean).join(", ");
  if (yards <= CHIP_YARDS) return { title: from.lie === "sand" ? "Bunker Shot" : "Chip", detail, meaning: `Get it close to save ${next}`.replace(/save (Birdie|Eagle|Albatross|Hole In One)/, "set up $1") };
  return { title: `${nth(stroke)} Shot`, detail, meaning: onGreen };
}
