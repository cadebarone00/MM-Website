import { holeRange, roundStats, type PersonalRoundSetup } from "./personalRound.ts";
import type { ScoredCard } from "./playerRounds.ts";
import { greenFits, puttsFit } from "./stats/hole.ts";

/** Validate the played holes and every stat the golfer enabled before saving a Play card. */
export function personalCardComplete(setup: PersonalRoundSetup, card: ScoredCard): boolean {
  if (!["18", "front", "back"].includes(setup.holes) || !Array.isArray(setup.course?.par)) return false;
  // 18-hole course: any choice; 9-hole course: holes 1–9 only.
  if (setup.course.par.length !== 18 && !(setup.course.par.length === 9 && setup.holes === "front")) return false;
  if (!Array.isArray(card.strokes) || !Array.isArray(card.putts) || !Array.isArray(card.fairways) || !Array.isArray(card.greens)) return false;
  const [start, end] = holeRange(setup.holes);
  const required = roundStats(setup);
  const shots = new Set(["up", "left", "center", "right", "down"]);
  for (let hole = start; hole < end; hole++) {
    const score = card.strokes[hole];
    const par = setup.course.par[hole];
    if (!Number.isInteger(par) || par < 3 || par > 6 || !Number.isInteger(score) || score < 1 || score > 20) return false;
    if (required.putts && (!Number.isInteger(card.putts[hole]) || card.putts[hole]! < 0 || card.putts[hole]! > 10 || !puttsFit(score, card.putts[hole]!))) return false;
    if (required.greens && !shots.has(card.greens[hole] ?? "")) return false;
    if (required.greens && required.putts && !greenFits(par, score, card.putts[hole], card.greens[hole] === "center")) return false;
    if (required.fairways && par !== 3 && !shots.has(card.fairways[hole] ?? "")) return false;
  }
  return true;
}
