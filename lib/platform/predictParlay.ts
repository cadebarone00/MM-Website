import { modelPrice, poolChances } from "./predictMarket";

/**
 * Predict parlays (owner 2026-12-07): 2–5 picks ("legs") from different bets on one stake, paid only if every leg comes
 * true. Fixed when placed: each leg at its price then, payout = stake ÷ (the leg prices multiplied). A parlay is a
 * slip in the same wallet (`positions`), keyed `parlay:<id>` with its legs, so older app builds just skip it. It doesn't
 * move any bet's price. Its value before it finishes = payout × (each leg's price now, multiplied); it sells at that.
 */
export const PARLAY_PREFIX = "parlay:";
export const PARLAY_MIN_LEGS = 2;
export const PARLAY_MAX_LEGS = 5;
/** A leg's price must be between 3% and 97% (a near-sure leg adds nothing; a near-impossible one is a lottery ticket). */
export const LEG_MIN = 0.03, LEG_MAX = 0.97;

/** A leg as stored on the slip: the pick and the price it was locked in at. */
/** `pick`: who or what was picked in a list bet (predictPicks.ts). */
export type ParlayLeg = { key: string; outcome: number; price: number; pick?: string };
/** A leg as sent with a trade: the model's chances (so the server can price it) and the price the player saw. */
export type ParlayLegTrade = { key: string; outcome: number; chance: number; chances?: number[]; price: number; pick?: string };
/** A saved or sent pick id, if well formed. */
export const pickOk = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 120;

export const isParlayKey = (key: string) => key.startsWith(PARLAY_PREFIX);
export const newParlayKey = (now: number) => `${PARLAY_PREFIX}${now.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
/** The parlay's price: every leg's price multiplied (the chance they all come true, as if unrelated). */
export const parlayPrice = (prices: number[]) => prices.reduce((a, b) => a * b, 1);
/** A leg's price now: the model's (predictMarket.ts). */
export const legPrice = (leg: Pick<ParlayLegTrade, "outcome" | "chance" | "chances">) => modelPrice(poolChances(leg.chance, leg.outcome, leg.chances)[leg.outcome]);

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const chanceOk = (n: unknown): n is number => finite(n) && n >= 0 && n <= 1;

/** Stored legs, if well formed. */
export function parseLegs(value: unknown): ParlayLeg[] | null {
  if (!Array.isArray(value) || value.length < PARLAY_MIN_LEGS || value.length > PARLAY_MAX_LEGS) return null;
  const legs: ParlayLeg[] = [];
  for (const l of value) {
    const { key, outcome, price, pick } = (l ?? {}) as Partial<ParlayLeg>;
    if (typeof key !== "string" || !key || key.length > 200 || !Number.isInteger(outcome) || (outcome as number) < 0 || (outcome as number) > 50 || !chanceOk(price)) return null;
    legs.push({ key, outcome: outcome as number, price, ...(pickOk(pick) ? { pick } : {}) });
  }
  return legs;
}

/** Legs sent with a trade, if well formed (`min` legs: 2 for a new parlay, 1+ when selling one). */
export function parseLegTrades(value: unknown, min = PARLAY_MIN_LEGS): ParlayLegTrade[] | null {
  if (!Array.isArray(value) || value.length < min || value.length > PARLAY_MAX_LEGS) return null;
  const legs: ParlayLegTrade[] = [];
  for (const l of value) {
    const t = (l ?? {}) as Record<string, unknown>;
    if (typeof t.key !== "string" || !t.key || t.key.length > 200 || !Number.isInteger(t.outcome) || (t.outcome as number) < 0 || (t.outcome as number) > 50 || !chanceOk(t.chance) || !chanceOk(t.price)) return null;
    const chances = Array.isArray(t.chances) && t.chances.length >= 2 && t.chances.length <= 51 && t.chances.every(chanceOk) ? t.chances as number[] : undefined;
    legs.push({ key: t.key, outcome: t.outcome as number, chance: t.chance, price: t.price, ...(chances ? { chances } : {}), ...(pickOk(t.pick) ? { pick: t.pick } : {}) });
  }
  return legs;
}

/**
 * What a leg is about, for spotting conflicts (owner 2026-12-07: "block bets that conflict for parlays"): its pool key,
 * its bet card, its scope (a round, or the trip) and the players / teams it names.
 */
export type LegInfo = { key: string; card: string; scope: string; names: string[] };
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The people / teams named in a bet's text (whole words, longest names first so "Cam Jr" isn't also "Cam"). */
export function namesIn(text: string, people: string[]): string[] {
  const found: string[] = [];
  let rest = text;
  for (const name of [...new Set(people)].filter(Boolean).sort((a, b) => b.length - a.length)) {
    const re = new RegExp(`(^|[^\\p{L}])${escape(name)}(?=$|[^\\p{L}])`, "u");
    if (re.test(rest)) { found.push(name); rest = rest.replace(re, "$1 "); }
  }
  return found;
}
/**
 * Two legs conflict when they're the same pick, when they're about the same player or team in the same round (or both on
 * the whole trip) — one tends to decide the other, or they can't both win — or when they're on the same bet card and
 * one names nobody (e.g. two lines of the same ladder). Match 1 and Match 2 of a round don't conflict (different players).
 */
export function legsConflict(a: LegInfo, b: LegInfo): boolean {
  if (a.key === b.key) return true;
  // A hole ("r1h7") is part of its round ("r1"): the same player's bets on two different holes are fine together.
  const same = a.scope === b.scope || a.scope.startsWith(`${b.scope}h`) || b.scope.startsWith(`${a.scope}h`);
  if (same && a.names.some((n) => b.names.includes(n))) return true;
  return a.card === b.card && (!a.names.length || !b.names.length);
}
