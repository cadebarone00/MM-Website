import { buildPlayerModel, OUTCOMES, type PlayerModel } from "./predictModel";
import { playerRates, type Rates } from "./predictStats";
import type { ProfileHistoryRound } from "./playerRoundsRows";

/**
 * Golf Trip → Predict, real golf in (owner 2026-12-02, project_specs.md "Predict uses real handicaps and rounds"):
 * what the server sends phones so the odds use each player's real handicap and every round they've saved, plus every
 * trip round's real scores and course rating. Only the profile numbers leave the server, never anyone's rounds.
 *   players[displayName] = handicap index + scoring profile + greens / fairways / putts rates
 *   rounds[i]            = trip round i+1: confirmed pars (null = not set), tee rating / slope, each player's holes so far
 *   net                  = a round plays net (Trip Settings → competition), so scoring bets also come net
 */
export interface PredictProfiles {
  net?: boolean;
  players: Record<string, { handicapIndex: number | null; model: PlayerModel; rates: Rates }>;
  /** `strokeIndex`: each hole's handicap (1 = hardest), null when the course library doesn't have all 18. */
  rounds: { par: number[] | null; rating: number | null; slope: number | null; strokeIndex?: number[] | null; holes: Record<string, (number | null)[]>; /** Stats off for the round (owner 2026-12-09). */ stats?: false }[];
}

export interface PredictMember { name: string; rounds: ProfileHistoryRound[]; handicapIndex: number | null }

/** Server side: each member's profile from their saved rounds. */
/** `asOf`: when the odds are for (ms); each round counts by its age then (owner 2026-12-15). */
export function predictPlayers(members: PredictMember[], asOf: number = Date.now()): PredictProfiles["players"] {
  return Object.fromEntries(members.map((m) => {
    const model = buildPlayerModel(m.name, m.name, m.rounds, m.handicapIndex, asOf);
    return [m.name, { handicapIndex: m.handicapIndex, model, rates: playerRates(m.rounds, m.handicapIndex, asOf) }];
  }));
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const dist = (v: unknown, size: number) => Array.isArray(v) && v.length === size && v.every((x) => typeof x === "number" && x >= 0 && x <= 1) ? v as number[] : null;
const holeList = (v: unknown) => Array.isArray(v) && v.length <= 18 && v.every((x) => x === null || (Number.isInteger(x) && x >= 1 && x <= 20)) ? v as (number | null)[] : null;

/** Phone side: the reply checked; anything malformed is dropped (that player / round falls back to the old way). */
export function predictProfilesFromJson(value: unknown): PredictProfiles | null {
  if (!isObject(value) || !isObject(value.players) || !Array.isArray(value.rounds)) return null;
  const players: PredictProfiles["players"] = {};
  for (const [name, raw] of Object.entries(value.players)) {
    if (!isObject(raw) || !isObject(raw.model) || !isObject(raw.rates)) continue;
    const m = raw.model, byPar = isObject(m.byPar) ? m.byPar : {};
    const [p3, p4, p5] = [dist(byPar[3], OUTCOMES.length), dist(byPar[4], OUTCOMES.length), dist(byPar[5], OUTCOMES.length)];
    const putts = dist(raw.rates.putts, 4), gir = num(raw.rates.gir), fairway = num(raw.rates.fairway), daySd = num(m.daySd);
    if (!p3 || !p4 || !p5 || !putts || gir === null || fairway === null || daySd === null) continue;
    const index = num(raw.handicapIndex);
    players[name] = { handicapIndex: index,
      model: { id: name, name, byPar: { 3: p3, 4: p4, 5: p5 }, daySd, holes: num(m.holes) ?? 0, handicapIndex: num(m.handicapIndex), courseExtra: num(m.courseExtra) ?? 0, blowUpChance: num(m.blowUpChance) ?? undefined },
      rates: { gir, fairway, putts } };
  }
  const rounds = value.rounds.map((raw) => {
    const r = isObject(raw) ? raw : {};
    const par = Array.isArray(r.par) && r.par.length === 18 && r.par.every((p) => Number.isInteger(p) && p >= 3 && p <= 6) ? r.par as number[] : null;
    const holes = Object.fromEntries(Object.entries(isObject(r.holes) ? r.holes : {}).flatMap(([name, list]) => { const h = holeList(list); return h ? [[name, h]] : []; }));
    const si = r.strokeIndex;
    const strokeIndex = Array.isArray(si) && si.length === 18 && si.every((x) => Number.isInteger(x) && x >= 1 && x <= 18) && new Set(si).size === 18 ? si as number[] : null;
    return { par, rating: num(r.rating), slope: num(r.slope), strokeIndex, holes };
  });
  return { players, rounds, ...(typeof value.net === "boolean" ? { net: value.net } : {}) };
}
