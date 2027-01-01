import { priceTrip, type Market, type TripSetup } from "./predictBets";

/**
 * The one way Predict's odds are worked out: 4,000 simulated trips with a fixed seed, so the Predict tab and the leaderboard's
 * win-odds line always show the same numbers. Used by the background worker (predictMarkets.worker.ts) and as its fallback.
 */
export const PREDICT_SIMS = 4000;
export const PREDICT_SEED = 7;
export const runPredict = (setup: TripSetup): Market[] => priceTrip(setup, PREDICT_SIMS, PREDICT_SEED);

/**
 * The server's odds (owner 2026-12-08: "the fastest, most reliable during a trip, and most accurate"): worked out once on
 * the server after every score / round and downloaded by every phone.
 */
// 1,000 (owner 2026-12-16: Vercel's free server time ran out; was 6,000, before that 8,000). A sixth of the work; odds can be
// off by about 1–3 points versus a perfect count, and the same scores still always give the same odds (fixed seed).
export const SERVER_SIMS = 1000;
export const runPredictServer = (setup: TripSetup): Market[] => priceTrip(setup, SERVER_SIMS, PREDICT_SEED);

/**
 * What the odds depend on, as a short stamp: every real score, the players (team, handicap, profile), each round's
 * course, pairings and format, and today's round. The phone and the server build the trip slightly differently (the
 * phone merges the live round's newest holes in), so the whole setup isn't compared — only this. Same stamp = the
 * server's odds are for exactly what this phone knows.
 */
export function predictStamp(setup: TripSetup): string {
  const players = [...setup.players].sort((a, b) => a.id.localeCompare(b.id)).map((p) => [p.id, p.team, p.handicapIndex, p.model ?? null, p.rates ?? null]);
  const holes = Object.keys(setup.live?.holes ?? {}).sort().map((id) => [id, setup.live!.holes![id]]);
  const totals = Object.keys(setup.live?.roundTotals ?? {}).sort().map((id) => [id, setup.live!.roundTotals![id]]);
  const rounds = setup.rounds.map((r) => [r.course.par, r.course.rating, r.course.slope, r.matches, r.fill ?? null, r.counting ?? null, r.ownBall ?? null, r.day ?? null, r.stats ?? null, r.fairwayHoles ?? null]);
  const cards = Object.keys(setup.live?.cards ?? {}).sort().map((id) => [id, setup.live!.cards![id]]);
  const text = JSON.stringify([players, holes, totals, cards, rounds, setup.currentRound ?? 0, setup.net ?? null, setup.teamEvent, ...(setup.finished ? [setup.finished] : []), ...(setup.tripFinal === undefined ? [] : [setup.tripFinal]), ...(setup.daysFinal ? [Object.keys(setup.daysFinal).sort().map((day) => [day, setup.daysFinal![Number(day)]])] : [])]);
  return shortStamp(text);
}
/** A short stamp of a text: no crypto needed (not a secret, just "same or not"). */
export function shortStamp(text: string): string {
  // FNV-1a, two passes with different seeds: a short stamp, no crypto needed (not a secret, just "same or not").
  const fnv = (seed: number) => { let h = seed >>> 0; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
  return `${fnv(2166136261)}${fnv(374761393)}${text.length.toString(36)}`;
}
