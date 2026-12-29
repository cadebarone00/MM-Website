import { buildPlayerModel, modelIndexes, OUTCOMES, rookieShifts, sameCourse, shifted, type CourseKey, type PlayerModel } from "./predictModel";
import type { PlayerCard } from "./predictHoles";
import { playerRates, type Rates } from "./predictStats";
import type { ProfileHistoryRound } from "./playerRoundsRows";
import type { RoundConditions } from "./weather/types.ts";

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
  /** `atRound` (owner 2026-12-17): per trip round, the profile with that course's rounds counting 3x; null = never played it. */
  players: Record<string, { /** Past points beyond scoring, per match (owner 2026-12-29). */ pointsEdge?: number; handicapIndex: number | null; model: PlayerModel; rates: Rates; atRound?: ({ model: PlayerModel; rates: Rates } | null)[] }>;
  /** `strokeIndex`: each hole's handicap (1 = hardest), null when the course library doesn't have all 18. */
  rounds: { par: number[] | null; rating: number | null; slope: number | null; strokeIndex?: number[] | null; holes: Record<string, (number | null)[]>; /** Stats off for the round (owner 2026-12-09). */ stats?: false;
    /** What each player tapped, and where their round stands (owner 2026-12-29); server only. */ cards?: Record<string, PlayerCard>;
    /** The round's random par 4s / 5s for Hole Bets (predictHoles.ts); unset = its pars aren't confirmed yet. */ fairwayHoles?: number[];
    /** Golf-hours forecast (owner 2026-12-17); unset = none (more than ~7 days out, outside the US, no location). */ weather?: RoundConditions }[];
}

export interface PredictMember { name: string; rounds: ProfileHistoryRound[]; handicapIndex: number | null; pointsEdge?: number }

/** Server side: each member's profile from their saved rounds. */
/** `asOf`: when the odds are for (ms); each round counts by its age then (owner 2026-12-15). */
/** `courses`: each trip round's course (owner 2026-12-17); a player who has played one gets that round's own profile.
 *  `tripId`: this trip's submitted rounds count 3x (TRIP_ROUND_WEIGHT). `net`: the trip plays net (the rookie rule's gap). */
export function predictPlayers(members: PredictMember[], asOf: number = Date.now(), courses: CourseKey[] = [], tripId: string | null = null, net = false): PredictProfiles["players"] {
  const indexes = modelIndexes(members); // no rounds and no handicap = the trip's average (owner 2026-12-20)
  const own = members.map((m, i) => buildPlayerModel(m.name, m.name, m.rounds, indexes[i], asOf, { tripId }));
  const shifts = rookieShifts(members.map((m, i) => ({ model: own[i], rounds: m.rounds })), net); // owner 2026-12-29
  return Object.fromEntries(members.map((m, i) => {
    const index = indexes[i], model = shifted(own[i], shifts[i]);
    const atRound = courses.map((course) => m.rounds.some((r) => sameCourse(r, course))
      ? { model: shifted(buildPlayerModel(m.name, m.name, m.rounds, index, asOf, { course, tripId }), shifts[i]), rates: playerRates(m.rounds, index, asOf, { course, tripId }) }
      : null);
    return [m.name, { handicapIndex: m.handicapIndex, model, rates: playerRates(m.rounds, index, asOf, { tripId }), ...(m.pointsEdge ? { pointsEdge: m.pointsEdge } : {}),
      ...(atRound.some(Boolean) ? { atRound } : {}) }];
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
  // One profile (model + rates) checked; null when malformed.
  const profileOf = (name: string, raw: unknown) => {
    if (!isObject(raw) || !isObject(raw.model) || !isObject(raw.rates)) return null;
    const m = raw.model, byPar = isObject(m.byPar) ? m.byPar : {};
    const [p3, p4, p5] = [dist(byPar[3], OUTCOMES.length), dist(byPar[4], OUTCOMES.length), dist(byPar[5], OUTCOMES.length)];
    const putts = dist(raw.rates.putts, 4), gir = num(raw.rates.gir), fairway = num(raw.rates.fairway), daySd = num(m.daySd);
    if (!p3 || !p4 || !p5 || !putts || gir === null || fairway === null || daySd === null) return null;
    return { model: { id: name, name, byPar: { 3: p3, 4: p4, 5: p5 }, daySd, holes: num(m.holes) ?? 0, handicapIndex: num(m.handicapIndex), courseExtra: num(m.courseExtra) ?? 0, blowUpChance: num(m.blowUpChance) ?? undefined } as PlayerModel,
      rates: { gir, fairway, putts } };
  };
  for (const [name, raw] of Object.entries(value.players)) {
    const main = profileOf(name, raw);
    if (!main || !isObject(raw)) continue;
    const atRound = Array.isArray(raw.atRound) && raw.atRound.length <= 40 ? raw.atRound.map((x) => profileOf(name, x)) : null;
    players[name] = { handicapIndex: num(raw.handicapIndex), ...(num(raw.pointsEdge) ? { pointsEdge: Math.max(-0.5, Math.min(0.5, num(raw.pointsEdge)!)) } : {}), ...main, ...(atRound?.some(Boolean) ? { atRound } : {}) };
  }
  const rounds = value.rounds.map((raw) => {
    const r = isObject(raw) ? raw : {};
    const par = Array.isArray(r.par) && r.par.length === 18 && r.par.every((p) => Number.isInteger(p) && p >= 3 && p <= 6) ? r.par as number[] : null;
    const holes = Object.fromEntries(Object.entries(isObject(r.holes) ? r.holes : {}).flatMap(([name, list]) => { const h = holeList(list); return h ? [[name, h]] : []; }));
    const si = r.strokeIndex;
    const strokeIndex = Array.isArray(si) && si.length === 18 && si.every((x) => Number.isInteger(x) && x >= 1 && x <= 18) && new Set(si).size === 18 ? si as number[] : null;
    const w = isObject(r.weather) ? r.weather : null, wind = num(w?.windMph), rain = num(w?.rainChance), temp = num(w?.tempF);
    const weather = wind !== null && rain !== null && temp !== null ? { weather: { windMph: wind, rainChance: rain, tempF: temp } } : {};
    return { par, rating: num(r.rating), slope: num(r.slope), strokeIndex, holes, ...weather };
  });
  return { players, rounds, ...(typeof value.net === "boolean" ? { net: value.net } : {}) };
}
