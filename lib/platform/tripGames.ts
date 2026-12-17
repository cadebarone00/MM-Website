import { normalizeCompetitor, type GolfMatchPreview } from "./golfTripPreviewFixture";
import { GAMES, gameDef, moneyByHole, scoreGame, wolvesFor, type GameConfig, type GameCourse, type GameId, type GamePlayer, type GameResult, type HoleInput } from "./roundGames";
import { holePickMissing } from "./roundScoring";
import { sideGameMoney, type SideGames } from "./sideGames";

/**
 * Golf trip → Games (owner request 2026-10-17): the same games as Play a round (lib/platform/roundGames.ts — scored by
 * the same `scoreGame`), played only with people in your group, for a round you choose, scored from the round's
 * scorecard (the leaderboard's hole scores).
 */

/** A trip game as saved: which round, the game and its options, the players (by name), each hole's extra pick, and
 *  whether the pre-round options are done (`started`). */
export interface TripGame { key: string; round: number; config: GameConfig; players: string[]; inputs: HoleInput[]; started?: boolean;
  /** The round's saved pars (saved trips); unset = the shown round's pars. */
  pars?: number[] | null }

/** Resolve only this game's own round; unavailable history stays unavailable. */
export function tripGameRound(match: GolfMatchPreview, game: TripGame): GolfMatchPreview {
  if (match.round === game.round) return game.pars?.length ? { ...match, par: game.pars } : match;
  const snapshot = match.roundStandings?.find((r) => r.round === game.round && (r.standingsRound === undefined || r.standingsRound === game.round));
  return { ...match, round: game.round, par: game.pars?.length ? game.pars : snapshot?.par ?? [], leaderboard: snapshot?.leaderboard ?? [] };
}

/** Score-derived display state; this performs no payment settlement. */
export function tripGameSettled(match: GolfMatchPreview, game: TripGame): boolean {
  if (!game.players.length || (!game.started && gameDef(game.config.id).teams && game.config.id !== "vegas")) return false;
  const round = tripGameRound(match, game);
  const holes = round.par.length;
  const completeScores = holes > 0 && gameStrokes(round, game).every((row) => row.length === holes && row.every((score) => typeof score === "number" && Number.isFinite(score) && score > 0));
  if (!completeScores) return false;
  return round.par.every((_, hole) => {
    const pick = game.inputs[hole];
    if (holePickMissing(game.config, pick)) return false;
    if (game.config.id === "bbb") return pick?.bbb?.bingo !== undefined && pick.bbb.bango !== undefined && pick.bbb.bongo !== undefined;
    if (game.config.id === "snake" && game.config.snakeTrack === "stats") return game.players.every(name => round.leaderboard.find(r => r.golfer.name === name)?.putts?.[hole] != null);
    if (legacyVegas(game)) {
      const teams = teamsOn(game, hole);
      return teams.filter(t => t === 0).length === 2 && teams.filter(t => t === 1).length === 2;
    }
    return true;
  });
}

/** Who I am on the trip: the signed-in player (matched by name), else the first player of the first match. */
export function meOn(match: GolfMatchPreview, signedInName?: string | null): string | undefined {
  const want = signedInName?.trim().toLowerCase();
  const mine = want ? match.leaderboard.find((row) => row.golfer.name.trim().toLowerCase() === want)?.golfer.name : undefined;
  if (mine) return mine;
  const first = match.matches[0];
  return (first ? normalizeCompetitor(first.left).golfers[0]?.name : undefined) ?? match.leaderboard[0]?.golfer.name;
}

/**
 * My group for the round: everyone on my tee time (when tee times split the field into groups of 2–5), otherwise the
 * players in my match (a four-ball is a group). Me first.
 */
export function groupOf(match: GolfMatchPreview, me: string): string[] {
  const myTee = match.leaderboard.find((row) => row.golfer.name === me)?.golfer.teeTime;
  const byTee = myTee ? match.leaderboard.filter((row) => row.golfer.teeTime === myTee).map((row) => row.golfer.name) : [];
  let group = byTee.length >= 2 && byTee.length <= 5 ? byTee : [];
  if (!group.length) {
    const pairing = match.matches.find((p) => [p.left, p.right].some((side) => side && normalizeCompetitor(side).golfers.some((g) => g.name === me)));
    group = pairing ? [pairing.left, pairing.right].flatMap((side) => side ? normalizeCompetitor(side).golfers.map((g) => g.name) : []) : [me];
  }
  return [me, ...group.filter((name) => name !== me)];
}

/** The game's players with handicaps (0 in preview data = unknown, as elsewhere). */
export function gamePlayers(match: GolfMatchPreview, names: string[]): GamePlayer[] {
  return names.map((name) => { const hcp = match.leaderboard.find((row) => row.golfer.name === name)?.golfer.hcp; return { name, handicap: hcp ? hcp : null }; });
}

/** Each player's hole scores from the round's scorecard; empty when the shown round isn't the game's round. */
export function gameStrokes(match: GolfMatchPreview, game: Pick<TripGame, "round" | "players">): (number | null)[][] {
  return game.players.map((name) => match.round === game.round ? [...(match.leaderboard.find((row) => row.golfer.name === name)?.holes ?? [])] : [])
    .map((holes) => match.par.map((_, h) => holes[h] ?? null));
}

/** The hole being played: the first hole someone in the game hasn't scored (the last hole once everyone's done). */
export function currentHole(strokes: (number | null)[][], holes: number): number {
  const next = Array.from({ length: holes }, (_, h) => h).find((h) => strokes.some((row) => row[h] == null));
  return next ?? holes - 1;
}

/** Holes everyone in the game has scored. */
export const holesThru = (strokes: (number | null)[][], holes: number) => Array.from({ length: holes }, (_, h) => h).filter((h) => strokes.every((row) => row[h] != null)).length;

export const gameCourse = (match: GolfMatchPreview): GameCourse => ({ par: match.par, rating: null, slope: null });

/**
 * Snake from the scorecard: on each hole, who 3-putted (most putts wins a tie; then the later player in the game).
 * Holes nobody 3-putted are left empty, so the snake stays where it was.
 */
export function snakeFromPutts(match: GolfMatchPreview, game: Pick<TripGame, "round" | "players">): HoleInput[] {
  if (match.round !== game.round) return [];
  const putts = game.players.map((name) => match.leaderboard.find((row) => row.golfer.name === name)?.putts ?? []);
  return match.par.map((_, h) => {
    let holder: number | undefined, most = 2;
    putts.forEach((row, p) => { const n = row[h]; if (n != null && n >= 3 && n >= most) { holder = p; most = n; } });
    return holder === undefined ? {} : { snake: holder };
  });
}

/** Par of the holes everyone in the game has finished (to show a team total against par). */
export const parThru = (match: GolfMatchPreview, strokes: (number | null)[][]) =>
  match.par.reduce((sum, par, h) => strokes.every((row) => row[h] != null) ? sum + par : sum, 0);

/** The teams on a hole: that hole's pick, else the last hole picked before it, else the game's starting teams. */
export function teamsOn(game: Pick<TripGame, "config" | "inputs" | "players">, hole: number): number[] {
  for (let h = hole; h >= 0; h--) if (game.inputs[h]?.teams) return game.inputs[h].teams!;
  return game.config.teams ?? game.players.map((_, i) => i < game.players.length / 2 ? 0 : 1);
}

/**
 * Vegas with teams chosen hole by hole: each finished hole is scored by Play's own Vegas (`scoreGame`) with that hole's
 * teams, and the points are added up. A hole only counts with two players on each side.
 */
export function vegasByHole(game: TripGame, players: GamePlayer[], course: GameCourse, strokes: (number | null)[][]): GameResult {
  const holes = course.par.length;
  const points = players.map(() => 0);
  let thru = 0;
  for (let h = 0; h < holes; h++) {
    if (!strokes.every((row) => row[h] != null)) continue;
    thru++;
    const teams = teamsOn(game, h);
    if (teams.filter((t) => t === 0).length !== 2 || teams.filter((t) => t === 1).length !== 2) continue;
    const only = strokes.map((row) => row.map((s, i) => i === h ? s : null));
    const result = scoreGame({ ...game.config, teams }, players, course, [0, holes], only, []);
    for (const s of result.standings) { const p = players.findIndex((pl) => pl.name === s.label); if (p >= 0) points[p] += Number(s.value.replace("+", "")) || 0; }
  }
  const signed = (n: number) => n > 0 ? `+${n}` : String(n);
  return { title: `Vegas${thru ? ` · thru ${thru}` : ""}`, standings: players.map((p, i) => ({ label: p.name, value: signed(points[i]), rank: points[i] })).sort((a, b) => b.rank - a.rank) };
}

/** Organizer → Games uses its own game list; these are the matching Play games (Coin Flip has none yet). */
/**
 * Play's games that make sense on a trip (owner rule 2026-10-22): side games only. The team formats (Scramble, Shamble,
 * Alternate Shot, Chapman) change how the round is played, which the organizer's schedule already decides, and Stroke Play /
 * Stableford repeat the trip leaderboard.
 */
export const NOT_ON_TRIPS: GameId[] = ["stroke", "stableford", "scramble", "shamble", "alternate", "chapman"];
export const TRIP_GAMES = GAMES.filter((game) => !NOT_ON_TRIPS.includes(game.id));

/** The one-ball formats: the side plays one ball, so no one has their own score to bet on. */
const ONE_BALL = ["Scramble", "Alternate Shot", "Chapman"];
/** Games that would be a second match against the trip's own in a match play round. */
const SECOND_MATCH: GameId[] = ["match", "nassau", "bestball"];

/**
 * Games left out for a round because they'd clash with the trip (owner 2026-12-10): always NOT_ON_TRIPS; a match play
 * round also leaves out Match Play, Nassau and Best Ball; a one-ball round (Scramble, Alternate Shot, Chapman) leaves out
 * every game. `comp` = the round's competition settings (null / missing = not a competition round).
 */
export function tripGamesHidden(comp: { format?: string; matchType?: string } | null | undefined): GameId[] {
  if (comp?.format && ONE_BALL.includes(comp.format)) return GAMES.map((g) => g.id);
  return [...NOT_ON_TRIPS, ...(comp?.matchType === "Match Play" ? SECOND_MATCH : [])];
}

/** A one-ball round: no games at all. */
export const noTripGames = (comp: { format?: string } | null | undefined) => !!comp?.format && ONE_BALL.includes(comp.format);

/** The group's P&L leaderboard (owner 2026-12-10): each player's total $ across these games, best first. */
export function groupPnl(players: string[], games: { players: string[] }[], results: (GameResult | null)[]): { name: string; money: number }[] {
  return players.map((name) => ({ name, money: Math.round(games.reduce((a, g, i) => a + (myTripMoney(results[i], g.players, name) ?? 0), 0) * 100) / 100 }))
    .sort((a, b) => b.money - a.money);
}

export const ORGANIZER_GAME_TO_PLAY: Record<string, GameId> = { skins: "skins", "match-play": "match", "9-point": "nines", wolf: "wolf", vegas: "vegas", "round-robin": "sixes" };

/**
 * The games the organizer put on a round, as my group's games (owner request 2026-10-19): every group plays its own
 * copy, with as many of the group as the game takes (me first). Games already made for that round, game and players
 * aren't made again. A game that can't fit the group is skipped.
 */
export function organizerGames(allocations: Record<string, GameId[]> | undefined, group: string[], existing: TripGame[],
  /** The round's competition settings: a game switched on before the round's format changed to one it clashes with isn't
   *  made (owner 2026-12-10). */
  compOf?: (round: number) => { format?: string; matchType?: string } | null | undefined): TripGame[] {
  const same = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join("|") === [...b].sort().join("|");
  return Object.entries(allocations ?? {}).flatMap(([round, ids]) => ids.filter((id) => !(compOf ? tripGamesHidden(compOf(Number(round))) : NOT_ON_TRIPS).includes(id)).flatMap((id): TripGame[] => {
    const def = gameDef(id);
    const size = [...def.players].sort((a, b) => b - a).find((n) => n <= group.length);
    if (!size) return [];
    const players = group.slice(0, size);
    if (existing.some((g) => g.round === Number(round) && g.config.id === id && same(g.players, players))) return [];
    return [{ key: `organizer-${round}-${id}`, round: Number(round), players, inputs: [], started: !(def.teams && id !== "vegas"),
      config: { id, net: false, birdiesDouble: false, ...(def.teams ? { teams: players.map((_, i) => i < players.length / 2 ? 0 : 1) } : {}) } }];
  }));
}

/** Games that still need something before teeing off: picking teams (Vegas picks teams hole by hole instead). */
export const tripGameNeedsSetup = (id: GameId) => gameDef(id).teams && id !== "vegas";

/**
 * Small tidy-ups to Play's standings for the trip card: Match Play's extra line repeats the leader (dropped), and team
 * stroke totals (Best Ball and the team formats) show to par, like Stroke Play.
 */
export function tidyTripGameResult(result: GameResult, id: GameId, parSoFar: number): GameResult {
  const repeats = (id === "match" || id === "nassau") && result.note && result.standings.some((s) => s.label && result.note!.startsWith(s.label));
  const teamTotal = id === "bestball" || id === "scramble" || id === "shamble" || id === "alternate" || id === "chapman";
  const toPar = (n: number) => n === parSoFar ? "E" : n > parSoFar ? `+${n - parSoFar}` : String(n - parSoFar);
  return { ...result, note: repeats ? undefined : result.note,
    standings: teamTotal ? result.standings.map((s) => /^\d+$/.test(s.value) ? { ...s, value: `${s.value} (${toPar(Number(s.value))})` } : s) : result.standings };
}

/** An older Vegas trip game whose teams were picked hole by hole with the trip's arrows (inputs[h].teams). */
export const legacyVegas = (game: Pick<TripGame, "config" | "inputs">) => game.config.id === "vegas" && game.inputs.some((i) => i?.teams);

/** The game's hole picks as Play scores them: Snake "From Stats" from the players' putts, otherwise what was tapped. */
export function tripGameInputs(match: GolfMatchPreview, game: TripGame): HoleInput[] {
  return game.config.id === "snake" && game.config.snakeTrack === "stats" ? snakeFromPutts(match, game) : game.inputs;
}

/**
 * A trip game's standings and money, scored exactly like Play (owner 2026-12-02), for the Games screen. Null until its
 * round has scores to show.
 */
/** A trip game's side games with their holes filled in: no holes saved = every par 5 (drive) / par 3 (pin) of the round. */
export function tripSideGamesOf(game: Pick<TripGame, "config">, par: (number | null)[]): SideGames | undefined {
  const side = game.config.sideGames;
  if (!side) return undefined;
  const parHoles = (want: number) => par.flatMap((p, i) => (p === want ? [i + 1] : []));
  return {
    ...(side.greenies ? { greenies: side.greenies } : {}),
    ...(side.longestDrive ? { longestDrive: { ...side.longestDrive, holes: side.longestDrive.holes.length ? side.longestDrive.holes : parHoles(5) } } : {}),
    ...(side.closestPin ? { closestPin: { ...side.closestPin, holes: side.closestPin.holes.length ? side.closestPin.holes : parHoles(3) } } : {}),
  };
}

/** Side games played on their own, with no game (kept on a plain Stroke Play row; trips never offer Stroke Play itself). */
export const isSideOnly = (game: Pick<TripGame, "config">) => game.config.id === "stroke" && !!game.config.sideGames;

export function tripGameResult(match: GolfMatchPreview, game: TripGame): GameResult | null {
  const result = isSideOnly(game) ? null : mainTripGameResult(match, game);
  // Side games (owner 2026-12-17): greenie / drive / pin $ added into each player's money.
  const round = tripGameRound(match, game);
  const side = sideGameMoney(tripSideGamesOf(game, round.par), game.players.length, round.par.map((p) => p ?? 4), [0, round.par.length], tripGameInputs(round, game));
  if (!side || !side.total.some((x) => x !== 0)) return result;
  const base = result ?? { title: isSideOnly(game) ? "Side Games" : gameDef(game.config.id).name, standings: [] };
  return { ...base, playerMoney: game.players.map((_, i) => (base.playerMoney?.[i] ?? 0) + side.total[i]) };
}

/**
 * My money on each hole of a trip game (owner 2026-12-17: the game card's basic scorecard, only me): the game's $ plus
 * greenie / drive / pin $, null where nothing changed hands. Null when I'm not in it or there's no money at all.
 */
export function tripMoneyByHole(match: GolfMatchPreview, game: TripGame, me: string): (number | null)[] | null {
  const seat = game.players.indexOf(me);
  if (seat < 0) return null;
  const round = tripGameRound(match, game);
  const holes = round.par.length;
  if (!holes) return null;
  const strokes = gameStrokes(round, game);
  const inputs = tripGameInputs(round, game);
  const main = isSideOnly(game) || legacyVegas(game) ? null
    : moneyByHole(game.config, gamePlayers(round, game.players), gameCourse(round), [0, holes], strokes, inputs);
  const side = sideGameMoney(tripSideGamesOf(game, round.par), game.players.length, round.par.map((p) => p ?? 4), [0, holes], inputs);
  if (!main && !side) return null;
  return Array.from({ length: holes }, (_, h) => {
    const a = main?.[seat]?.[h] ?? null, b = side?.byHole[seat]?.[h] ?? null;
    return a == null && b == null ? null : (a ?? 0) + (b ?? 0);
  });
}

function mainTripGameResult(match: GolfMatchPreview, game: TripGame): GameResult | null {
  const round = tripGameRound(match, game);
  const holes = round.par.length;
  if (!holes || !round.leaderboard.length) return null;
  const strokes = gameStrokes(round, game);
  if (!strokes.some((row) => row.some((s) => s != null))) return null;
  const players = gamePlayers(round, game.players);
  if (legacyVegas(game)) return vegasByHole(game, players, gameCourse(round), strokes);
  return tidyTripGameResult(scoreGame(game.config, players, gameCourse(round), [0, holes], strokes, tripGameInputs(round, game)), game.config.id, parThru(round, strokes));
}

/** Who is the Wolf on each hole (Who's Losing can change the last holes), like Play's Wolf card. */
export function tripWolves(match: GolfMatchPreview, game: TripGame): number[] {
  if (game.config.id !== "wolf") return [];
  const round = tripGameRound(match, game);
  const holes = round.par.length || 18;
  return wolvesFor(game.config, gamePlayers(round, game.players), { ...gameCourse(round), par: round.par.length ? round.par : Array(18).fill(4) }, [0, holes], gameStrokes(round, game), game.inputs);
}

/** My money in a game (null = no money in it yet). */
export function myTripMoney(result: GameResult | null, players: string[], me: string): number | null {
  const i = players.indexOf(me);
  const n = i >= 0 ? result?.playerMoney?.[i] : undefined;
  return typeof n === "number" ? n : null;
}
