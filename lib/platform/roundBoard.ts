import { holeRange, playOrder, type PersonalRoundSetup } from "./personalRound.ts";
import { gameDef, moneyByHole, scoreGame, type GameResult, type HoleInput } from "./roundGames.ts";
import { sideGameMoney } from "./sideGames.ts";
import { guestStrokes, playerStrokes } from "./sharedRoundCards.ts";
import { orderKeys, playBallSides, sideStrokes } from "./playSharedBall.ts";
import type { SharedRound } from "./sharedRoundTypes.ts";

/**
 * A Play round's live board, shared by the website (components/platform/PlayRound.tsx) and the Expo app (mobile/):
 * who's in the round in playing order, the game's live result and money, and the leaderboard's rows. Pure, so both
 * show the exact same positions, totals and $ (docs/architecture/app-first.md, rule 13).
 */

/** One person in the round's game, in playing order. `strokes` = what's been entered for them, by hole index (18 long). */
export type BoardPerson = { key: string; name: string; handicap: number | null; strokes: (number | null)[]; tee?: { rating: number | null; slope: number | null } | null };

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

/**
 * Everyone in a round with friends, before ordering: invited / joined players by position (you = "You", others by first
 * name; the host's handicap from setup.myHandicap, a friend's from setup.players), then guests. `strokesOf` / `guestRow`
 * let a screen show its own not-yet-confirmed changes; by default they read the round.
 */
export function roundPeople(round: Pick<SharedRound, "host" | "players" | "holes" | "guestHoles" | "setup">, me: string,
  strokesOf: (profileId: string) => (number | null)[] = (id) => playerStrokes(round, id),
  guestRow: (guestId: string) => (number | null)[] = (id) => guestStrokes(round, id)): BoardPerson[] {
  const { setup } = round;
  const active = round.players.filter((p) => p.status === "invited" || p.status === "joined").sort((a, b) => a.position - b.position);
  const teeFor = (profileId: string) => profileId === round.host ? setup.tee ?? null : setup.players?.find((x) => x.profileId === profileId)?.tee ?? setup.tee ?? null;
  const handicapFor = (profileId: string) => profileId === round.host ? setup.myHandicap ?? null : setup.players?.find((x) => x.profileId === profileId)?.handicap ?? null;
  const people = [
    ...active.map((p) => ({ key: p.profileId, name: p.profileId === me ? "You" : firstName(p.name), handicap: handicapFor(p.profileId), strokes: strokesOf(p.profileId), tee: teeFor(p.profileId) })),
    ...(setup.guests ?? []).map((g) => ({ key: g.id, name: firstName(g.name), handicap: g.handicap, strokes: guestRow(g.id), tee: g.tee ?? setup.tee ?? null })),
  ];
  // A shared ball (Scramble, Alternate Shot, Chapman): every player on a side has the side's one score.
  const sides = playBallSides(round);
  if (!sides) return people;
  const rowOf = (id: string) => people.find((p) => p.key === id)?.strokes ?? [];
  const scores = new Map(sides.flatMap((side) => { const strokes = sideStrokes(side, rowOf); return side.players.map((p) => [p.id, strokes] as const); }));
  return people.map((p) => ({ ...p, strokes: scores.get(p.key) ?? p.strokes }));
}

/**
 * Snake "From Stats" (owner 2026-12-01): each hole's 3-putters from the players' putts (3 or more), fewest putts first so
 * the most putts holds the snake (a tie: later in the order). Other games / manual Snake: the inputs as they are.
 */
export function snakeStatsInputs(inputs: HoleInput[], game: { id: string; snakeTrack?: "stats" } | null | undefined, people: { key: string }[],
  puttsOf: (key: string, hole: number) => number | null | undefined): HoleInput[] {
  if (game?.id !== "snake" || game.snakeTrack !== "stats") return inputs;
  return Array.from({ length: Math.max(18, inputs.length) }, (_, h) => {
    const putters = people.map((p, i) => ({ i, n: puttsOf(p.key, h) ?? null })).filter((x): x is { i: number; n: number } => x.n != null && x.n >= 3)
      .sort((a, b) => a.n - b.n || a.i - b.i).map((x) => x.i);
    const { snake: _manual, snakePutts: _tapped, ...rest } = inputs[h] ?? {};
    void _manual; void _tapped;
    return putters.length ? { ...rest, snakePutts: putters } : rest;
  });
}
/** A round's game inputs: its picks, plus Snake 3-putts from putts when it tracks from stats. */
export const gameInputs = (round: Pick<SharedRound, "picks" | "holes" | "setup">, people: { key: string }[]) =>
  snakeStatsInputs(picksByHole(round.picks), round.setup.game, people, (key, h) => round.holes.find((x) => x.profileId === key && x.hole === h + 1)?.putts);

/** The game picks (Wolf partner, doubles, side-game winners…) by hole index, 18 long. */
export const picksByHole = (picks: SharedRound["picks"]) => Array.from({ length: 18 }, (_, h) => picks.find((k) => k.hole === h + 1)?.pick ?? {});

/** The playing order (Round settings): the host's chosen / shuffled order, else players then guests. */
export function orderPeople(people: BoardPerson[], playerOrder: string[] | undefined): BoardPerson[] {
  return orderKeys(people.map((p) => p.key), playerOrder).map((key) => people.find((p) => p.key === key)!);
}

/** The game, side games and money for the round right now (what's actually been entered, no par for untouched holes). */
export function roundGameView(setup: PersonalRoundSetup, ordered: BoardPerson[], inputs: HoleInput[]) {
  const range = holeRange(setup.holes);
  const par = setup.course.par;
  const gamePlayers = ordered.map((x) => ({ name: x.name, handicap: x.handicap, tee: x.tee ?? null }));
  const gameCourse = { par, strokeIndex: setup.course.strokeIndex, rating: setup.tee?.rating ?? null, slope: setup.tee?.slope ?? null, handicapRange: range, playOrder: playOrder(range, setup.startHole) };
  const def = setup.game ? gameDef(setup.game.id) : null;
  const gameFits = !def || def.players.includes(gamePlayers.length);
  const entered = ordered.map((x) => x.strokes);
  // A "Next hole" game change: earlier games keep their holes and money; the current game counts from where they stopped.
  const segments = setup.gameSegments ?? [];
  const from = segments.length ? Math.min(range[1], Math.max(range[0], segments[segments.length - 1].to)) : range[0];
  const current: [number, number] = [from, range[1]];
  const result: GameResult | null = setup.game && gameFits ? scoreGame(setup.game, gamePlayers, gameCourse, current, entered, inputs) : null;
  const currentHoleMoney = setup.game && gameFits ? moneyByHole(setup.game, gamePlayers, gameCourse, current, entered, inputs) : null;
  const earlier = segments.filter((seg) => gameDef(seg.game.id).players.includes(gamePlayers.length)).map((seg) => ({
    total: scoreGame(seg.game, gamePlayers, gameCourse, [seg.from, seg.to], entered, inputs).playerMoney ?? null,
    byHole: moneyByHole(seg.game, gamePlayers, gameCourse, [seg.from, seg.to], entered, inputs),
  }));
  const earlierTotal = earlier.some((e) => e.total) ? ordered.map((_, p) => earlier.reduce((sum, e) => sum + (e.total?.[p] ?? 0), 0)) : null;
  const gameHoleMoney = !earlier.some((e) => e.byHole) ? currentHoleMoney : ordered.map((_, p) => par.map((__, h) => {
    const values = [currentHoleMoney?.[p][h], ...earlier.map((e) => e.byHole?.[p][h])].filter((v): v is number => v != null);
    return values.length ? values.reduce((a, b) => a + b, 0) : null;
  }));
  // Side games (greenies, longest drive, closest to the pin): their $ adds into the leaderboard's $ and the P&L rows.
  const sideMoney = sideGameMoney(setup.sideGames, ordered.length, par, range, inputs);
  const holeMoney = !sideMoney ? gameHoleMoney : ordered.map((_, p) => par.map((__, h) => {
    const a = gameHoleMoney?.[p][h] ?? null, b = sideMoney.byHole[p][h];
    return a == null && b == null ? null : (a ?? 0) + (b ?? 0);
  }));
  const doubled = inputs.map((i) => setup.game?.doubles === true && i.doubled === true);
  const rows = ordered.map((x) => ({ name: x.name, strokes: x.strokes }));
  // Extra $ beyond the current game's standings: side games plus earlier games (a "Next hole" change).
  const extraMoney = !sideMoney && !earlierTotal ? null : ordered.map((_, p) => (sideMoney?.total[p] ?? 0) + (earlierTotal?.[p] ?? 0));
  return { range, par, def, gameFits, gamePlayers, gameCourse, result, holeMoney, sideMoney, extraMoney, doubled, rows, ...teamBoard(setup, ordered, gameFits) };
}

/**
 * Team games' leaderboard rows (owner 2026-11-30): one row per team, named like the game's standings (the team name, else
 * "Cam & Jake"), with the team's score on each hole (its low score; in team formats that's the one score entered).
 * `teamOnly` = a team format that can't count for handicap: no individual board. Null when it isn't a 2-team game.
 */
export function teamBoard(setup: PersonalRoundSetup, ordered: BoardPerson[], gameFits: boolean): { teamRows: { name: string; strokes: (number | null)[] }[] | null; teamOnly: boolean } {
  const def = setup.game ? gameDef(setup.game.id) : null;
  if (!def?.teams || !gameFits || ordered.length < 3 || setup.game?.vegasTeams === "hole") return { teamRows: null, teamOnly: false };
  const teams = setup.game?.teams ?? ordered.map((_, i) => (i < ordered.length / 2 ? 0 : 1));
  const teamRows = [0, 1].map((t) => {
    const members = ordered.filter((_, i) => teams[i] === t);
    const name = setup.game?.teamNames?.[t]?.trim() || members.map((m) => m.name).join(" & ");
    const strokes = setup.course.par.map((_, h) => {
      const entered = members.map((m) => m.strokes[h]).filter((v): v is number => v != null);
      return entered.length ? Math.min(...entered) : null;
    });
    return { name, strokes };
  }).filter((_, t) => teams.includes(t));
  return { teamRows: teamRows.length === 2 ? teamRows : null, teamOnly: def.teamFormat };
}

export type LeaderboardLine = {
  name: string; strokes: (number | null)[]; played: number; toPar: number; position: string; total: string;
  tone: "under" | "even" | "over" | undefined; gameValue: string | null; cash: number; pnl: (number | null)[] | null;
};

/**
 * The leaderboard (owner 2026-11-21/22): trip-style POS · PLAYER · TOT, a SKINS column for Skins only, and $ when there's
 * money. Sorted by the game's rank, then to par; ties share a place (T2). `hole` = the hole on screen, else the first hole
 * not everyone has finished.
 */
export function leaderboardLines({ rows, par, range, result, holeMoney = null, extraMoney = null, hole }: {
  rows: { name: string; strokes: (number | null)[] }[]; par: number[]; range: [number, number]; result: GameResult | null;
  holeMoney?: (number | null)[][] | null; extraMoney?: number[] | null; hole?: number;
}) {
  const holes = Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i);
  const done = holes.filter((h) => rows.every((row) => row.strokes[h] != null));
  const now = hole ?? holes.find((h) => !done.includes(h)) ?? range[1] - 1;
  const game = new Map((result?.standings ?? []).map((s) => [s.label, s]));
  const perPlayer = rows.every((row) => game.has(row.name));
  const hasMoney = (perPlayer && rows.some((row) => game.get(row.name)?.money !== undefined)) || Boolean(extraMoney);
  const skins = Boolean(result && perPlayer && /skins?$/.test(game.get(rows[0]?.name)?.value ?? ""));
  const sorted = rows.map((row, index) => {
    const played = holes.filter((h) => row.strokes[h] != null);
    const toPar = played.reduce((sum, h) => sum + (row.strokes[h]! - par[h]), 0);
    const standing = perPlayer ? game.get(row.name) : undefined;
    return { ...row, played: played.length, toPar, standing, pnl: holeMoney?.[index] ?? null, cash: (standing?.money ?? 0) + (extraMoney?.[index] ?? 0) };
  }).sort((a, b) => (b.standing?.rank ?? 0) - (a.standing?.rank ?? 0) || (a.played && b.played ? a.toPar - b.toPar : b.played - a.played));
  const key = (line: typeof sorted[number]) => `${line.standing?.rank ?? 0}|${line.played ? line.toPar : "x"}`;
  const lines: LeaderboardLine[] = sorted.map((line) => {
    const first = sorted.findIndex((l) => key(l) === key(line));
    const tied = sorted.filter((l) => key(l) === key(line)).length > 1;
    return {
      name: line.name, strokes: line.strokes, played: line.played, toPar: line.toPar, pnl: line.pnl, cash: line.cash,
      position: `${tied ? "T" : ""}${first + 1}`,
      total: !line.played ? "–" : line.toPar === 0 ? "E" : line.toPar > 0 ? `+${line.toPar}` : String(line.toPar),
      tone: !line.played ? undefined : line.toPar < 0 ? "under" : line.toPar === 0 ? "even" : "over",
      gameValue: skins ? (line.standing ? line.standing.value.replace(/\s*(skins?|pts)$/, "") : "—") : null,
    };
  });
  const head = `Hole ${now + 1}${done.length ? ` · thru ${done.at(-1)! + 1}` : ""}${result ? ` · ${result.title.split(" · ")[0]}` : ""}`;
  return { lines, now, done, head, skins, hasMoney, perPlayer, note: result?.note ?? null };
}

/** A score's scorecard mark (owner 2026-11-22): circle = birdie, double circle = eagle or better, square = bogey, double
 *  square = double bogey or worse; par has none. */
export const scoreMark = (vsPar: number) => vsPar <= -2 ? "eagle" : vsPar === -1 ? "birdie" : vsPar === 0 ? "par" : vsPar === 1 ? "bogey" : "double";

/** A player's scorecard nines for the holes played (front, back or both), as hole indexes. */
export function cardNines(range: [number, number]): number[][] {
  return [[0, 9], [9, 18]].filter(([a, b]) => a < range[1] && b > range[0]).map(([a, b]) => Array.from({ length: b - a }, (_, i) => a + i));
}

/** A nine's total, or null when nothing's in yet. */
export const nineTotal = (holes: number[], values: (number | null)[]) => holes.some((h) => values[h] != null) ? holes.reduce((t, h) => t + (values[h] ?? 0), 0) : null;

/** A $ cell on the scorecard's P&L row: "+5", "−3", "–" for even, "" for none. */
export const cashCell = (n: number | null) => n == null ? "" : n === 0 ? "–" : `${n > 0 ? "+" : "−"}${Math.abs(n)}`;

/** Wolf / Sixes: the playing order decides who's the Wolf / who partners whom (Round settings → order). */
export const orderMatters = (gameId: string | undefined) => gameId === "wolf";

/** The order can change until the first hole is scored or any game pick is made. */
export const orderLocked = (rows: (number | null)[][], inputs: HoleInput[]) => rows.some((row) => row.some((v) => v != null)) || inputs.some((i) => Object.keys(i).length > 0);

/** Move one player in the playing order (↑ / ↓). */
export function movedOrder(keys: string[], from: number, to: number): string[] {
  const next = [...keys];
  const [key] = next.splice(from, 1);
  next.splice(to, 0, key);
  return next;
}

/** A random playing order (Randomize), Fisher–Yates. `random` is injectable for tests. */
export function shuffledOrder(keys: string[], random: () => number = Math.random): string[] {
  const out = [...keys];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/**
 * Each player's final $ from a finished Play round (owner 2026-11-30, Profile → Stats P&L): the game's money plus side
 * games and earlier games (a "Next hole" change). Players only (guests are left out). Null when nothing had money.
 */
export function roundMoneyByPlayer(round: Pick<SharedRound, "host" | "players" | "holes" | "guestHoles" | "setup" | "picks">): { game: string; money: { profileId: string; money: number }[] } | null {
  const people = orderPeople(roundPeople(round, round.host), round.setup.playerOrder);
  const view = roundGameView(round.setup, people, gameInputs(round, people));
  const game = view.result?.playerMoney ?? null;
  if (!game && !view.extraMoney) return null;
  const ids = new Set(round.players.filter((p) => p.status === "joined").map((p) => p.profileId));
  const money = people.flatMap((person, i) => ids.has(person.key)
    ? [{ profileId: person.key, money: Math.round(((game?.[i] ?? 0) + (view.extraMoney?.[i] ?? 0)) * 100) / 100 }] : []);
  const name = view.def?.name ?? "Side games";
  return { game: name, money };
}
