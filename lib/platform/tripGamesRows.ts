import { GAMES, type GameConfig, type GameId, type HoleInput } from "./roundGames.ts";
import type { TripGame } from "./tripGames.ts";

/**
 * Saved trip games (supabase/golf_trip_games.sql → get_trip_games) as the Games tab uses them. Rows are checked before
 * use; anything malformed is dropped. Players are kept by profile id and shown by trip display name.
 */
export interface SavedTripGame {
  id: string; roundNumber: number; gameType: GameId; net: boolean; birdiesDouble: boolean; teams: number[] | null; started: boolean; mine: boolean;
  players: { profileId: string; displayName: string }[]; picks: Record<number, HoleInput>; pars: number[] | null;
  /** Play's whole setup (owner 2026-12-02, golf_trip_games_config.sql); null = an older game (net / birdies / teams only). */
  config: Partial<GameConfig> | null;
}

const num = (v: unknown, lo: number, hi: number) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
const nums = (v: unknown, n: number, lo: number, hi: number) => Array.isArray(v) && v.length === n && v.every((x) => num(x, lo, hi));

/**
 * A saved config, checked field by field: only Play's game options with sane values are kept (the money, Team / Bet
 * options and modes). `id`, `net`, `birdiesDouble` and `teams` come from the row's own columns.
 */
export function gameConfigFromJson(value: unknown): Partial<GameConfig> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const c = value as Record<string, unknown>;
  const out: Partial<GameConfig> = {};
  if (num(c.stake, 0, 10000)) out.stake = c.stake as number;
  if (nums(c.nassauStakes, 3, 0, 10000)) out.nassauStakes = c.nassauStakes as [number, number, number];
  if (nums(c.bbbStakes, 3, 0, 10000)) out.bbbStakes = c.bbbStakes as [number, number, number];
  if (nums(c.stablefordPoints, 5, -9, 20)) out.stablefordPoints = c.stablefordPoints as number[];
  if (nums(c.sixesPairs, 3, 1, 3)) out.sixesPairs = c.sixesPairs as number[];
  if (num(c.allowance, 0, 100)) out.allowance = c.allowance as number;
  for (const key of ["eaglesTriple", "carryovers", "doubles", "autoPress"] as const) if (typeof c[key] === "boolean") out[key] = c[key] as boolean;
  if (c.nassauScoring === "stroke") out.nassauScoring = "stroke";
  if (c.matchPay === "stroke") out.matchPay = "stroke";
  if (c.snakeTrack === "stats") out.snakeTrack = "stats";
  if (c.formatWinner === "match") out.formatWinner = "match";
  if (c.wolfLast === "losing") out.wolfLast = "losing";
  if (c.vegasTeams === "hole") out.vegasTeams = "hole";
  // Side games (owner 2026-12-17): a $ value each; drive / pin holes 1–18 (empty = the round's par 5s / par 3s).
  if (c.sideGames && typeof c.sideGames === "object" && !Array.isArray(c.sideGames)) {
    const s = c.sideGames as Record<string, unknown>, side: NonNullable<GameConfig["sideGames"]> = {};
    const val = (v: unknown) => (v && typeof v === "object" && num((v as Record<string, unknown>).value, 0, 10000) ? (v as Record<string, unknown>).value as number : null);
    const holes = (v: unknown) => { const h = v && typeof v === "object" ? (v as Record<string, unknown>).holes : null;
      return Array.isArray(h) && h.length <= 18 && h.every((x) => Number.isInteger(x) && x >= 1 && x <= 18) ? h as number[] : null; };
    if (val(s.greenies) !== null) side.greenies = { value: val(s.greenies)! };
    if (val(s.longestDrive) !== null && holes(s.longestDrive)) side.longestDrive = { value: val(s.longestDrive)!, holes: holes(s.longestDrive)! };
    if (val(s.closestPin) !== null && holes(s.closestPin)) side.closestPin = { value: val(s.closestPin)!, holes: holes(s.closestPin)! };
    if (Object.keys(side).length) out.sideGames = side;
  }
  if (Array.isArray(c.teamNames) && c.teamNames.length === 2 && c.teamNames.every((n) => typeof n === "string" && n.length <= 30)) out.teamNames = c.teamNames as [string, string];
  return out;
}

const isGame = (value: unknown): value is GameId => GAMES.some((g) => g.id === value);

export function savedTripGamesFromJson(value: unknown): SavedTripGame[] | null {
  if (!Array.isArray(value)) return null;
  return value.flatMap((row): SavedTripGame[] => {
    if (!row || typeof row !== "object") return [];
    const r = row as Record<string, unknown>;
    if (typeof r.id !== "string" || !Number.isInteger(r.roundNumber) || !isGame(r.gameType) || !Array.isArray(r.players)) return [];
    const players = r.players.flatMap((p) => p && typeof p === "object" && typeof (p as Record<string, unknown>).profileId === "string"
      ? [{ profileId: String((p as Record<string, unknown>).profileId), displayName: String((p as Record<string, unknown>).displayName ?? "Player") }] : []);
    const picks: Record<number, HoleInput> = {};
    if (r.picks && typeof r.picks === "object") for (const [hole, pick] of Object.entries(r.picks as Record<string, unknown>)) {
      const n = Number(hole);
      if (Number.isInteger(n) && n >= 1 && n <= 18 && pick && typeof pick === "object") picks[n] = pick as HoleInput;
    }
    const teams = Array.isArray(r.teams) && r.teams.every((t) => t === 0 || t === 1) ? r.teams as number[] : null;
    const config = gameConfigFromJson(r.config);
    const pars = Array.isArray(r.pars) && r.pars.length === 18 && r.pars.every((p) => Number.isInteger(p)) ? r.pars as number[] : null;
    return [{ id: r.id, roundNumber: r.roundNumber as number, gameType: r.gameType, net: r.net === true, birdiesDouble: r.birdiesDouble === true,
      teams, started: r.started === true, mine: r.mine === true, players, picks, pars, config }];
  });
}

/** A saved game as the Games tab's TripGame (players by display name, picks by hole index), keeping its id. */
export function tripGameFromSaved(game: SavedTripGame): TripGame & { mine: boolean } {
  return {
    key: game.id, round: game.roundNumber, players: game.players.map((p) => p.displayName), started: game.started, mine: game.mine,
    pars: game.pars,
    inputs: Array.from({ length: 18 }, (_, h) => game.picks[h + 1] ?? {}),
    // Older games (no config) counted Snake from the putts: keep that.
    config: { ...(game.config ?? (game.gameType === "snake" ? { snakeTrack: "stats" as const } : {})), id: game.gameType, net: game.net, birdiesDouble: game.birdiesDouble, ...(game.teams ? { teams: game.teams } : {}) },
  };
}

export type TripGameAction =
  | { action: "create"; round: number; requestId: string; game: { gameType: GameId; net: boolean; birdiesDouble: boolean; teams?: number[]; players: string[]; config?: Partial<GameConfig> } }
  | { action: "update"; gameId: string; patch: { teams?: number[]; started?: boolean; config?: Partial<GameConfig>; players?: string[] } }
  | { action: "pick"; gameId: string; hole: number; pick: HoleInput | null }
  | { action: "delete"; gameId: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const teamsOk = (t: unknown): t is number[] => Array.isArray(t) && t.length >= 2 && t.length <= 5 && t.every((v) => v === 0 || v === 1);
/** A config from the phone: only the checked fields, plus net / birdies double (the row's columns). */
const configFrom = (v: unknown): Partial<GameConfig> | undefined => {
  const c = gameConfigFromJson(v);
  if (!c) return undefined;
  const raw = v as Record<string, unknown>;
  return { ...c, net: raw.net === true, birdiesDouble: raw.birdiesDouble === true };
};

/** Checks a Games request body (POST /api/golf-trips/[tripId]/games). The database checks who may do it. */
export function tripGameActionFromBody(body: unknown): { ok: true; value: TripGameAction } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Invalid request." };
  const b = body as Record<string, unknown>;
  if (b.action === "create") {
    const g = b.game as Record<string, unknown> | undefined;
    if (!Number.isInteger(b.round) || (b.round as number) < 1 || (b.round as number) > 62 || typeof b.requestId !== "string" || !UUID.test(b.requestId)) return { ok: false, error: "Invalid request." };
    if (!g || !isGame(g.gameType) || !Array.isArray(g.players) || !g.players.every((p) => typeof p === "string" && UUID.test(p)) || g.players.length < 2 || g.players.length > 5) return { ok: false, error: "Pick a game and its players." };
    if (g.teams !== undefined && !teamsOk(g.teams)) return { ok: false, error: "Put each player on a team." };
    return { ok: true, value: { action: "create", round: b.round as number, requestId: b.requestId,
      game: { gameType: g.gameType, net: g.net === true, birdiesDouble: g.birdiesDouble === true, ...(g.teams ? { teams: g.teams as number[] } : {}), players: g.players as string[],
        ...(configFrom(g.config) ? { config: configFrom(g.config) } : {}) } } };
  }
  if (typeof b.gameId !== "string" || !UUID.test(b.gameId)) return { ok: false, error: "Game not found." };
  if (b.action === "update") {
    const p = b.patch as Record<string, unknown> | undefined;
    if (!p || (p.teams !== undefined && !teamsOk(p.teams)) || (p.started !== undefined && p.started !== true)) return { ok: false, error: "Invalid request." };
    if (p.players !== undefined && (!Array.isArray(p.players) || p.players.length < 2 || p.players.length > 5 || !p.players.every((x) => typeof x === "string" && UUID.test(x)))) return { ok: false, error: "Invalid request." };
    const config = p.config !== undefined ? configFrom(p.config) : undefined;
    if (p.config !== undefined && !config) return { ok: false, error: "Invalid request." };
    return { ok: true, value: { action: "update", gameId: b.gameId, patch: { ...(p.teams ? { teams: p.teams as number[] } : {}), ...(p.started ? { started: true } : {}),
      ...(config ? { config } : {}), ...(p.players ? { players: p.players as string[] } : {}) } } };
  }
  if (b.action === "pick") {
    if (!Number.isInteger(b.hole) || (b.hole as number) < 1 || (b.hole as number) > 18) return { ok: false, error: "Pick a hole from 1 to 18." };
    if (b.pick !== null && (typeof b.pick !== "object" || JSON.stringify(b.pick).length > 1000)) return { ok: false, error: "That pick couldn't be saved." };
    return { ok: true, value: { action: "pick", gameId: b.gameId, hole: b.hole as number, pick: b.pick as HoleInput | null } };
  }
  if (b.action === "delete") return { ok: true, value: { action: "delete", gameId: b.gameId } };
  return { ok: false, error: "Invalid request." };
}
