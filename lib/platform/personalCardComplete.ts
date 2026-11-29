import { holeRange, roundStats, type PersonalRoundSetup } from "./personalRound.ts";
import type { ScoredCard } from "./playerRounds.ts";

/** Validate the played holes and every stat the golfer enabled before saving a Play card. */
export function personalCardComplete(setup: PersonalRoundSetup, card: ScoredCard): boolean {
  if (!["18", "front", "back"].includes(setup.holes) || !Array.isArray(setup.course?.par) || setup.course.par.length !== 18) return false;
  if (!Array.isArray(card.strokes) || !Array.isArray(card.putts) || !Array.isArray(card.fairways) || !Array.isArray(card.greens)) return false;
  const [start, end] = holeRange(setup.holes);
  const required = roundStats(setup);
  const shots = new Set(["up", "left", "center", "right", "down"]);
  for (let hole = start; hole < end; hole++) {
    const score = card.strokes[hole];
    const par = setup.course.par[hole];
    if (!Number.isInteger(par) || par < 3 || par > 6 || !Number.isInteger(score) || score < 1 || score > 20) return false;
    if (required.putts && (!Number.isInteger(card.putts[hole]) || card.putts[hole]! < 0 || card.putts[hole]! > 10 || card.putts[hole]! > score)) return false;
    if (required.greens && !shots.has(card.greens[hole] ?? "")) return false;
    if (required.fairways && par !== 3 && !shots.has(card.fairways[hole] ?? "")) return false;
  }
  return true;
}
