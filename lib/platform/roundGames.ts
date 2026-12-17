import { scorePressRound, type PressDecision } from "../games/pressRound.ts";
import { BALATA_PRESS_SUMMARY } from "../games/balataPressContent.ts"; // one shared source for the rules wording (website + app)
/**
 * Play a round → games. Plain scoring rules for every game a group can play, so they're easy to test.
 * Players are indexes into the group (0 = the scorekeeper). Holes are 0-based; only holes in `range` are played.
 * A hole counts once every player has a score on it (`null` = not played yet).
 *
 * Points games use one model: when a side wins a hole, each winner takes 1 point from each loser (so points add up to
 * zero across the group). "Birdies double points" doubles a hole's points when the winning score is birdie or better;
 * "Eagles triple" triples them for eagle or better.
 *
 * Stakes (Play a round, owner request 2026-11-21): with `stake` set, each standing also shows money up / down, always
 * adding up to zero across the group — points / skins / strokes are settled between every pair of players. Money is
 * only shown; nothing is paid in the app.
 */

export type GameId =
  | "stroke" | "stableford" | "match" | "nassau" | "bestball" | "skins" | "wolf" | "vegas" | "daytona"
  | "balata_press" | "bbb" | "nines" | "sixes" | "snake" | "scramble" | "shamble" | "alternate" | "chapman";

export interface GameDef {
  id: GameId;
  name: string;
  /** One line for the setup screen. */
  blurb: string;
  /** Group sizes the game works for. */
  players: number[];
  /** Two teams picked in setup (2v2 games and team formats). */
  teams: boolean;
  /** Team formats aren't own ball, so the round can't count toward a handicap. */
  teamFormat: boolean;
  /** Points game: offers "Birdies double points". */
  points: boolean;
  /** An extra tap per hole while playing. */
  holeInput?: "wolf" | "daytona" | "bbb" | "snake";
}

export const GAMES: GameDef[] = [
  { id: "stroke", name: "Stroke Play", blurb: "Lowest total wins.", players: [2, 3, 4, 5], teams: false, teamFormat: false, points: false },
  { id: "stableford", name: "Stableford", blurb: "Points for each hole: par 2, birdie 3, eagle 4. Most points wins.", players: [2, 3, 4, 5], teams: false, teamFormat: false, points: true },
  { id: "match", name: "Match Play", blurb: "Win holes, not strokes. 1 v 1, or 2 v 2 best ball.", players: [2, 4], teams: true, teamFormat: false, points: false },
  { id: "nassau", name: "Nassau", blurb: "Three bets: front 9, back 9 and overall, won by match play (holes) or stroke play (strokes). 1 v 1, or 2 v 2 best ball.", players: [2, 4], teams: true, teamFormat: false, points: false },
  { id: "bestball", name: "Best Ball", blurb: "2 v 2. Each team's best score on each hole counts.", players: [4], teams: true, teamFormat: false, points: false },
  { id: "skins", name: "Skins", blurb: "Outright low score wins the hole's skin. Ties carry over. Everyone puts in the same amount; the pot is split across the skins won.", players: [2, 3, 4, 5], teams: false, teamFormat: false, points: true },
  { id: "wolf", name: "Wolf", blurb: "The Wolf rotates. Each hole they pick a partner or go Lone Wolf. Win the hole and you get a point from each player you beat.", players: [4, 5], teams: false, teamFormat: false, points: true, holeInput: "wolf" },
  { id: "vegas", name: "Vegas", blurb: "2 v 2. Team scores make a 2-digit number (4 and 5 = 45). Low number wins the difference. A birdie flips the other team's number (45 becomes 54).", players: [4], teams: true, teamFormat: false, points: true },
  { id: "daytona", name: "Daytona", blurb: "Left pair v right pair, best ball. The middle player can't lose, and wins from everyone with the outright low.", players: [5], teams: false, teamFormat: false, points: true, holeInput: "daytona" },
  { id: "bbb", name: "Bingo Bango Bongo", blurb: "A point each for first on the green (Bingo), closest once all are on (Bango), and first in (Bongo). Each has its own $, won from every other player.", players: [2, 3, 4, 5], teams: false, teamFormat: false, points: true, holeInput: "bbb" },
  { id: "nines", name: "Nines (5-3-1)", blurb: "9 points a hole: 5 for low, 3 for middle, 1 for high.", players: [3], teams: false, teamFormat: false, points: true },
  { id: "sixes", name: "Sixes", blurb: "2 v 2 best ball. Partners change every third of the round (6 holes, or 3 on 9 holes). Ties carry while the partners stay the same.", players: [4], teams: false, teamFormat: false, points: true },
  { id: "snake", name: "Snake", blurb: "Every 3-putt adds to the pot. Whoever 3-putted last holds the snake and pays the pot to everyone else.", players: [2, 3, 4, 5], teams: false, teamFormat: false, points: false, holeInput: "snake" },
  { id: "scramble", name: "Scramble", blurb: "Team picks the best shot every time. Enter the team score for any one player.", players: [2, 3, 4, 5], teams: true, teamFormat: true, points: false },
  { id: "shamble", name: "Shamble", blurb: "Best drive, then everyone plays their own ball. Team's best score counts.", players: [2, 3, 4, 5], teams: true, teamFormat: true, points: false },
  { id: "alternate", name: "Alternate Shot", blurb: "Partners take turns hitting one ball. Enter the team score for either player.", players: [2, 4], teams: true, teamFormat: true, points: false },
  { id: "chapman", name: "Chapman", blurb: "Both drive, swap balls, pick one, then alternate. Enter the team score for either player.", players: [2, 4], teams: true, teamFormat: true, points: false },
];

const balataPressDef: GameDef = { id: "balata_press", name: "Balata Press", blurb: BALATA_PRESS_SUMMARY, players: [2, 4], teams: true, teamFormat: false, points: false };
export const gameDef = (id: GameId) => id === "balata_press" ? balataPressDef : GAMES.find((game) => game.id === id)!;
export const gamesFor = (players: number) => GAMES.filter((game) => game.players.includes(players));

export interface GameConfig {
  id: GameId;
  /** Trip group games (owner 2026-12-17): greenies / longest drive / closest to the pin played alongside the game.
   *  Empty `holes` = every par 5 (drive) / par 3 (pin) of the round. Play keeps its side games on the round setup. */
  sideGames?: import("./sideGames.ts").SideGames;
  /** Use handicap strokes (net) instead of gross. */
  net: boolean;
  birdiesDouble: boolean;
  /** Eagle or better triples a hole's points (wins over birdies double on that hole). */
  eaglesTriple?: boolean;
  /** Team 0 or 1 for each player (games with `teams`). */
  teams?: number[];
  /** Net games: % of each course handicap used (100 when missing). */
  allowance?: number;
  /** Skins: tied holes carry over (true when missing); off = a tied hole's skin is dead. */
  carryovers?: boolean;
  /** $ per point / skin / stroke / match (missing or 0 = no money). */
  stake?: number;
  /** Nassau: $ for front, back and overall (wins over `stake`). */
  nassauStakes?: [number, number, number];
  /** Scramble / Shamble 2 v 2 (owner 2026-12-01): "match" = won by holes, $ per win; missing = stroke play, $ per stroke. */
  formatWinner?: "match";
  /** Snake tracking (owner 2026-12-01): "stats" = 3-putts come from each player's putts (3+); missing = tapped by hand each hole. */
  snakeTrack?: "stats";
  /** Match Play pay (owner 2026-12-01): "stroke" = $ per stroke on the totals (best ball for 2 v 2); missing = $ per match (holes). */
  matchPay?: "stroke";
  /** Nassau winner by (owner 2026-12-01): "stroke" = lowest strokes (best ball for 2 v 2) per nine / overall; missing = match play (holes up). */
  nassauScoring?: "stroke";
  /** Bingo Bango Bongo (owner 2026-12-01): $ per Bingo (first on) / Bango (closest) / Bongo (first in), each won from every other player. */
  bbbStakes?: [number, number, number];
  /** Stableford custom points (owner 2026-12-01, Change Points): eagle or better, birdie, par, bogey, double or worse. Missing = standard. */
  stablefordPoints?: number[];
  /** Nassau: a new bet starts whenever a side goes 2 down in a nine (presses can press). */
  autoPress?: boolean;
  /** Mid-round doubles: the scorekeeper can double a hole (HoleInput.doubled) in points games and Skins. */
  doubles?: boolean;
  /** Wolf (owner 2026-11-30): "losing" = on the holes after the last full rotation, the player lowest in points is the Wolf. Missing = keep the order. */
  wolfLast?: "losing";
  /** Vegas teams (owner 2026-12-01): "hole" = the left pair is picked on each hole (HoleInput.vegasLeft); missing = teams set at the start. */
  vegasTeams?: "hole";
  /** Sixes (owner 2026-12-01): who partners the first player in each third (1st / 2nd / 3rd 1/3), by playing position 1–3. Missing = 1, 2, 3. */
  sixesPairs?: number[];
  /** Team games: names for team 1 and team 2 (blank = the players' names, "Cam & Jake"). Owner 2026-11-30. */
  teamNames?: [string, string];
  /**
   * Team games' money (owner 2026-11-30), per player: Nassau = front / back / overall, Total = the whole round. Each 9 / the
   * 18 goes to the team that won more holes (Match Play, Nassau), had the lower team score (Best Ball and the team formats)
   * or more Vegas points; a tie pushes. Wins over `stake` / `nassauStakes` for team games.
   */
  teamBet?: { kind: "nassau"; front: number; back: number; overall: number } | { kind: "total"; amount: number };
}

/**
 * Birdies Double / Eagles Triple: points games only, never Skins (a pot split between the skins won) or Nines (a hole's
 * multiplier would pay 2nd place for someone else's birdie) (owner 2026-12-01).
 */
export const hasBonuses = (id: GameId | "" | null | undefined): boolean => !!id && gameDef(id).points && id !== "skins" && id !== "nines" && id !== "bbb" && id !== "stableford";
/** The Double Bet button (Allow Doubles): points games except Skins and Daytona (owner 2026-12-01); Nines keeps it. */
export const allowsDoubles = (id: GameId | "" | null | undefined): boolean => !!id && gameDef(id).points && id !== "skins" && id !== "daytona" && id !== "bbb" && id !== "stableford";

/** What a game's stake is counted in, for the setup screen ("$ per person"). */
export function stakeUnit(id: GameId): string {
  if (id === "skins") return "person";
  if (id === "stroke" || id === "bestball" || id === "scramble" || id === "shamble" || id === "alternate" || id === "chapman") return "stroke";
  if (id === "match" || id === "nassau") return "match";
  if (id === "snake") return "3-putt";
  if (id === "sixes") return "hole win";
  return "point";
}

/** The extra tap per hole (by hole index). */
export interface HoleInput {
  /** Choice and scores it was made against; score or team corrections require a new choice. */
  balataPress?: PressDecision;
  /** Wolf: the Wolf's partner, or null for Lone Wolf. Undefined = not picked yet (hole doesn't score). */
  wolfPartner?: number | null;
  /** Daytona: who stood where on the tee. */
  daytona?: { left: [number, number]; middle: number; right: [number, number] };
  /** Vegas with teams picked each hole: the left pair (the other two are the right pair). */
  vegasLeft?: number[];
  /** Snake: who 3-putted on this hole, in order (the last one holds the snake). Older rounds have `snake` (one player). */
  snakePutts?: number[];
  bbb?: { bingo?: number; bango?: number; bongo?: number };
  /** Snake: who 3-putted last on this hole (none = undefined). */
  snake?: number;
  /** Team 0 or 1 for each player on this hole (Golf trip → Vegas picks teams hole by hole). */
  teams?: number[];
  /** Mid-round double: this hole's points / skins count twice (when the game allows doubles). */
  doubled?: boolean;
  /** Side games (lib/platform/sideGames.ts): the greenie's winner (null = carry over), longest drive, closest to the pin. */
  greenie?: number | null;
  longestDrive?: number;
  closestPin?: number;
}

export interface GamePlayer {
  name: string; /** Handicap index, for net games. */ handicap: number | null;
  /** The player's own tee rating / slope when it differs from the round's (net strokes use it). */
  tee?: { rating: number | null; slope: number | null } | null;
}
export interface GameCourse { par: number[]; strokeIndex?: (number | null)[]; rating: number | null; slope: number | null;
  /** The whole round's holes, for handicap strokes (owner 2026-12-10 Play check): a game played over part of the round (a
   *  mid-round game change) still gets the round's strokes on its holes, so the earlier game's money never moves. */
  handicapRange?: [number, number]; playOrder?: number[] }

export interface GameStanding {
  label: string;
  /** What shows next to the name ("+3", "2 UP", "38 pts", "72"). */
  value: string;
  /** Sort key: higher is better. */
  rank: number;
  /** $ up (+) or down (−) when the game has a stake. */
  money?: number;
}
export interface GameResult { title: string; standings: GameStanding[]; /** One line under the standings (e.g. "Snake: Cam"). */ note?: string;
  /** $ up / down for each player (by index) when the game has a stake and it can be split per player. */ playerMoney?: number[] }

/** The Wolf on a hole: rotates through the group in order, starting with player 1 on the first hole played. */
export const wolfFor = (hole: number, range: [number, number], players: number) => (hole - range[0]) % players;
/** The first leftover hole: holes from here on come after the last full Wolf rotation (5 players, 18 holes → hole 16). */
export const wolfLeftoverFrom = (range: [number, number], players: number) => range[1] - ((range[1] - range[0]) % players);
/** The Wolf for every hole in the range (by hole index), with "Who's Losing" on the leftover holes. */
export function wolvesFor(config: GameConfig, players: GamePlayer[], course: GameCourse, range: [number, number], strokes: (number | null)[][], inputs: HoleInput[] = []): number[] {
  const out: number[] = [];
  scoreGame(config, players, course, range, strokes, inputs, out);
  return out;
}

/** Sixes partners for a hole: A+B v C+D, then A+C v B+D, then A+D v B+C, changing every third of the round. */
/** Which third of the round a hole is in (0–2): 6 holes each on 18, 3 each on 9. */
export const sixesThird = (hole: number, range: [number, number]) => Math.min(2, Math.floor((hole - range[0]) / ((range[1] - range[0]) / 3)));

/** Sixes sides for a hole: the first player and their partner for that third v the other two. */
export function sixesTeams(hole: number, range: [number, number], pairs?: number[]): [number[], number[]] {
  const third = sixesThird(hole, range);
  const partner = [1, 2, 3].includes(pairs?.[third] ?? 0) ? pairs![third] : third + 1;
  return [[0, partner], [1, 2, 3].filter((i) => i !== partner)];
}

/** Course handicap: index × slope / 113 + (rating − par), rounded; just the index when the tee has no rating. Halved for 9 holes. */
export function courseHandicap(index: number, course: GameCourse, range: [number, number], allowance = 100): number {
  const par = course.par.reduce((sum, p) => sum + p, 0);
  const full = course.rating != null && course.slope != null ? index * course.slope / 113 + (course.rating - par) : index;
  return Math.round((range[1] - range[0] === 9 ? full / 2 : full) * allowance / 100);
}

/** Money when every pair of players settles the difference of their counts at `stake` each (higher count wins). */
export const pairwiseMoney = (counts: number[], stake: number) => counts.map((c) => stake * counts.reduce((sum, other) => sum + (c - other), 0));
const withMoney = (standings: GameStanding[], money: number[] | null, order: number[]) =>
  money ? standings.map((s, i) => ({ ...s, money: money[order[i]] })) : standings;

/** Handicap strokes a player gets on each hole in range: spread by stroke index (hardest first), more than one when needed. */
export function strokesReceived(handicap: number, course: GameCourse, range: [number, number]): number[] {
  const holes = Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i);
  const order = [...holes].sort((a, b) => (course.strokeIndex?.[a] ?? a + 1) - (course.strokeIndex?.[b] ?? b + 1));
  const n = holes.length, abs = Math.abs(handicap), sign = Math.sign(handicap);
  const out = new Array<number>(course.par.length).fill(0);
  order.forEach((hole, rank) => {
    // Plus handicaps give strokes back on the easiest holes.
    const extra = sign >= 0 ? rank < abs % n : rank >= n - (abs % n);
    out[hole] = sign * (Math.floor(abs / n) + (extra ? 1 : 0));
  });
  return out;
}

const lowest = (values: number[]) => Math.min(...values);
const outrightLow = (values: number[]) => { const low = lowest(values); return values.filter((v) => v === low).length === 1 ? values.indexOf(low) : -1; };
const signed = (n: number) => n > 0 ? `+${n}` : String(n);

/**
 * Scores a game. `strokes[player][hole]` are gross scores (null = not entered). Holes where anyone is missing a score
 * are skipped, so standings are live "thru" the holes everyone has finished.
 */
/**
 * Money rounded to cents that still adds to exactly $0 (owner 2026-12-10 money check: a pot split three ways left a
 * cent over). The leftover cent(s) go to the biggest winner.
 */
export function balancedCents(money: number[]): number[] {
  const out = money.map((x) => Math.round(x * 100) / 100);
  const left = Math.round(out.reduce((a, b) => a + b, 0) * 100);
  if (left === 0) return out;
  const top = out.indexOf(Math.max(...out));
  out[top] = Math.round((out[top] * 100 - left)) / 100;
  return out.map((x) => x + 0);
}

/** Each player's handicap strokes per hole for a game (net only): their own tee's rating when they have one, over the
 *  whole round's holes (`course.handicapRange`). Shared by the game, its recap and match recap so they always agree. */
export function receivedStrokes(config: Pick<GameConfig, "net" | "allowance">, players: GamePlayer[], course: GameCourse, range: [number, number]): number[][] {
  const hRange = course.handicapRange ?? range;
  return players.map((p) => config.net && p.handicap != null ? strokesReceived(courseHandicap(p.handicap, p.tee?.rating != null && p.tee.slope != null ? { ...course, rating: p.tee.rating, slope: p.tee.slope } : course, hRange, config.allowance ?? 100), course, hRange) : new Array<number>(course.par.length).fill(0));
}

export function scoreGame(config: GameConfig, players: GamePlayer[], course: GameCourse, range: [number, number],
  strokes: (number | null)[][], inputs: HoleInput[] = [], wolvesOut?: number[]): GameResult {
  const def = gameDef(config.id);
  const n = players.length;
  const received = receivedStrokes(config, players, course, range);
  const holes = Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i).filter((h) => strokes.every((row) => row[h] != null));
  const score = (p: number, h: number) => (strokes[p][h] as number) - received[p][h];
  const teams = config.teams ?? players.map((_, i) => (i < n / 2 ? 0 : 1));
  const side = (t: number) => players.map((_, i) => i).filter((i) => teams[i] === t);
  /** Vegas sides on a hole: the left pair picked that hole (each-hole teams), else the teams set at the start. */
  const vegasSides = (h: number): [number[], number[]] | null => {
    if (config.vegasTeams !== "hole") return [side(0), side(1)];
    const left = (inputs[h]?.vegasLeft ?? []).filter((i) => i >= 0 && i < n);
    if (left.length !== 2) return null;
    return [left, players.map((_, i) => i).filter((i) => !left.includes(i))];
  };
  const sideName = (members: number[]) => {
    const named = members.length ? config.teamNames?.[teams[members[0]] ?? 0]?.trim() : "";
    return named || members.map((i) => players[i].name).join(" & ");
  };
  const best = (members: number[], h: number) => lowest(members.map((p) => score(p, h)));
  // A hole's multiplier: eagles triple / birdies double for the winning score, times 2 when the hole was doubled mid-round.
  const bonuses = hasBonuses(config.id);
  const birdie = (value: number, h: number) => (bonuses && config.eaglesTriple && value <= course.par[h] - 2 ? 3 : bonuses && config.birdiesDouble && value <= course.par[h] - 1 ? 2 : 1)
    * (config.doubles && allowsDoubles(config.id) && inputs[h]?.doubled ? 2 : 1);
  const stake = config.stake && config.stake > 0 ? config.stake : 0;
  /** Standings sorted best first, each with its $ when there's a stake (`counts` higher = better, settled pairwise). */
  const ranked = (title: string, rows: GameStanding[], counts: number[] | null, note?: string): GameResult => {
    const money = stake && counts ? pairwiseMoney(counts, stake) : null;
    const order = rows.map((_, i) => i).sort((a, b) => rows[b].rank - rows[a].rank);
    // Rows are players unless the game ranks sides (team formats).
    return { title, note, standings: withMoney(order.map((i) => rows[i]), money, order), ...(money && rows.length === n ? { playerMoney: money } : {}) };
  };
  const points = new Array<number>(n).fill(0);
  /** Each winner takes `each` points from each loser. */
  const pay = (winners: number[], losers: number[], each: number) => {
    for (const w of winners) for (const l of losers) { points[w] += each; points[l] -= each; }
  };
  // Zero-sum points: each point is already won from someone, so it's worth the stake as it stands.
  const pointStandings = (title: string, note?: string): GameResult => {
    const order = players.map((_, i) => i).sort((a, b) => points[b] - points[a]);
    const money = stake ? points.map((p) => p * stake) : null;
    return { title, note, standings: withMoney(order.map((i) => ({ label: players[i].name, value: signed(points[i]), rank: points[i] })), money, order), ...(money ? { playerMoney: money } : {}) };
  };
  const thru = holes.length ? ` · thru ${holes.at(-1)! + 1}` : "";
  // Vegas on one hole: the winning side and the points (owner rule: a birdie flips the other team's number).
  const vegasHole = (a: number[], b: number[], h: number): { winners: number[]; losers: number[]; points: number } | null => {
    const number = (members: number[], flipped: boolean) => { const [lo, hi] = members.map((p) => score(p, h)).sort((x, y) => x - y); return flipped ? hi * 10 + lo : lo * 10 + hi; };
    const birdied = (members: number[]) => best(members, h) <= course.par[h] - 1;
    const ba = birdied(a), bb = birdied(b);
    const x = number(a, bb && !ba), y = number(b, ba && !bb);
    if (x === y) return null;
    const winners = x < y ? a : b;
    return { winners, losers: x < y ? b : a, points: Math.abs(x - y) * birdie(best(winners, h), h) };
  };

  const base = ((): GameResult => {
  switch (config.id) {
    case "balata_press": {
      const order = (course.playOrder ?? Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i)).filter(h => h >= range[0] && h < range[1]);
      const sides = n === 2 ? [0, 1] : teams;
      if (![2, 4].includes(n) || sides.filter(t => t === 0).length !== n / 2 || sides.filter(t => t === 1).length !== n / 2 || !order.length) return { title: def.name, note: "Check the teams", standings: [] };
      const scored = scorePressRound({ holes: order, scores: strokes, teams: sides, decisions: inputs.map(i => i?.balataPress) });
      const diff = scored.result.a - scored.result.b;
      const label = diff === 0 ? "All square" : `${Math.abs(diff)} UP`;
      const rows = [0, 1].map((t) => ({ label: sideName(t === 0 ? (n === 2 ? [0] : side(0)) : (n === 2 ? [1] : side(1))), value: diff === 0 ? label : (t === 0 ? diff > 0 : diff < 0) ? label : `${Math.abs(diff)} DOWN`, rank: t === 0 ? diff : -diff }));
      const note = scored.awaiting === "decision" ? `Hole ${scored.nextHole! + 1}: choose bank or press` : scored.result.pending ? "Press waiting on next hole" : scored.result.complete ? "Final" : undefined;
      return { title: def.name, note, standings: rows.sort((a, b) => b.rank - a.rank) };
    }
    case "stroke": {
      const totals = players.map((_, p) => holes.reduce((sum, h) => sum + score(p, h), 0));
      const par = holes.reduce((sum, h) => sum + course.par[h], 0);
      return ranked(`${def.name}${config.net ? " (net)" : ""}${thru}`, players.map((p, i) => ({ label: p.name, value: `${totals[i]} (${totals[i] === par ? "E" : signed(totals[i] - par)})`, rank: -totals[i] })), totals.map((t) => -t));
    }
    case "stableford": {
      // Owner 2026-12-01: the points are the bet, so no birdie / eagle multipliers or doubled holes. Standard points
      // (eagle 4, albatross 5, birdie 3, par 2, bogey 1, double or worse 0) unless Change Points set its own.
      const custom = config.stablefordPoints?.length === 5 ? config.stablefordPoints : null;
      const pointsFor = (diff: number) => custom
        ? (diff <= -2 ? custom[0] : diff === -1 ? custom[1] : diff === 0 ? custom[2] : diff === 1 ? custom[3] : custom[4])
        : Math.max(0, 2 - diff);
      const pts = players.map((_, p) => holes.reduce((sum, h) => sum + pointsFor(score(p, h) - course.par[h]), 0));
      return ranked(`${def.name}${thru}`, players.map((p, i) => ({ label: p.name, value: `${pts[i]} pts`, rank: pts[i] })), pts);
    }
    case "match": case "nassau": {
      const [a, b] = n === 2 ? [[0], [1]] : [side(0), side(1)];
      const byStrokes = config.id === "nassau" && config.nassauScoring === "stroke";
      const match = (from: number, to: number) => {
        let up = 0, played = 0;
        for (const h of holes) if (h >= from && h < to) {
          played++;
          const x = best(a, h), y = best(b, h);
          // Match play: holes up. Stroke play (Nassau, owner 2026-12-01): strokes ahead (+ = side a lower).
          up += byStrokes ? y - x : x < y ? 1 : x > y ? -1 : 0;
        }
        const left = to - from - (played);
        if (byStrokes) return { up, label: up === 0 ? "All square" : `${up > 0 ? sideName(a) : sideName(b)} by ${Math.abs(up)}`, played };
        const status = up === 0 ? "All square" : `${up > 0 ? sideName(a) : sideName(b)} ${Math.abs(up)} UP`;
        return { up, label: played && Math.abs(up) > left ? `${status} (won)` : status, played };
      };
      // A bet's $ (owner 2026-12-01): each player on the winning side gets it, each on the losing side pays it; all square = nothing.
      const settle = (up: number, amount: number, money: number[]) => {
        if (!amount || up === 0) return;
        const [win, lose] = up > 0 ? [a, b] : [b, a];
        for (const w of win) money[w] += amount;
        for (const l of lose) money[l] -= amount;
      };
      if (config.id === "match" && config.matchPay === "stroke") {
        // Pay Per Stroke: each side's total (its best score on each hole); every player on the lower side gets the
        // difference × the stake, every player on the other side pays it.
        const totalA = holes.reduce((sum, h) => sum + best(a, h), 0), totalB = holes.reduce((sum, h) => sum + best(b, h), 0);
        const diff = totalB - totalA;
        const money = new Array<number>(n).fill(0);
        if (stake && diff) { for (const p of a) money[p] += diff * stake; for (const p of b) money[p] -= diff * stake; }
        const rows: GameStanding[] = [{ label: sideName(a), value: String(totalA), rank: -totalA }, { label: sideName(b), value: String(totalB), rank: -totalB }]
          .sort((x, y) => y.rank - x.rank);
        const moneyOf = (label: string) => money[(label === sideName(a) ? a : b)[0]];
        return { title: `${def.name}${thru}`, note: diff === 0 ? "All square" : `${diff > 0 ? sideName(a) : sideName(b)} by ${Math.abs(diff)}`,
          standings: stake ? rows.map((row) => ({ ...row, money: moneyOf(row.label) })) : rows, ...(stake ? { playerMoney: money } : {}) };
      }
      if (config.id === "match") {
        const m = match(range[0], range[1]);
        // $ per match (owner 2026-12-01): each player on the winning side gets the stake, each on the losing side pays it
        // (1 v 1, or 2 v 2), not the stake from every opponent.
        const money = new Array<number>(n).fill(0);
        if (stake && m.up !== 0) { for (const w of m.up > 0 ? a : b) money[w] += stake; for (const l of m.up > 0 ? b : a) money[l] -= stake; }
        const rows: GameStanding[] = [{ label: sideName(a), value: m.up > 0 ? `${m.up} UP` : m.up === 0 ? "AS" : "", rank: m.up }, { label: sideName(b), value: m.up < 0 ? `${-m.up} UP` : m.up === 0 ? "AS" : "", rank: -m.up }];
        return { title: `${def.name}${thru}`, note: m.label, standings: stake ? rows.map((row, i) => ({ ...row, money: money[(i === 0 ? a : b)[0]] })) : rows, ...(stake ? { playerMoney: money } : {}) };
      }
      const full = range[1] - range[0] === 18;
      const segments: [string, number, number][] = full ? [["Front", 0, 9], ["Back", 9, 18], ["Overall", 0, 18]] : [["Match", range[0], range[1]]];
      const amounts = config.nassauStakes ?? [stake, stake, stake];
      const money = new Array<number>(n).fill(0);
      const rows = segments.map(([label, from, to], i) => {
        const m = match(from, to);
        settle(m.up, amounts[i] ?? 0, money);
        // Presses on the nines: whenever the newest bet in a nine reaches 2 down, another starts on the next hole.
        const presses = config.autoPress && !byStrokes && label !== "Overall" ? pressBets(from, to) : [];
        presses.forEach((start) => settle(match(start, to).up, amounts[i] ?? 0, money));
        return { label, value: presses.length ? `${m.label} · ${presses.length} press${presses.length > 1 ? "es" : ""}` : m.label, rank: 0 };
      });
      function pressBets(from: number, to: number): number[] {
        const starts: number[] = [];
        let newest = from;
        for (const h of holes) {
          if (h < from || h >= to - 1) continue;
          if (Math.abs(match(newest, h + 1).up) >= 2 && !starts.includes(h + 1)) { starts.push(h + 1); newest = h + 1; }
        }
        return starts;
      }
      const totals = stake || config.nassauStakes ? [{ label: sideName(a), value: "", rank: money[a[0]], money: money[a[0]] }, { label: sideName(b), value: "", rank: money[b[0]], money: money[b[0]] }] : [];
      return { title: `${def.name}${thru}`, standings: [...rows, ...totals], ...(totals.length ? { playerMoney: money } : {}) };
    }
    case "bestball": case "shamble": case "scramble": case "alternate": case "chapman": {
      const sides = [side(0), side(1)].filter((s) => s.length);
      // Scramble / Shamble 2 v 2 with money (owner 2026-12-01): each player wins or loses the stake (match play, by holes)
      // or the stroke gap × the stake (stroke play), like Match Play.
      // Best Ball too (owner 2026-12-10 money check: setup asks for $ per stroke, but it was never paid out).
      if ((config.id === "scramble" || config.id === "shamble" || config.id === "bestball") && sides.length === 2 && stake) {
        const [a, b] = sides;
        const totals = sides.map((s) => holes.reduce((sum, h) => sum + best(s, h), 0));
        const up = config.formatWinner === "match" ? holes.reduce((u, h) => u + Math.sign(best(b, h) - best(a, h)), 0) : totals[1] - totals[0];
        const each = config.formatWinner === "match" ? Math.sign(up) * stake : up * stake;
        const money = new Array<number>(n).fill(0);
        for (const p of a) money[p] += each;
        for (const p of b) money[p] -= each;
        const rows: GameStanding[] = sides.map((s, i) => ({ label: sideName(s), value: String(totals[i]), rank: config.formatWinner === "match" ? (i === 0 ? up : -up) : -totals[i], money: money[s[0]] }))
          .sort((x, y) => y.rank - x.rank);
        const note = up === 0 ? "All square" : config.formatWinner === "match" ? `${up > 0 ? sideName(a) : sideName(b)} ${Math.abs(up)} UP` : `${up > 0 ? sideName(a) : sideName(b)} by ${Math.abs(up)}`;
        return { title: `${def.name}${thru}`, note, standings: rows, playerMoney: money };
      }
      const totals = sides.map((s) => holes.reduce((sum, h) => sum + best(s, h), 0));
      return ranked(`${def.name}${thru}`, sides.map((s, i) => ({ label: sideName(s), value: String(totals[i]), rank: -totals[i] })), totals.map((t) => -t));
    }
    case "skins": {
      // Pot game (owner 2026-12-01): everyone puts in the stake; the pot is split evenly across every skin won, so a skin
      // is worth pot / skins won (so far). No birdie / eagle bonuses or doubled holes in Skins.
      const skins = new Array<number>(n).fill(0);
      let carry = 0;
      for (const h of holes) {
        const scores = players.map((_, p) => score(p, h));
        carry = config.carryovers === false ? 1 : carry + 1;
        const winner = outrightLow(scores);
        if (winner >= 0) { skins[winner] += carry; carry = 0; }
      }
      const won = skins.reduce((a, b) => a + b, 0);
      const potTotal = stake * n;
      const cents = (x: number) => Math.round(x * 100) / 100;
      const money = stake ? balancedCents(skins.map((k) => (won ? k * potTotal / won - stake : 0))) : null;
      const order = players.map((_, i) => i).sort((a, b) => skins[b] - skins[a]);
      const carrying = carry && config.carryovers !== false ? `${carry} skin${carry > 1 ? "s" : ""} carrying over` : null;
      const potNote = stake ? `$${potTotal} pot${won ? ` · $${cents(potTotal / won)} a skin` : ""}` : null;
      return {
        title: `${def.name}${thru}`,
        note: [potNote, carrying].filter(Boolean).join(" · ") || undefined,
        standings: withMoney(order.map((i) => ({ label: players[i].name, value: `${skins[i]} skin${skins[i] === 1 ? "" : "s"}`, rank: skins[i] })), money, order),
        ...(money ? { playerMoney: money } : {}),
      };
    }
    case "wolf": {
      // Every hole in order: on leftover holes with "Who's Losing", the Wolf is the player lowest in points so far (ties: first in the order).
      const scored = new Set(holes);
      const leftover = wolfLeftoverFrom(range, n);
      for (let h = range[0]; h < range[1]; h++) {
        const wolf = config.wolfLast === "losing" && h >= leftover ? points.indexOf(Math.min(...points)) : wolfFor(h, range, n);
        if (wolvesOut) wolvesOut[h] = wolf;
        if (!scored.has(h)) continue;
        const partner = inputs[h]?.wolfPartner;
        if (partner === undefined || partner === wolf) continue;
        const wolfSide = partner === null ? [wolf] : [wolf, partner];
        const others = players.map((_, i) => i).filter((i) => !wolfSide.includes(i));
        const x = best(wolfSide, h), y = best(others, h);
        if (x === y) continue;
        // Owner 2026-12-13: Lone Wolf is worth 1 point per opponent (no doubling); winners take 1 from each player they beat.
        const each = birdie(Math.min(x, y), h);
        if (x < y) pay(wolfSide, others, each); else pay(others, wolfSide, each);
      }
      return pointStandings(`${def.name}${thru}`);
    }
    case "vegas": {
      // Low score first (4 and 5 = 45); flipped puts the high score first (54).
      // A birdie flips the other team's number (owner rule 2026-10-17); if both teams birdie, neither flips.
      // "Birdies double points" then doubles the difference, as before.
      for (const h of holes) {
        const sides = vegasSides(h);
        if (!sides) continue;
        const won = vegasHole(sides[0], sides[1], h);
        if (won) pay(won.winners, won.losers, won.points);
      }
      return pointStandings(`${def.name}${thru}`);
    }
    case "daytona": {
      for (const h of holes) {
        const spot = inputs[h]?.daytona;
        if (!spot) continue;
        const scores = players.map((_, p) => score(p, h));
        const everyone = players.map((_, i) => i);
        // The middle player wins only with the outright low of all five; then the left / right result doesn't score.
        if (outrightLow(scores) === spot.middle) { pay([spot.middle], everyone.filter((i) => i !== spot.middle), birdie(scores[spot.middle], h)); continue; }
        const x = best(spot.left, h), y = best(spot.right, h);
        if (x === y) continue;
        pay(x < y ? spot.left : spot.right, x < y ? spot.right : spot.left, birdie(Math.min(x, y), h));
      }
      return pointStandings(`${def.name}${thru}`);
    }
    case "bbb": {
      // Owner 2026-12-01: a point each for Bingo / Bango / Bongo (no birdie bonus or doubled holes). Money: each has its
      // own $ (bbbStakes), won from every other player; an older round with one stake uses it for all three.
      const won = [0, 1, 2].map(() => new Array<number>(n).fill(0));
      for (const h of holes) {
        const got = inputs[h]?.bbb;
        if (!got) continue;
        [got.bingo, got.bango, got.bongo].forEach((winner, k) => { if (winner !== undefined && winner >= 0 && winner < n) { won[k][winner]++; points[winner]++; } });
      }
      const stakes = config.bbbStakes ?? [stake, stake, stake];
      const money = stakes.some((v) => v > 0) ? players.map((_, i) => Math.round(won.reduce((sum, counts, k) => sum + (stakes[k] > 0 ? pairwiseMoney(counts, stakes[k])[i] : 0), 0) * 100) / 100) : null;
      const order = players.map((_, i) => i).sort((x, y) => points[y] - points[x]);
      return { title: `${def.name}${thru}`, standings: withMoney(order.map((i) => ({ label: players[i].name, value: `${points[i]} pts`, rank: points[i] })), money, order), ...(money ? { playerMoney: money } : {}) };
    }
    case "nines": {
      for (const h of holes) {
        const scores = players.map((_, p) => score(p, h));
        const sorted = [...new Set(scores)].sort((x, y) => x - y);
        const split = sorted.length === 1 ? [3, 3, 3] : sorted.length === 3 ? null : scores.filter((s) => s === sorted[0]).length === 2 ? [4, 4, 1] : [5, 2, 2];
        const value = (s: number) => split ? (s === sorted[0] ? split[0] : split[2]) : s === sorted[0] ? 5 : s === sorted[1] ? 3 : 1;
        const double = birdie(sorted[0], h);
        scores.forEach((s, p) => { points[p] += value(s) * double; });
      }
      return ranked(`${def.name}${thru}`, players.map((p, i) => ({ label: p.name, value: `${points[i]} pts`, rank: points[i] })), points);
    }
    case "sixes": {
      // Owner 2026-12-01: $ per hole win — each winner gets the stake, each loser pays it. A tied hole carries to the
      // next hole only while the partners stay the same; a new third squashes the carryover.
      let carry = 0;
      let third = -1;
      for (const h of holes) {
        const t = sixesThird(h, range);
        if (t !== third) { third = t; carry = 0; }
        const [a, b] = sixesTeams(h, range, config.sixesPairs);
        const x = best(a, h), y = best(b, h);
        const value = (config.carryovers === false ? 1 : carry + 1);
        if (x === y) { carry = config.carryovers === false ? 0 : value; continue; }
        carry = 0;
        const won = value * birdie(Math.min(x, y), h);
        for (const w of x < y ? a : b) points[w] += won;
        for (const l of x < y ? b : a) points[l] -= won;
      }
      const carrying = carry && config.carryovers !== false ? `${carry} hole${carry > 1 ? "s" : ""} carrying over` : undefined;
      return pointStandings(`${def.name}${thru}`, carrying);
    }
    case "snake": {
      // Owner 2026-12-01: every 3-putt adds the stake to the pot; whoever 3-putted last holds the snake and, when the
      // round is done, pays the whole pot, split between everyone else. No other bets.
      const threes = new Array<number>(n).fill(0);
      let holder: number | null = null;
      let count = 0;
      for (const h of holes) {
        const got = inputs[h]?.snakePutts ?? (inputs[h]?.snake != null ? [inputs[h].snake!] : []);
        const putters = got.filter((i) => Number.isInteger(i) && i >= 0 && i < n);
        for (const p of putters) threes[p]++;
        count += putters.length;
        if (putters.length) holder = putters[putters.length - 1];
      }
      const pot = stake * count;
      const done = holes.length === range[1] - range[0];
      const cents = (x: number) => Math.round(x * 100) / 100;
      const money = stake ? balancedCents(players.map((_, i) => (done && holder !== null && n > 1 ? (i === holder ? -pot : pot / (n - 1)) : 0))) : null;
      const order = players.map((_, i) => i).sort((x, y) => (x === holder ? 1 : y === holder ? -1 : threes[x] - threes[y]));
      const holderText = holder === null ? "Nobody has the snake yet" : `${players[holder].name} has the snake`;
      return {
        title: `${def.name}${thru}`,
        note: [holderText, count ? `${count} 3-putt${count > 1 ? "s" : ""}` : null, stake && count ? `$${cents(pot)} pot` : null].filter(Boolean).join(" · "),
        standings: withMoney(order.map((i) => ({ label: players[i].name, value: `${threes[i]} 3-putt${threes[i] === 1 ? "" : "s"}`, rank: -threes[i] })), money, order),
        ...(money ? { playerMoney: money } : {}),
      };
    }
  }
  })();
  return config.id === "balata_press" ? base : withTeamBet(base);

  /** Team money (config.teamBet) replaces the game's own $ for team games; each team gets a row with its $. */
  function withTeamBet(result: GameResult): GameResult {
    const bet = config.teamBet;
    if (!bet || !def.teams) return result;
    const [a, b] = n === 2 ? [[0], [1]] : [side(0), side(1)];
    if (!a.length || !b.length) return result;
    // Team 1's edge over [from, to): + = team 1 ahead.
    const edge = (from: number, to: number) => {
      const inSeg = holes.filter((h) => h >= from && h < to);
      if (config.id === "match" || config.id === "nassau") return inSeg.reduce((up, h) => up + Math.sign(best(b, h) - best(a, h)), 0);
      if (config.id === "vegas") return inSeg.reduce((sum, h) => { const won = vegasHole(a, b, h); return won ? sum + (won.winners === a ? won.points : -won.points) : sum; }, 0); // team bets: teams set at the start only
      return inSeg.reduce((sum, h) => sum + best(b, h) - best(a, h), 0);
    };
    const full = range[1] - range[0] === 18;
    const bets: [number, number, number][] = bet.kind === "total" || !full ? [[range[0], range[1], bet.kind === "total" ? bet.amount : bet.front]]
      : [[0, 9, bet.front], [9, 18, bet.back], [0, 18, bet.overall]];
    const money = new Array<number>(n).fill(0);
    for (const [from, to, amount] of bets) {
      const e = edge(from, to);
      if (!amount || e === 0) continue;
      const [win, lose] = e > 0 ? [a, b] : [b, a];
      // Per player: each loser pays the amount; the winners split it (even teams = the amount each).
      const each = (amount * lose.length) / win.length;
      win.forEach((w) => { money[w] += each; });
      lose.forEach((l) => { money[l] -= amount; });
    }
    const rounded = money.map((m) => Math.round(m * 100) / 100);
    const names = [sideName(a), sideName(b)];
    const teamRow = (i: 0 | 1) => ({ label: names[i], value: "", rank: rounded[(i === 0 ? a : b)[0]], money: rounded[(i === 0 ? a : b)[0]] });
    const standings = result.standings.map((s) => {
      const t = names.indexOf(s.label);
      const p = players.findIndex((x) => x.name === s.label);
      const { money: _old, ...rest } = s;
      return t >= 0 ? { ...rest, money: rounded[(t === 0 ? a : b)[0]] } : p >= 0 && n !== 2 ? { ...rest, money: rounded[p] } : rest;
    });
    for (const i of [0, 1] as const) if (!standings.some((s) => s.label === names[i])) standings.push(teamRow(i));
    return { ...result, standings, playerMoney: rounded };
  }
}

/**
 * Money won or lost on each hole, per player (the scorecard's P&L row): how each player's $ moved when that hole was
 * finished. Null when the game has no money; a hole not everyone has finished is null.
 */
export function moneyByHole(config: GameConfig, players: GamePlayer[], course: GameCourse, range: [number, number],
  strokes: (number | null)[][], inputs: HoleInput[] = []): (number | null)[][] | null {
  // Every kind of money a game can have (owner 2026-12-10 Play check: Bingo Bango Bongo's $ never reached the hole rows).
  if (!(config.stake || config.nassauStakes || config.bbbStakes?.some((v) => v > 0) || config.teamBet)) return null;
  const out = players.map(() => new Array<number | null>(course.par.length).fill(null));
  let before = players.map(() => 0);
  for (let h = range[0]; h < range[1]; h++) {
    if (strokes.some((row) => row[h] == null)) continue;
    const upTo = strokes.map((row) => row.map((value, i) => (i <= h ? value : null)));
    const after = scoreGame(config, players, course, range, upTo, inputs).playerMoney;
    if (!after) return null;
    after.forEach((value, p) => { out[p][h] = Math.round((value - before[p]) * 100) / 100; });
    before = after;
  }
  return out;
}
