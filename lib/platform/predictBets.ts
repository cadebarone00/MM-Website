import { isPressFormat, simulatedPressCredits } from "./tripPress.ts";
import type { ProfileHistoryRound } from "./playerRoundsRows";
import { matchHoles, matchMove, matchRandom, matchShifts, matchSkill, openShare, pointsSwing } from "./predictMatchPlay";
import { buildPlayerModel, forCourse, modelIndexes, seeded, simulateTrip, todayForm, type CourseSetup, type LiveScores, type PlayerModel, type SimResult } from "./predictModel";
import { courseHandicap, strokesReceived } from "./roundGames";
import { countAbove, evenLine as nearMiddleLine, lineRange, playerRates, statLines, statSamples, type Rates, type StatKey } from "./predictStats";
import { countingTotal } from "./countingScores";
import { holeKeyParts, holeLocked, shotResult, type HoleShot, type PlayerCard } from "./predictHoles";
import { weatherStats } from "./predictWeather";

/**
 * Golf Trip → Predict: the bet catalogue (owner list 2026-10-11) and each bet's odds, all read off one Monte Carlo run
 * of the trip (lib/platform/predictModel.ts). Odds come only from the model (owner decision 2026-10-11): before the trip
 * from history, then re-run with the live scores locked in (`setup.live`), so they move with play, not with bets. Team matches are played hole by hole: singles = each player,
 * four-ball = best ball; scramble / alternate shot / shamble / Chapman are approximated as best ball.
 */

export type BetCategory = "Round" | "Winners" | "Scoring" | "Props";
export const BET_CATEGORIES: BetCategory[] = ["Round", "Winners", "Scoring", "Props"]; // "Round" (owner 2026-12-07) = one round's bets, any round
export type BetId = "teamWinner" | "teamSpread" | "individualWinner" | "topPointEarner" | "bottomPointEarner"
  | "lowTotal" | "lowRound" | "highTotal" | "highRound" | "birdies" | "doubles" | "holeInOne" | "matchMargin" | "todayMatches"
  | "roundBirdies" | "roundDoubles" | "roundStats" | "tripStats" | "roundScore" | "tripScore"
  | "winMargin" | "topThree" | "lastPlace" | "headToHead" | "lowRoundToday" | "frontNine" | "backNine"
  | "highTotalPlayer" | "highRoundToday" | "greensLeader" | "fairwaysLeader" | "puttsLeader" | "lowTotalLine" | "playerPoints" | "holeBets" | "groupBirdies" | "groupDoubles";
/** Bets installed apps from before 2026-12-29 don't know, and would crash on: only sent to an app that asks for them (`?bets=2`). */
export const NEW_BETS: BetId[] = ["playerPoints", "holeBets", "groupBirdies", "groupDoubles"];
/** The odds for an installed app from before those bets (and before birdie / double lines for the whole trip, owner 2026-12-30). */
export const marketsForOldApps = (markets: Market[]) => markets.filter((m) => !NEW_BETS.includes(m.bet) && !((m.bet === "roundBirdies" || m.bet === "roundDoubles") && !m.span && marketRound(m) === null));

export interface BetDef { id: BetId; category: BetCategory; title: string; blurb: string; teamOnly: boolean }
export const BETS: BetDef[] = [
  { id: "teamWinner", category: "Winners", title: "Team Winner", blurb: "Which team wins the trip (most points, or fewest strokes when the trip is won on strokes).", teamOnly: true },
  { id: "teamSpread", category: "Winners", title: "Team Winner Spread", blurb: "Winning margin in points, with a slider for alternate spreads.", teamOnly: true },
  { id: "individualWinner", category: "Winners", title: "Individual Winner", blurb: "Lowest total score for the trip.", teamOnly: false },
  { id: "winMargin", category: "Winners", title: "Winning Margin", blurb: "How many strokes the Individual Winner wins by.", teamOnly: false },
  { id: "topThree", category: "Winners", title: "Top 3 Finish", blurb: "Does each player finish top 3 in the individual standings?", teamOnly: false },
  { id: "lastPlace", category: "Winners", title: "Last Place", blurb: "Who finishes last in the individual standings.", teamOnly: false },
  { id: "headToHead", category: "Winners", title: "Head To Head", blurb: "Pick two players: who shoots lower.", teamOnly: false },
  { id: "topPointEarner", category: "Winners", title: "Highest Point Earner", blurb: "Who wins the most match points.", teamOnly: true },
  { id: "bottomPointEarner", category: "Winners", title: "Lowest Point Earner", blurb: "Who wins the fewest match points.", teamOnly: true },
  { id: "playerPoints", category: "Winners", title: "Player Points", blurb: "Each player's match points for the whole trip: over or under their line.", teamOnly: true },
  { id: "lowTotal", category: "Scoring", title: "Lowest Total To Par", blurb: "Best gross score to par over the whole trip.", teamOnly: false },
  { id: "highTotalPlayer", category: "Scoring", title: "Highest Total To Par", blurb: "Who has the worst score to par over the whole trip.", teamOnly: false },
  { id: "lowRound", category: "Scoring", title: "Lowest Round Of The Trip", blurb: "Will anyone shoot under each line in a single round?", teamOnly: false },
  { id: "lowTotalLine", category: "Scoring", title: "Lowest Total Line", blurb: "Will the best trip total be under each line?", teamOnly: false },
  { id: "highTotal", category: "Scoring", title: "Highest Total Line", blurb: "Will the worst trip total go over each line?", teamOnly: false },
  { id: "highRound", category: "Scoring", title: "Highest Round To Par", blurb: "Will anyone's worst round go over each line?", teamOnly: false },
  { id: "tripScore", category: "Scoring", title: "Player Score (Trip)", blurb: "Each player's score to par for the whole trip: over or under their line.", teamOnly: false },
  { id: "birdies", category: "Props", title: "Birdies Or Better", blurb: "Most or fewest birdies or better on the trip.", teamOnly: false },
  { id: "doubles", category: "Props", title: "Doubles Or Worse", blurb: "Most or fewest double bogeys or worse on the trip.", teamOnly: false },
  { id: "groupBirdies", category: "Props", title: "Everyone's Birdies Or Better", blurb: "All the players' birdies or better on the trip added up: over or under the line.", teamOnly: false },
  { id: "groupDoubles", category: "Props", title: "Everyone's Doubles Or Worse", blurb: "All the players' double bogeys or worse on the trip added up: over or under the line.", teamOnly: false },
  { id: "holeInOne", category: "Props", title: "Hole In One", blurb: "Does anyone make an ace on the trip?", teamOnly: false },
  { id: "matchMargin", category: "Props", title: "Largest Match Margin", blurb: "How big the biggest win in any match will be: pick the margin.", teamOnly: true },
  { id: "greensLeader", category: "Props", title: "Greens", blurb: "Most or fewest greens hit.", teamOnly: false },
  { id: "fairwaysLeader", category: "Props", title: "Fairways", blurb: "Most or fewest fairways hit.", teamOnly: false },
  { id: "puttsLeader", category: "Props", title: "Putts", blurb: "Most or fewest putts.", teamOnly: false },
  { id: "tripStats", category: "Props", title: "Greens, Fairways & Putts (Trip)", blurb: "Each player's greens hit, fairways hit or putts for the whole trip: over or under their line.", teamOnly: false },
  { id: "holeBets", category: "Round", title: "Hole Bets", blurb: "Hit or miss the fairway on 3 random holes, the green on the par 3s, and the score on each: over or under.", teamOnly: false },
  { id: "todayMatches", category: "Round", title: "Matches", blurb: "Odds for each of the round's matches, updated hole by hole.", teamOnly: true },
  { id: "roundBirdies", category: "Round", title: "Birdies Or Better", blurb: "Each player's birdies or better in the round: over or under their line.", teamOnly: false },
  { id: "roundDoubles", category: "Round", title: "Doubles Or Worse", blurb: "Each player's doubles or worse in the round: over or under their line.", teamOnly: false },
  { id: "lowRoundToday", category: "Round", title: "Low Round", blurb: "Who shoots the best score in the round.", teamOnly: false },
  { id: "highRoundToday", category: "Round", title: "High Round", blurb: "Who shoots the worst score in the round.", teamOnly: false },
  { id: "frontNine", category: "Round", title: "Front 9", blurb: "Each player's score on holes 1–9: over or under their line.", teamOnly: false },
  { id: "backNine", category: "Round", title: "Back 9", blurb: "Each player's score on holes 10–18: over or under their line.", teamOnly: false },
  { id: "roundScore", category: "Round", title: "Player Score", blurb: "Each player's strokes in the round: over or under their line.", teamOnly: false },
  { id: "roundStats", category: "Round", title: "Greens, Fairways & Putts", blurb: "Each player's greens, fairways, putts or 3-putts in the round: over or under their line.", teamOnly: false },
];
export const betDef = (id: BetId) => BETS.find((b) => b.id === id)!;
/** Where a market's pools live: the bet, plus "@net" / "@gross" for the other-way version on a net trip. */
export const marketKey = (market: Pick<Market, "bet" | "variant"> & { kind?: string; round?: number | null; span?: MarketSpan }) => {
  const plain = market.variant ? `${market.bet}@${market.variant}` : market.bet;
  // A Day / Session version has its own pools: "teamWinner:d2", "topThree:s3".
  const base = market.span ? `${plain}:${market.span.kind === "day" ? "d" : "s"}${market.span.n}` : plain;
  // A round's outcome bet (Low Round for Round 3) has its own pools per round (owner 2026-12-07: bet on any round).
  return (market.kind === "outcomes" || market.kind === "twoSided") && typeof market.round === "number" ? `${base}:r${market.round}` : base;
};
/** The round a market is about (null = the whole trip). */
export const marketRound = (market: Market): number | null => "round" in market && typeof market.round === "number" ? market.round : null;
/** Bets that come both ways on a net trip. */
export const NET_GROSS_BETS: BetId[] = ["individualWinner", "lowTotal", "highTotalPlayer", "lowTotalLine", "lowRound", "highTotal", "highRound", "tripScore", "roundScore"];
/** Bets an organizer can turn on for this trip (team bets need a team competition). */
export const betAllowed = (id: BetId, teamEvent: boolean) => teamEvent || !betDef(id).teamOnly;

/**
 * `model` / `rates`: the player's profile already built on the server from all their rounds (predictProfiles.ts), so
 * phones get the numbers without anyone's rounds; when set, `rounds` can be empty.
 */
export interface TripPlayer { /** Past points beyond scoring, per match (predictMatchPlay.ts pointsEdge); unset = 0. */ pointsEdge?: number; id: string; name: string; team: 0 | 1 | null; rounds: ProfileHistoryRound[]; handicapIndex: number | null; model?: PlayerModel; rates?: Rates;
  /** Per trip round (owner 2026-12-17): stat rates with that course's rounds counting 3x; null = never played it. */ roundRates?: (Rates | null)[] }
/** `net`: handicap strokes come off on the hardest holes before holes are compared (net match play). */
/** `format`: the round's team format ("Best Ball", "Scramble", "Alternate Shot" …) — sets how a side's team score is worked out. */
/** `open` (owner 2026-12-08): not a real match but a round's unpaired players (left = team 1, right = team 2), paired at
 *  random on every run, `open` players a side (see TripRound.fill). */
/** `counting` (owner 2026-12-08): not a match but a Counting Scores round (left = team 1, right = team 2), its Count. */
export interface TripMatch { left: string[]; right: string[]; points: number; nassau: boolean; nassauPoints?: [number, number, number]; net?: boolean; format?: string; open?: number; counting?: number;
  /** Decided off the course (owner 2027-01-02): a player withdrew mid-match and the organizer chose Forfeit, so this side
   *  won it whatever the holes say. (Nullify takes the match out instead.) */ fixed?: "left" | "right" }

/** How a team format turns two players' holes into one team score (owner 2026-12-07). */
export type TeamScoring = "bestball" | "scramble" | "shamble" | "alternate" | "singles" | "stableford";
export function teamScoring(format: string | undefined, playersPerSide: number): TeamScoring {
  const f = (format ?? "").toLowerCase();
  if (playersPerSide <= 1 || f.includes("single")) return "singles";
  if (f.includes("stableford")) return "stableford";
  if (f.includes("scramble")) return "scramble";
  if (f.includes("shamble")) return "shamble";
  if (f.includes("alternate") || f.includes("foursome") || f.includes("chapman") || f.includes("greensome")) return "alternate";
  return "bestball";
}
/**
 * Whether a round's format can count for handicap (owner 2026-12-07): scramble, shamble and alternate shot (foursomes,
 * Chapman, greensome) can't — the same team-only formats as Play (roundGames teamFormat). No format = stroke play = counts.
 */
export const roundCountsForHandicap = (format: string | undefined): boolean => !["scramble", "shamble", "alternate"].includes(teamScoring(format, 2));
/**
 * Team-format edges over plain best ball, in strokes per 18 holes still to play (owner 2026-12-07: scramble and shamble
 * "a little bit more of an advantage" than first proposed). Alternate shot is the pair's average plus a penalty (one ball,
 * no second chance).
 */
export const SCRAMBLE_EDGE = 4.5, SHAMBLE_EDGE = 2.25, ALTERNATE_PENALTY = 2;
/** Team-format words for a card header. */
export const TEAM_SCORING_LABEL: Record<TeamScoring, string> = { bestball: "Best Ball", scramble: "Scramble", shamble: "Shamble", alternate: "Alternate Shot", singles: "Singles", stableford: "Stableford" };
export interface TripRound {
  course: CourseSetup; /** Empty = stroke play (no matches this round). */ matches: TripMatch[];
  /** false = a shared-ball format (scramble, alternate shot…) that can't count for handicap (owner 2026-12-07): no
   *  individual bets for the round, and it's left out of the trip's individual totals. Unset = counts. */
  ownBall?: boolean;
  /** Players on each team without a pairing yet (owner 2026-12-08: "the model needs to put random pairings together"):
   *  shuffled into `open`-a-side matches on every run; they count for the team / points bets, not the Matches card. */
  fill?: TripMatch & { open: number };
  /** A Counting Scores round (owner 2026-12-08): each team's best `counting` totals; the lower pays the round's points. */
  counting?: TripMatch & { counting: number };
  /** Which golf day it's on (1 = the trip's first golf day); Day bets add up a day's sessions (owner 2026-12-08). */
  day?: number;
  /** Hole Bets: the round's random par 4s / 5s (predictHoles.ts); unset = no Hole Bets (pars not confirmed). */
  fairwayHoles?: number[];
  /** false = stats off for the round (owner 2026-12-09): no Greens, Fairways & Putts bets on it. Unset = on. */
  stats?: false;
}
/** Real scores so far, by player id: `holes[id][round][hole]` (null = not played) and finished rounds' totals. */
export interface TripLive { holes?: Record<string, (number | null)[][]>; roundTotals?: Record<string, (number | null)[]>;
  /** Each player's taps per round (owner 2026-12-29); unset = the sample trip, where stats are guessed from the score. */ cards?: Record<string, (PlayerCard | null)[]> }
/** `currentRound`: today's round (0-based) for the Today tab; unset = the first round. `net`: a net trip (scoring bets also come net). */
/** Shown when Predict is switched on for a trip (owner 2026-12-10). */
export const PREDICT_DISCLAIMER = "Predict's odds are built from each player's posted rounds. The more rounds everyone enters, the more accurate the odds become.";

/** `held` (owner 2026-12-29): the pool keys people have open bets on. Their lines stay priced until decided, even when they're no longer offered. */
export interface TripSetup { held?: string[]; players: TripPlayer[]; rounds: TripRound[]; teamNames: [string, string]; teamEvent: boolean; live?: TripLive; currentRound?: number; net?: boolean;
  /** Team wins by strokes (owner 2026-12-10, lib/platform/teamWin.ts): each round (by index) counted or not and net or not,
   *  and how many scores count per team per round. Team Winner / Spread then go by the lower team total. */
  teamStrokes?: TeamStrokesSetup;
  /** Which rounds (by index) are finished, from lib/platform/roundState (owner 2026-12-30, one truth): every player in the
   *  round has submitted, or the organizer ended it early. The server passes it for a real trip. It can only HOLD a
   *  round open (cards not in yet), never close one with holes missing: see roundsDone. Absent (the sample trip, older
   *  callers): the holes alone decide, as before. */
  finished?: boolean[];
  /** A real trip with a competition (owner 2026-12-31): false until the organizer presses End Trip Comp. The trip-long
   *  bets pay then, not when the last round is ended. Absent (the sample trip, a trip with no competition, an old trip):
   *  the trip is over when its rounds are, as before. */
  tripFinal?: boolean;
  /** A real trip run on the ladder (owner 2027-01-01, lib/platform/tripFlow.ts): golf day → the organizer pressed End
   *  Day. A Day bet pays then, not when the day's last round is ended. Absent (the sample trip, an older trip): a day
   *  is over when its rounds are, as before. */
  daysFinal?: Record<number, boolean>;
  /** Withdrawn players (owner 2027-01-02: a withdrawal takes that player out of the math): player id → the round (by
   *  index) they withdrew in. From that round on they are out of every bet; picks on them give the coins back. */
  withdrawn?: Record<string, number> }
export interface TeamStrokesSetup { count: number; rounds: ({ net: boolean } | null)[] }

export interface Outcome { id: string; label: string; chance: number }
export interface LadderLine { label: string; line: number; chance: number }
/**
 * `variant` (owner 2026-12-02): on a net trip, a scoring bet also comes the other way (net, or gross for Individual
 * Winner, which is net by default). Its pools get their own keys (`marketKey`); the card switches Gross | Net.
 */
/** A bet's Day or Session version (owner 2026-12-08: "every bet for the trip, the day and the session"); none = the trip. */
export type MarketSpan = { kind: "day" | "session"; n: number };
export type Market = MarketBody & { variant?: "net" | "gross"; /** A round's bet for the round being played now (or next). */ current?: boolean;
  /** Day (n = the golf day, both its sessions added up) or Session (n = the round index). */
  span?: MarketSpan;
  /** Head To Head: its Day lines are decided (both of today's day sessions finished). */
  dayDone?: boolean;
  /** Decided (owner 2026-12-07, settlement): every player has finished its round (a trip bet: every round), so its chances
   *  are the result — 1 / 0, or a tie's share. Head To Head: `done` = its round lines, `tripDone` = its trip lines. */
  done?: boolean; tripDone?: boolean;
  /** Every hole is in, but a card with stats left blank isn't submitted yet: not decided. */ waiting?: true };

/**
 * Who is out of each round for Predict, [player][round] (owner 2027-01-02: a withdrawal only takes that player out of the
 * math). Out = withdrawn in that round or an earlier one; or, once the organizer has ended the round (`finished`), a
 * player whose card has holes missing in it (their partner withdrew mid-round, they sat out, the round was cut short).
 * A player who is out is left out of every "who wins" count for that round, and picks on them give the coins back. The
 * sample trip (no `finished`, no `withdrawn`) has nobody out, so its odds are exactly as before.
 */
export function outOfRounds(setup: TripSetup): boolean[][] {
  return setup.players.map((p) => setup.rounds.map((round, r) => {
    const from = setup.withdrawn?.[p.id];
    if (from !== undefined && from <= r) return true;
    if (setup.finished?.[r] !== true) return false;
    if (setup.live?.roundTotals?.[p.id]?.[r] != null) return false;
    return !round.course.par.every((_, h) => setup.live?.holes?.[p.id]?.[r]?.[h] != null);
  }));
}

/**
 * Which rounds are decided for Predict: every player still in it has all holes in (or a finished round's total) AND, on
 * a real trip, lib/platform/roundState says the round is finished (`setup.finished`: the organizer ended it). So nothing
 * pays before the organizer ends the round.
 *
 * The model makes up any hole that isn't in, so a player with holes missing would be paid from invented golf: until the
 * organizer ends the round they keep it open; once it is ended they are out of it (outOfRounds) and picks on them give
 * the coins back, while everyone else's pay (owner 2027-01-02).
 */
export function roundsDone(setup: TripSetup): boolean[] {
  const out = outOfRounds(setup);
  return setup.rounds.map((round, r) => (!setup.finished || setup.finished[r] === true) && setup.players.some((_, i) => !out[i][r]) && setup.players.every((p, i) =>
    out[i][r] || setup.live?.roundTotals?.[p.id]?.[r] != null || round.course.par.every((_, h) => setup.live?.holes?.[p.id]?.[r]?.[h] != null)));
}
/** The team points both teams share, when every simulated run hands out the same total (to the half point); else undefined. */
export function fixedPointsTotal(runs: readonly (readonly (number | undefined)[])[]): number | undefined {
  if (!runs.length) return undefined;
  const totals = new Set(runs.map((run) => Math.round(((run[0] ?? 0) + (run[1] ?? 0)) * 2) / 2));
  return totals.size === 1 ? [...totals][0] : undefined;
}

type MarketBody =
  | { bet: BetId; kind: "outcomes"; outcomes: Outcome[]; /** A round's bet (e.g. Low Round): which round. */ round?: number;
      /** Team Winner on a points trip (owner 2026-12-21, the team box's PROJECTED): each team's average final points over every simulated trip. */ expected?: [number, number];
      /** Team Winner on a points trip: the points both teams share, when every simulated trip hands out the same total (owner
       *  2026-12-22: Team Head To Head's Points box reads each spread line as a team's points; unset = no Points box). */
      pointsTotal?: number }
  | { bet: BetId; kind: "twoSided"; most: Outcome[]; least: Outcome[]; round?: number }
  | { bet: BetId; kind: "ladder"; lines: LadderLine[] }
  | { bet: BetId; kind: "spread"; teams: [string, string]; lines: { spread: number; chanceA: number }[]; defaultSpread: number }
  | { bet: BetId; kind: "yesNo"; chance: number }
  | { bet: BetId; kind: "matches"; round: number; matches: TodayMatch[]; /** A real trip whose organizer has not finished this round yet (owner 2026-12-31): a decided match closes for betting but pays only on Finish Round. */ hold?: true }
  /** `round`: null = the whole trip. */
  | { bet: BetId; kind: "playerLines"; round: number | null; rows: PlayerLine[]; /** Shown to par (owner 2026-12-03): the par to take off each line. */ par?: number }
  /** `round`: null = the whole trip. */
  | { bet: BetId; kind: "statLines"; round: number | null; stats: Record<StatKey, PlayerLine[]> }
  /** Each player: chance of Yes (e.g. finishes top 3). */
  /** Top 3 Finish. `bottom`: each player's chance to finish bottom 3 (owner 2026-12-29). It rides on this bet, not a bet id of its own, because installed apps crash on an id they don't know. */
  | { bet: BetId; kind: "playerYesNo"; rows: { id: string; name: string; chance: number }[]; bottom?: { id: string; name: string; chance: number }[] }
  /** Hole Bets (owner 2026-12-29), one row per player and hole. `held`: a round that isn't offered now, kept for the bets on it. */
  | { bet: BetId; kind: "holes"; round: number; held?: true; holes: HoleBet[] }
  /** Every pair of players, today (`round`) and for the trip. */
  | { bet: BetId; kind: "headToHead"; round: number; /** The round its "today" lines are for, when not `round` (a shared-ball day: the last round that counts). */ scoreRound?: number; pairs: HeadToHeadPair[]; /** Lines someone holds from another round or day (owner 2026-12-29): priced until decided, not offered. */ held?: HeldPairLine[]; /** The golf day its Day lines are for. */ day?: number };

/**
 * Two players, who shoots lower (owner 2026-12-03): `spread` = strokes added to A's side (−1.5 = A must win by 2+);
 * `chanceA` = A covers. Every line ends in .5, so no ties. Net on a net trip.
 */
/** `day`: lines for both of today's golf day sessions added up (owner 2026-12-08), when the day has two. */
export interface HeadToHeadPair { a: string; b: string; names: [string, string]; today: SpreadLine[]; trip: SpreadLine[]; day?: SpreadLine[];
  /** Who has the lower strokes outright, or a tie: [A, tie, B] (owner 2026-12-29). Missing on odds saved before then. */ win?: Partial<Record<"today" | "day" | "trip", WinTie>> }
/** Chances of [the first player, a tie, the second player]. */
export type WinTie = [number, number, number];
export interface SpreadLine { spread: number; chanceA: number }
/** `scope`: "round2" / "day1", as in its pool key. */
export interface HeldPairLine { scope: string; a: string; b: string; names: [string, string]; spread: number; chanceA: number; done?: boolean; /** A held winner / tie bet (no spread). */ win?: WinTie }

/** `held`: not one of the round's holes (any more): priced for the bets on it, not offered. */
export interface HoleBet { hole: number; par: number; shot?: HoleShot; held?: true; rows: HoleBetRow[] }
/** `hits`: chance of a hit (`other` = the other shot, only while someone holds it: the hole's par changed); decided once `…Done` (0.5 = coins back). */
export interface HoleBetRow { id: string; name: string; locked?: true; hits?: number; hitsDone?: true; other?: number; otherDone?: true;
  line: number; lines: { line: number; over: number }[]; scoreDone?: true }

/** One player's over / under for this round: the half-number line closest to 50 / 50, and the chance of going over. */
/** `line` / `over` = the 50 / 50 line; `lines` = every .5 line on the Over / Under wheel (includes `line`). */
export interface PlayerLine { id: string; name: string; line: number; over: number; count: number; lines: { line: number; over: number }[]; /** Par of the holes `count` was made on (lines shown to par). */ parSoFar?: number; /** A stat with taps missing on a card not submitted yet: not decided. */ open?: true }

/** A line or score shown to par: "+12.5", "-0.5", "E". */
export const toParText = (n: number) => n === 0 ? "E" : n > 0 ? `+${n}` : String(n);

/** One of today's matches: each side's players, where it stands from the real holes, and [left wins, halved, right wins]. */
/**
 * One match: each side's players, where it stands from the real holes, and [left wins, halved, right wins]. Plus
 * (owner 2026-12-07) the margin — holes up at the end, as spreads for the left side (every line .5) — and each side's team
 * score under the round's format, Over / Under ([left, right]).
 */
export interface TodayMatch {
  left: string; right: string; status: string; chances: [number, number, number];
  format?: TeamScoring; margins?: SpreadLine[]; defaultMargin?: number; teams?: [MatchTeamLine, MatchTeamLine];
  /** Ends By (owner 2026-12-20, replaces Margin on screen): per side, "wins and it's over by hole N" (line = N + .5);
   *  `favorite` = the side shown, `defaultEnd` = its line nearest 50 / 50. Both sides are kept so every slip settles. */
  endsBy?: [EndLine[], EndLine[]]; favorite?: 0 | 1; defaultEnd?: number;
  /** The match is decided (closed out, or all holes played): its winner, margin and Ends By bets are settled. */
  decided?: boolean;
  /** Decided with every card in: margin and Ends By are final too. */
  complete?: boolean;
  /** Each side's team name and players (owner 2026-12-20: the match card shows who's playing and for which team). */
  sides?: [MatchSide, MatchSide];
}
export interface EndLine { line: number; chance: number }
export interface MatchSide { team: 0 | 1; teamName: string; players: string[] }
/** A side's team score line (strokes; Stableford: points), with every .5 line on its arrows. */
export interface MatchTeamLine { name: string; line: number; over: number; lines: { line: number; over: number }[] }

/** One in 12,500 per par-3 tee shot: the usual figure for an average amateur. */
export const ACE_CHANCE_PER_PAR3 = 1 / 12500;

/** Any ace on the trip: already made = 1; otherwise 1 in 12,500 for every par-3 tee shot still to be played. */
/** `only`: just these rounds (a Day / Session version, owner 2026-12-08). */
export function holeInOneChance(setup: TripSetup, only?: number[]): number {
  let shotsLeft = 0;
  for (const player of setup.players) setup.rounds.forEach((round, r) => {
    if (only && !only.includes(r)) return;
    const played = setup.live?.holes?.[player.id]?.[r];
    const finished = setup.live?.roundTotals?.[player.id]?.[r] != null;
    round.course.par.forEach((par, h) => {
      const strokes = played?.[h];
      if (par !== 3) return;
      if (strokes === 1) shotsLeft = -Infinity;
      else if (strokes == null && !finished) shotsLeft++;
    });
  });
  return shotsLeft === -Infinity ? 1 : 1 - (1 - ACE_CHANCE_PER_PAR3) ** shotsLeft;
}

/** Splits wins evenly between everyone tied for the best value (`better(a, b)` true when a beats b). */
/**
 * Greens, Fairways and Putts leaders (owner 2026-12-15: every leader bet has its worst side): who has the most and the
 * fewest over the trip (or a day / session), from the same stat runs as the over / unders.
 */
function statLeaderMarkets(setup: TripSetup, scope: number[] | "trip", span?: MarketSpan, round?: number, gone: (id: string) => boolean = () => false): Market[] {
  // A player out of these rounds (owner 2027-01-02) isn't in it; their picks give the coins back (0.5 below).
  const all = statSamples(setup, scope, 1500, span ? 70 + span.n : round !== undefined ? 90 + round : 9), runs = all.filter((r) => !gone(r.player.id));
  if (runs.length < 2) return [];
  const sims = runs[0].samples.gir.length;
  const over = runs.every((r) => r.finished);
  return ([["greensLeader", "gir"], ["fairwaysLeader", "fairways"], ["puttsLeader", "putts"]] as const).map(([bet, key]) => {
    const most = runs.map(() => 0), least = runs.map(() => 0);
    // Everything played (owner 2026-12-29): a player who left some blank isn't in it, and bets on them give the coins back.
    const blank = runs.map((r) => over && r.blank[key] > 0), waiting = runs.some((r, i) => blank[i] && !r.closed);
    const left = blank.filter((b) => !b).length, out = blank.map((b) => !waiting && (b || (left < 2 && blank.some(Boolean))));
    const inIt = runs.map((_, i) => i).filter((i) => !out[i]);
    for (let s = 0; s < sims && inIt.length; s++) { const v = inIt.map((i) => runs[i].samples[key][s]); for (const [low, wins] of [[false, most], [true, least]] as const) { const here = v.map(() => 0); shareWins(v, low, here); here.forEach((x, k) => { wins[inIt[k]] += x; }); } }
    const list = (wins: number[]) => [...runs.map((r, i) => ({ id: r.player.id, label: r.player.name, chance: out[i] ? 0.5 : wins[i] / sims })),
      ...all.filter((r) => gone(r.player.id)).map((r) => ({ id: r.player.id, label: r.player.name, chance: 0.5 }))].sort(byId);
    return { bet, kind: "twoSided" as const, ...(waiting ? { waiting: true as const } : {}), ...(span ? { span } : {}), ...(round !== undefined ? { round } : {}), most: list(most), least: list(least) };
  });
}

/**
 * A list bet's options are always in the same order (by id), never by odds (owner 2026-12-29: sorted by odds, a bet's place
 * in the list became someone else as the odds moved). The screens put the best odds first themselves.
 */
const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** The lines people hold, by the start of their pool key: "roundScore:0:Cam" → [72.5]. */
function heldLines(keys: string[] = []): (prefix: string) => number[] {
  const map = new Map<string, number[]>();
  for (const key of keys) {
    // A match's margin line has no ":" before its number ("todayMatches:0:1:m-1.5").
    const m = key.match(/^(.*:m)(-?\d+(?:\.\d+)?)$/) ?? key.match(/^(.*):(-?\d+(?:\.\d+)?)$/);
    if (m) map.set(m[1], [...(map.get(m[1]) ?? []), Number(m[2])]);
  }
  return (prefix) => map.get(prefix) ?? [];
}
const withHeld = (lines: number[], held: number[]) => [...new Set([...lines, ...held])].sort((a, b) => a - b);
/** Someone holds the Tie: it stays in the list at 0 once a tie can't happen (else it drops out, as before). */
const tieHeld = (keys: string[] | undefined, pool: string) => !!keys?.some((k) => k === pool || k === `${pool}|no:2`);

function shareWins(values: number[], pickLow: boolean, wins: number[]) {
  // NaN = a player who is out of these rounds (outOfRounds): never in the running.
  const inIt = values.filter((v) => !Number.isNaN(v));
  if (!inIt.length) return;
  const best = pickLow ? Math.min(...inIt) : Math.max(...inIt);
  const tied = values.flatMap((v, i) => v === best ? [i] : []);
  for (const i of tied) wins[i] += 1 / tied.length;
}

/** Up to `count` evenly spaced whole-number lines where the yes chance is between 5% and 95%. */
/**
 * Largest match margin as separate results, smallest first, each with its chance (they add up to 1): "2&1 or smaller",
 * "3&2" … "8&7", "9&8 or bigger". Always the same rows (owner 2026-12-29): "5&4 or bigger" used to split into smaller rows
 * as the odds moved, which changed what a bet on it meant.
 */
export function marginOutcomes(maxLead: number[]): Outcome[] {
  const n = maxLead.length || 1, share = (test: (m: number) => boolean) => maxLead.filter(test).length / n;
  return [{ id: "margin:2-", label: "2&1 or smaller", chance: share((m) => m <= 2) },
    ...[3, 4, 5, 6, 7, 8].map((m) => ({ id: `margin:${m}`, label: `${m}&${m - 1}`, chance: share((x) => x === m) })),
    { id: "margin:9+", label: "9&8 or bigger", chance: share((x) => x >= 9) }];
}

/**
 * Player Points' lines (owner 2026-12-29): always .5. A halved match can land a player exactly on one: a tie, coins back, so
 * the chance is of going over when it isn't a tie (and 50 / 50 when it must be, which pays the stake back).
 */
export function pointsLines(samples: number[], held: number[] = []): { line: number; over: number; lines: { line: number; over: number }[] } {
  const at = (line: number) => { const over = samples.filter((v) => v > line).length, under = samples.filter((v) => v < line).length; return { line, over: over + under ? over / (over + under) : 0.5 }; };
  const all: { line: number; over: number }[] = [];
  for (let line = 0.5; line <= Math.max(0, ...samples) + 1; line += 1) all.push(at(line));
  const middle = all.reduce((b, l) => (Math.abs(l.over - 0.5) < Math.abs(b.over - 0.5) ? l : b));
  const lines = all.filter((l) => l === middle || held.includes(l.line) || (l.over >= 0.02 && l.over <= 0.98));
  return { ...middle, lines: [...lines, ...held.filter((h) => !all.some((l) => l.line === h)).map(at)].sort((a, b) => a.line - b.line) };
}

/** The ladder's wheel lines (owner 2026-12-02): every .5 line (no ties) between about 5% and 95% likely, one apart. */
function ladderLines(samples: number[], under: boolean): number[] {
  const sorted = Float64Array.from(samples).sort() as unknown as number[];
  // .5 lines never equal a score, so "under" = everything not above.
  const chance = (line: number) => (under ? sorted.length - countAbove(sorted, line) : countAbove(sorted, line)) / sorted.length;
  const lines: number[] = [];
  for (let line = Math.floor(sorted[0]) - 0.5; line <= sorted[sorted.length - 1] + 0.5; line++) {
    const c = chance(line);
    if (c >= 0.05 && c <= 0.95) lines.push(line);
  }
  return lines;
}

const toPar = (n: number) => n === 0 ? "E" : n > 0 ? `+${n}` : String(n);
/** The lowest / highest of a run's values, leaving out players who are out (NaN). */
const lowest = (list: number[]) => Math.min(...list.filter((v) => !Number.isNaN(v)));
const highest = (list: number[]) => Math.max(...list.filter((v) => !Number.isNaN(v)));
/** A value that counts as nothing when it is NaN (a player who is out). */
const num = (v: number) => (Number.isNaN(v) ? 0 : v);

/** The half-number line (at least `floor` + 0.5, the count already made) where over / under is closest to 50 / 50. */
function evenLine(samples: number[], floor: number): number {
  let best = floor + 0.5, gap = Infinity;
  for (let line = floor + 0.5; line <= Math.max(...samples) + 0.5; line += 1) {
    const over = samples.filter((v) => v > line).length / samples.length;
    if (Math.abs(over - 0.5) < gap) { gap = Math.abs(over - 0.5); best = line; }
  }
  return best;
}

/** Where a match stands from the holes both sides have played: "Not started", "Thru 9 · Ace 2 UP", "Ace won 3&2". */
/**
 * A match's standing from the scores in (the same holes the card's status counts), and what's already certain.
 * Best ball (owner 2026-12-21): a partner's blank card can only make their own side better. So a win is certain when the
 * leader still wins with every hole a LOSING-side card is blank on counted as lost; the leader's own blank holes can only
 * make it bigger. `result`: 0 left won, 1 halved, 2 right won, null not certain yet. `closedAt`: the hole it's over by
 * for certain (holeCount + 1 = only at the end). `complete`: no blank cards on the holes played, so every number is final.
 */
function matchState(match: TripMatch, setup: TripSetup, round: number, holeCount: number, received: number[][] | null): { text: string; result: 0 | 1 | 2 | null; lead: number; closedAt: number; complete: boolean } {
  const index = (id: string) => setup.players.findIndex((p) => p.id === id);
  const side = (ids: string[]) => ids.map((id) => ({ card: setup.live?.holes?.[id]?.[round] ?? [], strokes: received?.[index(id)] ?? [] }));
  const left = side(match.left), right = side(match.right);
  const best = (cards: { card: (number | null)[]; strokes: number[] }[], h: number) => {
    const scores = cards.flatMap(({ card, strokes }) => card[h] == null ? [] : [(card[h] as number) - (strokes[h] ?? 0)]);
    return scores.length ? Math.min(...scores) : null;
  };
  const blank = (cards: { card: (number | null)[] }[], h: number) => cards.some(({ card }) => card[h] == null);
  const played: { won: number; leftBlank: boolean; rightBlank: boolean }[] = [];
  let lead = 0, thru = 0;
  for (let h = 0; h < holeCount; h++) {
    const l = best(left, h), r = best(right, h);
    if (l === null || r === null) break;
    const won = l < r ? 1 : l > r ? -1 : 0;
    played.push({ won, leftBlank: blank(left, h), rightBlank: blank(right, h) });
    lead += won;
    thru = h + 1;
    if (Math.abs(lead) > holeCount - thru) break;
  }
  const complete = played.every((x) => !x.leftBlank && !x.rightBlank);
  // The leader's worst case: a hole the other side has a blank card on counts as lost.
  const leftLeads = lead > 0;
  let worst = 0, closedAt = holeCount + 1;
  played.forEach((x, h) => {
    const otherBlank = leftLeads ? x.rightBlank : x.leftBlank;
    worst += otherBlank ? -1 : leftLeads ? x.won : -x.won;
    if (closedAt > holeCount && worst > holeCount - (h + 1)) closedAt = h + 1;
  });
  const certainWin = lead !== 0 && (closedAt <= holeCount || (thru === holeCount && worst > 0));
  const result: 0 | 1 | 2 | null = certainWin ? (leftLeads ? 0 : 2) : thru === holeCount && lead === 0 && complete ? 1 : null;
  const name = (ids: string[]) => ids.map((id) => setup.players.find((p) => p.id === id)?.name.split(/\s+/)[0] ?? id).join(" & ");
  const leader = lead > 0 ? name(match.left) : name(match.right);
  const out = (text: string) => ({ text, result, lead, closedAt, complete });
  if (thru === 0) return out("Not started");
  const left_ = holeCount - thru;
  if (Math.abs(lead) > left_) return out(`${leader} won ${Math.abs(lead)}&${left_}`);
  if (thru === holeCount) return out(lead === 0 ? "Halved" : `${leader} won ${Math.abs(lead)} UP`);
  return out(`Thru ${thru}, ${lead === 0 ? "All square" : `${leader} ${Math.abs(lead)} UP`}`);
}

/** Prices every bet for this trip. Team bets are left out for individual-only trips. */
/** The share of a player list's odds kept for upsets before a ball is hit (falls to 0 as the trip is played). */
export const UPSET_SHARE = 0.08; // 15% → 8% (owner audit 2026-12-03) now the model's swings are real

export function priceTrip(setup: TripSetup, sims = 10000, seed = 1): Market[] {
  const { players, rounds } = setup;
  const indexes = modelIndexes(players);
  const models = players.map((p, i) => p.model ? { ...p.model, id: p.id, name: p.name } : buildPlayerModel(p.id, p.name, p.rounds, indexes[i]));
  const index = new Map(players.map((p, i) => [p.id, i]));
  const coursePars = rounds.map((r) => r.course.par.reduce((a, b) => a + b, 0));
  const teamPoints: number[][] = [], playerPoints: number[][] = [], maxLead: number[] = [];
  // Team wins by strokes: each run's team totals (counted scores, net where the round is net); lower wins.
  const finished = roundsDone(setup);
  // Who is out of which round (owner 2027-01-02): a withdrawn player, or a blank card in a round the organizer ended.
  const out = outOfRounds(setup), anyOut = out.some((row) => row.some(Boolean));
  const teamStrokeRuns: number[][] = [], roundTeamStrokes: number[][][] = setup.rounds.map(() => []);
  let simStrokes = [0, 0];
  // Each session's own share of those, per run (owner 2026-12-08: every bet for the Trip, the Day and the Session).
  const roundTeam: number[][][] = rounds.map(() => []), roundPlayer: number[][][] = rounds.map(() => []), roundLead: number[][] = rounds.map(() => []);
  const today = Math.min(Math.max(setup.currentRound ?? 0, 0), rounds.length - 1);
  // Net matches: each player's handicap strokes per hole, per round (hardest holes first, by stroke index).
  const received = rounds.map((round) => {
    const course = { par: round.course.par, strokeIndex: round.course.strokeIndex, rating: round.course.rating, slope: round.course.slope };
    const range: [number, number] = [0, round.course.par.length];
    // Only a real handicap gets strokes (owner 2026-12-02): an unknown one gets none, so "no data" is never a free 18.
    return players.map((p) => strokesReceived(courseHandicap(p.handicapIndex ?? 0, course, range), course, range));
  });
  const roundResults = rounds.map((r) => r.matches.map(() => [0, 0, 0])); // every round's matches (owner 2026-12-07)
  // Per match, per run: holes up at the end (left side) and each side's team score for the round's format.
  const matchLeads = rounds.map((r) => r.matches.map(() => [] as number[]));
  // …and the winner (0 left, 1 right, null halved) with the hole it was decided on.
  const matchEnds = rounds.map((r) => r.matches.map(() => [] as { win: 0 | 1 | null; hole: number }[]));
  const teamScores = rounds.map((r) => r.matches.map(() => [[], []] as [number[], number[]]));
  let simTeam = [0, 0], simPlayer = players.map(() => 0), simLead = 0;
  // Matches are closer than scores say, and past points nudge the Points Earned bets (owner 2026-12-29, predictMatchPlay.ts).
  // Their own seeded numbers, so nothing else's odds move.
  const onCourse = rounds.map((round, r) => models.map((m) => forCourse(m.atRound?.[r] ?? m, round.course))), usualSkill = onCourse.map((list) => list.map((m) => matchSkill(m)));
  const moves = new Map<string, ReturnType<typeof matchMove>>(); // each player's match odds, worked out once
  const moveOf = (r: number, p: number, shift: number) => { const step = Math.round(shift * 500) / 500, key = `${r}:${p}:${step}`; let m = moves.get(key); if (m === undefined) { m = matchMove(onCourse[r][p], step); moves.set(key, m); } return m; };
  const receivedPerHole = received.map((round) => round.map((x) => x.reduce((a, b) => a + b, 0) / (x.length || 1)));
  const matchRand = players.map((_, p) => matchRandom(seed, p)), pointsRand = matchRandom(seed, players.length);
  // Random pairings for players without one: their own seeded numbers, so the phone and the server agree and no player's
  // scores change because of them.
  const pairRand = seeded(seed * 31337 + 17);
  const shuffled = (list: number[]) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(pairRand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const live: LiveScores = {
    holes: players.map((p) => setup.live?.holes?.[p.id] ?? []),
    roundTotals: players.map((p) => setup.live?.roundTotals?.[p.id] ?? []),
  };
  // A side's team score for one simulated round (strokes, or Stableford points). Edges apply to holes still to play only.
  const teamScore = (how: TeamScoring, side: number[], holes: number[][], r: number, strokesBack: number[][] | null) => {
    const par = rounds[r].course.par, count = par.length;
    const net = (p: number, h: number) => holes[p][h] - (strokesBack ? strokesBack[p][h] : 0);
    const left = par.filter((_, h) => side.some((p) => setup.live?.holes?.[players[p].id]?.[r]?.[h] == null)).length / count;
    let total = 0;
    for (let h = 0; h < count; h++) {
      const scores = side.map((p) => net(p, h));
      if (how === "stableford") total += Math.max(...scores.map((x) => Math.max(0, 2 + par[h] - x)));
      else if (how === "alternate") total += scores.reduce((a, b) => a + b, 0) / scores.length;
      else total += Math.min(...scores); // best ball, scramble, shamble, singles (one player)
    }
    if (how === "scramble") total -= SCRAMBLE_EDGE * left * count / 18;
    if (how === "shamble") total -= SHAMBLE_EDGE * left * count / 18;
    if (how === "alternate") total += ALTERNATE_PENALTY * left * count / 18;
    return total;
  };
  // Hole Bets (owner 2026-12-29): the round being played, or the next one, plus any round and hole someone holds a bet on.
  const over = roundsDone(setup), holdsOn = (setup.held ?? []).flatMap((key) => holeKeyParts(key) ?? []).filter((k) => rounds[k.round]?.course.par[k.hole - 1] !== undefined);
  const offeredRound = rounds.findIndex((r, i) => i >= today && !over[i] && r.ownBall !== false && !!r.fairwayHoles);
  const holeRounds = [...new Set([...(offeredRound >= 0 ? [offeredRound] : []), ...holdsOn.map((k) => k.round)])];
  const holesOf = new Map(holeRounds.map((r) => {
    const own = r === offeredRound ? [...rounds[r].fairwayHoles!, ...rounds[r].course.par.flatMap((p, h) => (p === 3 ? [h + 1] : []))] : [];
    return [r, { own: new Set(own), all: [...new Set([...own, ...holdsOn.filter((k) => k.round === r).map((k) => k.hole)])].sort((a, b) => a - b) }];
  }));
  const holeRuns = new Map<string, number[]>(); // "round:hole:player" → that hole's score in every run
  const sim: SimResult = simulateTrip(models, rounds.map((r) => r.course), sims, seed, (s, r, holes) => {
    if (r === 0) { simTeam = [0, 0]; simPlayer = players.map(() => 0); simLead = 0; simStrokes = [0, 0]; }
    const team0 = [...simTeam], player0 = [...simPlayer];
    for (const hole of holesOf.get(r)?.all ?? []) players.forEach((_, p) => { const key = `${r}:${hole}:${p}`, list = holeRuns.get(key); if (list) list.push(holes[p][hole - 1]); else holeRuns.set(key, [holes[p][hole - 1]]); });
    let leadHere = 0;
    const side = (ids: string[]) => ids.map((id) => index.get(id)!).filter((i) => i !== undefined);
    // The real matches (index = their place on the Matches card), then this run's random ones (no card: index -1).
    const games: { match: TripMatch; left: number[]; right: number[]; at: number }[] = rounds[r].matches.map((match, at) => ({ match, left: side(match.left), right: side(match.right), at }));
    // Players not paired yet are paired at random, but only while their round can still be played: once every card in
    // the round is in, unpaired players had no match (owner 2026-12-10 trip check: a finished trip's Team Winner kept
    // counting random pairings and never settled).
    const fill = finished[r] ? undefined : rounds[r].fill;
    if (fill) {
      const a = shuffled(side(fill.left)), b = shuffled(side(fill.right)), per = Math.max(1, fill.open);
      for (let m = 0; m < Math.floor(Math.min(a.length, b.length) / per); m++) games.push({ match: fill, left: a.slice(m * per, m * per + per), right: b.slice(m * per, m * per + per), at: -1 });
    }
    // Team wins by strokes: this round's counted team scores (to par doesn't matter: both teams play the same course).
    const strokeRound = setup.teamStrokes?.rounds[r];
    if (strokeRound) {
      const total = (p: number) => holes[p].reduce((a, x, h) => a + x - (strokeRound.net ? received[r][p][h] : 0), 0);
      const here = [0, 0];
      [0, 1].forEach((t) => {
        const team = players.map((p, i) => (p.team === t && !out[i][r] ? i : -1)).filter((i) => i >= 0);
        if (team.length) here[t] = countingTotal(team.map(total), setup.teamStrokes!.count);
      });
      simStrokes = [simStrokes[0] + here[0], simStrokes[1] + here[1]];
      roundTeamStrokes[r][s] = here;
    }
    // Counting Scores: every player's round total (net when the round is net), each team's best Count added up.
    const counting = rounds[r].counting;
    if (counting) {
      const total = (p: number) => holes[p].reduce((a, x, h) => a + x - (counting.net ? received[r][p][h] : 0), 0);
      // The same number of scores on both teams (never more than the smaller team, like countingResult).
      const sides = [side(counting.left).filter((i) => !out[i][r]), side(counting.right).filter((i) => !out[i][r])];
      const per = Math.max(1, Math.min(counting.counting, ...sides.map((t) => t.length).filter((n) => n > 0)));
      const [a, b] = sides.map((team) => team.length ? countingTotal(team.map(total), per) : Infinity);
      if (Number.isFinite(a) || Number.isFinite(b)) {
        const share = a < b ? 1 : a > b ? 0 : 0.5;
        simTeam[0] += counting.points * share;
        simTeam[1] += counting.points * (1 - share);
      }
    }
    for (const { match, left, right, at } of games) {
      if (!left.length || !right.length) continue;
      const leftTeam = players[left[0]].team ?? 0;
      // Forfeited (owner 2027-01-02): one side won it off the course; every part of it goes that way.
      if (match.fixed) {
        const win = match.fixed === "left" ? 1 : 0;
        for (const segment of match.nassau ? [0, 1, 2] : [0]) {
          const w = match.nassau ? (match.nassauPoints ?? [match.points / 2, match.points / 2, match.points])[segment] : match.points;
          simTeam[leftTeam] += w * win; simTeam[1 - leftTeam] += w * (1 - win);
          for (const p of left) simPlayer[p] += w * win;
          for (const p of right) simPlayer[p] += w * (1 - win);
        }
        simLead = Math.max(simLead, 1); leadHere = Math.max(leadHere, 1);
        if (at >= 0) {
          roundResults[r][at][win ? 0 : 2]++;
          matchLeads[r][at].push(win ? 1 : -1);
          matchEnds[r][at].push({ win: win ? 0 : 1, hole: rounds[r].course.par.length || 18 });
          teamScores[r][at][0].push(0); teamScores[r][at][1].push(0);
        }
        continue;
      }
      const everyone = [...left, ...right], played = (p: number) => (finished[r] ? holes[p] : setup.live?.holes?.[players[p].id]?.[r]);
      const shifts = matchShifts(everyone.map((p) => usualSkill[r][p] - (match.net ? receivedPerHole[r][p] : 0)));
      const inMatch: Record<number, number[]> = {};
      everyone.forEach((p, i) => { inMatch[p] = matchHoles(holes[p], rounds[r].course.par, moveOf(r, p, shifts[i]), played(p), matchRand[p]); });
      const edgeOf = (list: number[]) => list.reduce((a, p) => a + (players[p].pointsEdge ?? 0), 0) / list.length, edge = edgeOf(left) - edgeOf(right);
      const swing = edge ? pointsRand() : 1; // one draw a match, so its Nassau points move together
      const segments: [number, number, number][] = match.nassau ? [[0, 9, 0], [9, 18, 1], [0, 18, 2]] : [[0, 18, 0]];
      const nassauPoints = match.nassauPoints ?? [match.points / 2, match.points / 2, match.points];
      // Balata Press (owner 2026-12-17): press points decide it; a simulated side presses a win of 2+ (tripPress.ts).
      const pressCredits = isPressFormat(match.format)
        ? simulatedPressCredits(left.map((p) => inMatch[p].map((x, h) => x - (match.net ? received[r][p][h] : 0))), right.map((p) => inMatch[p].map((x, h) => x - (match.net ? received[r][p][h] : 0))))
        : null;
      for (const [from, to, segment] of segments) {
        let lead = 0, closed: number | null = null, closedLead: number | null = null, closedAt = to;
        for (let h = from; h < to; h++) {
          if (pressCredits) { lead += pressCredits[h] ?? 0; continue; }
          const score = (p: number) => inMatch[p][h] - (match.net ? received[r][p][h] : 0);
          const l = Math.min(...left.map(score)), rr = Math.min(...right.map(score));
          lead += l < rr ? 1 : l > rr ? -1 : 0;
          if (closed === null && Math.abs(lead) > to - h - 1) { closed = Math.abs(lead); closedLead = lead; closedAt = h + 1; }
        }
        if (from === 0 && to === 18) { simLead = Math.max(simLead, closed ?? Math.abs(lead)); leadHere = Math.max(leadHere, closed ?? Math.abs(lead)); }
        if (from === 0 && to === 18 && at >= 0) {
          const index = at;
          roundResults[r][index][lead > 0 ? 0 : lead < 0 ? 2 : 1]++;
          // The margin is what it was when the match was decided (owner 2026-12-20): a 4&3 stays 4 even if the
          // other side wins the holes played after it.
          matchLeads[r][index].push(closedLead ?? lead);
          matchEnds[r][index].push({ win: lead > 0 ? 0 : lead < 0 ? 1 : null, hole: closedAt });
          const how = teamScoring(match.format, Math.max(left.length, right.length));
          [left, right].forEach((sidePlayers, which) => teamScores[r][index][which].push(teamScore(how, sidePlayers, holes, r, match.net ? received[r] : null)));
        }
        const result = lead > 0 ? 1 : lead < 0 ? 0 : 0.5;
        const w = match.nassau ? nassauPoints[segment] : match.points;
        simTeam[leftTeam] += w * result;
        simTeam[1 - leftTeam] += w * (1 - result);
        // Points Earned bets only (the teams' points above stay on the result), and never a part that's already decided.
        const earned = edge ? pointsSwing(edge, openShare(inMatch, left, right, everyone.map(played), from, to, match.net ? received[r] : null), swing) ?? result : result;
        for (const p of left) simPlayer[p] += w * earned;
        for (const p of right) simPlayer[p] += w * (1 - earned);
      }
    }
    roundTeam[r][s] = [simTeam[0] - team0[0], simTeam[1] - team0[1]];
    roundPlayer[r][s] = simPlayer.map((v, i) => v - player0[i]);
    roundLead[r][s] = leadHere;
    if (r === rounds.length - 1) { teamPoints[s] = simTeam; playerPoints[s] = simPlayer; maxLead[s] = simLead; teamStrokeRuns[s] = simStrokes; }
  }, live);

  const n = sim.sims;
  // A player out of a round (owner 2027-01-02) has no golf in it: NaN, so every "who wins" count leaves them out.
  if (anyOut) for (const run of sim.results) run.forEach((rs, p) => rs.forEach((_, r) => { if (out[p][r]) rs[r] = { total: NaN, birdies: NaN, doubles: NaN, front: NaN }; }));
  /** Players out of any of these rounds. */
  const outIn = (rs: readonly number[]) => players.map((_, i) => rs.some((r) => out[i][r]));
  const goneFrom = (rs: readonly number[]) => { const o = outIn(rs); return (id: string) => o[index.get(id) ?? -1] === true; };
  // Only rounds that count for handicap make up the individual standings (owner 2026-12-07).
  const counted = rounds.map((r) => r.ownBall !== false);
  const individual = counted.some(Boolean);
  const countedPar = coursePars.reduce((a, b, ri) => a + (counted[ri] ? b : 0), 0);
  const totals = sim.results.map((s) => s.map((rs) => rs.reduce((a, r, ri) => a + (counted[ri] ? r.total : 0), 0)));
  const toParTotals = totals.map((t) => t.map((x) => x - countedPar));
  // Room for upsets (owner 2026-12-03: "7 rounds posted and 0% to have the most or the fewest doubles makes no sense"):
  // the model is surer than golf is — anyone can have a blow-up or a career day — so player lists keep a slice of the
  // odds shared evenly. The slice shrinks as holes are played and is gone once everything is in (results stay certain).
  const holesTotal = players.reduce((a, _, i) => a + rounds.reduce((b, r, ri) => b + (out[i][ri] ? 0 : r.course.par.length), 0), 0);
  const holesPlayed = players.reduce((a, p, i) => a + rounds.reduce((b, r, ri) => b + (out[i][ri] ? 0
    : setup.live?.roundTotals?.[p.id]?.[ri] != null ? r.course.par.length : (setup.live?.holes?.[p.id]?.[ri] ?? []).filter((h) => h != null).length), 0), 0);
  const upset = UPSET_SHARE * Math.max(0, 1 - holesPlayed / Math.max(1, holesTotal));
  // A finished round's bets keep no upset slice: their chances are the result (settlement, owner 2026-12-07).
  const done = roundsDone(setup), tripDone = done.every(Boolean) && setup.tripFinal !== false;
  const outcomes = (wins: number[], decided = false): Outcome[] => players.map((p, i) => ({ id: p.id, label: p.name, chance: decided ? wins[i] / n : (1 - upset) * (wins[i] / n) + upset / players.length })).sort(byId);
  const markets: Market[] = [];
  const heldAt = heldLines(setup.held);
  const hasMatches = rounds.some((r) => r.matches.length > 0 || !!r.fill || !!r.counting) || !!setup.teamStrokes?.rounds.some(Boolean);

  if (setup.teamEvent && hasMatches) {
    let a = 0, b = 0, tie = 0;
    // Strokes: Team A's margin is how many fewer strokes it took (positive = A ahead), so the spread reads in strokes.
    const margins = setup.teamStrokes ? teamStrokeRuns.map((t) => Math.round(t[1] - t[0])) : teamPoints.map((t) => t[0] - t[1]);
    for (const m of margins) { if (m > 0) a++; else if (m < 0) b++; else tie++; }
    markets.push({ bet: "teamWinner", kind: "outcomes", outcomes: [
      { id: "team0", label: setup.teamNames[0], chance: a / n }, { id: "team1", label: setup.teamNames[1], chance: b / n },
      ...(tie || tieHeld(setup.held, "teamWinner") ? [{ id: "tie", label: "Tie", chance: tie / n }] : [])],
      ...(setup.teamStrokes ? {} : { expected: [0, 1].map((t) => Math.round(teamPoints.reduce((sum, run) => sum + (run[t] ?? 0), 0) / Math.max(1, teamPoints.length) * 100) / 100) as [number, number], pointsTotal: fixedPointsTotal(teamPoints) }) });
    // Spreads in half points (no pushes): Team A -1.5 = A wins by 2 or more.
    const maxPts = Math.max(1, ...margins.map(Math.abs));
    const lines = [];
    for (let s = -Math.ceil(maxPts) - 0.5; s <= Math.ceil(maxPts) + 0.5; s += 1) lines.push({ spread: s, chanceA: margins.filter((m) => m + s > 0).length / n });
    const useful = lines.filter((l) => l.chanceA > 0.02 && l.chanceA < 0.98);
    const shown = useful.length ? useful : lines;
    const defaultSpread = shown.reduce((best, l) => Math.abs(l.chanceA - 0.5) < Math.abs(best.chanceA - 0.5) ? l : best).spread;
    const kept = withHeld(shown.map((l) => l.spread), heldAt("teamSpread"));
    markets.push({ bet: "teamSpread", kind: "spread", teams: setup.teamNames, lines: kept.map((spread) => ({ spread, chanceA: margins.filter((m) => m + spread > 0).length / n })), defaultSpread });
    // Point earners and match margins only when there are matches (a strokes-only trip has no points to earn).
    if (rounds.some((r) => r.matches.length > 0 || !!r.fill || !!r.counting)) {
      const top = players.map(() => 0), bottom = players.map(() => 0);
      const tripOut = outIn(rounds.map((_, r) => r));
      for (const pts of playerPoints) { const here = pts.map((v, i) => (tripOut[i] ? NaN : v)); shareWins(here, false, top); shareWins(here, true, bottom); }
      markets.push({ bet: "topPointEarner", kind: "outcomes", outcomes: outcomes(top) });
      markets.push({ bet: "bottomPointEarner", kind: "outcomes", outcomes: outcomes(bottom) });
      markets.push({ bet: "matchMargin", kind: "outcomes", outcomes: marginOutcomes(maxLead) });
      markets.push({ bet: "playerPoints", kind: "playerLines", round: null, rows: players.map((p, i) => ({ id: p.id, name: p.name, count: 0, ...pointsLines(playerPoints.map((run) => run[i]), heldAt(`playerPoints:null:${p.id}`)) })) });
    }
  }

  // Course handicap strokes off each round (net). Unknown handicap = no strokes (see `received`).
  const roundStrokes = players.map((p) => rounds.map((r) => {
    const hcp = p.handicapIndex ?? 0;
    const { rating, slope, par } = r.course;
    const coursePar = par.reduce((x, y) => x + y, 0);
    return Math.round(rating !== null && slope !== null ? hcp * slope / 113 + (rating - coursePar) : hcp) * (par.length / 18);
  }));
  const strokes = roundStrokes.map((list) => list.reduce((a, b, ri) => a + (counted[ri] ? b : 0), 0));
  const netWins = players.map(() => 0), grossWins = players.map(() => 0);
  for (const t of totals) { shareWins(t.map((x, i) => x - strokes[i]), true, netWins); shareWins(t, true, grossWins); }
  // Individual Winner: net on a net trip (with a gross version), gross on a gross trip (owner 2026-12-02: no net
  // anywhere on a gross trip). Lowest Total To Par is gross, plus a net version on a net trip.
  if (individual) {
  markets.push({ bet: "individualWinner", kind: "outcomes", outcomes: outcomes(setup.net ? netWins : grossWins) });
  if (setup.net) markets.push({ bet: "individualWinner", variant: "gross", kind: "outcomes", outcomes: outcomes(grossWins) });
  markets.push({ bet: "lowTotal", kind: "outcomes", outcomes: outcomes(grossWins) });
  if (setup.net) markets.push({ bet: "lowTotal", variant: "net", kind: "outcomes", outcomes: outcomes(netWins) });
  // The worst side of each leader bet (owner 2026-12-15): Highest Total To Par, gross (net too on a net trip).
  const netHigh = players.map(() => 0), grossHigh = players.map(() => 0);
  for (const t of totals) { shareWins(t.map((x, i) => x - strokes[i]), false, netHigh); shareWins(t, false, grossHigh); }
  markets.push({ bet: "highTotalPlayer", kind: "outcomes", outcomes: outcomes(grossHigh) });
  if (setup.net) markets.push({ bet: "highTotalPlayer", variant: "net", kind: "outcomes", outcomes: outcomes(netHigh) });

  // Ladders (gross; net too on a net trip).
  for (const net of setup.net ? [false, true] : [false]) {
    const off = (i: number, ri: number) => (net ? roundStrokes[i][ri] : 0);
    const variant = net ? { variant: "net" as const } : {};
    const lowRounds = sim.results.map((s) => lowest(s.flatMap((rs, i) => rs.flatMap((r, ri) => counted[ri] ? [r.total - off(i, ri)] : []))));
    markets.push({ bet: "lowRound", ...variant, kind: "ladder", lines: withHeld(ladderLines(lowRounds, true), heldAt(marketKey({ bet: "lowRound", ...variant }))).map((l) => ({ label: `Under ${l}`, line: l, chance: lowRounds.filter((v) => v < l).length / n })) });
    // Lowest Total Line (owner 2026-12-15): the best trip total to par, Under each line — the other side of Highest.
    const lowTotals = toParTotals.map((t) => lowest(t.map((x, i) => x - (net ? strokes[i] : 0))));
    markets.push({ bet: "lowTotalLine", ...variant, kind: "ladder", lines: withHeld(ladderLines(lowTotals, true), heldAt(marketKey({ bet: "lowTotalLine", ...variant }))).map((l) => ({ label: `Under ${toPar(l)}`, line: l, chance: lowTotals.filter((v) => v < l).length / n })) });
    const highTotals = toParTotals.map((t) => highest(t.map((x, i) => x - (net ? strokes[i] : 0))));
    markets.push({ bet: "highTotal", ...variant, kind: "ladder", lines: withHeld(ladderLines(highTotals, false), heldAt(marketKey({ bet: "highTotal", ...variant }))).map((l) => ({ label: `Over ${toPar(l)}`, line: l, chance: highTotals.filter((v) => v > l).length / n })) });
    const highRounds = sim.results.map((s) => highest(s.flatMap((rs, i) => rs.flatMap((r, ri) => counted[ri] ? [r.total - coursePars[ri] - off(i, ri)] : []))));
    markets.push({ bet: "highRound", ...variant, kind: "ladder", lines: withHeld(ladderLines(highRounds, false), heldAt(marketKey({ bet: "highRound", ...variant }))).map((l) => ({ label: `Over ${toPar(l)}`, line: l, chance: highRounds.filter((v) => v > l).length / n })) });
  }

  // Most / least (switch on the card).
  for (const [bet, key] of [["birdies", "birdies"], ["doubles", "doubles"]] as const) {
    const most = players.map(() => 0), least = players.map(() => 0);
    for (const s of sim.results) { const counts = s.map((rs) => rs.reduce((a, r, ri) => a + (counted[ri] ? r[key] : 0), 0)); shareWins(counts, false, most); shareWins(counts, true, least); }
    markets.push({ bet, kind: "twoSided", most: outcomes(most), least: outcomes(least) });
    // Everyone's total for the trip (owner 2026-12-30: another birdie / double bet).
    const group = key === "birdies" ? "groupBirdies" as const : "groupDoubles" as const, sums = sim.results.map((s) => s.reduce((a, rs) => a + rs.reduce((b, r, ri) => b + (counted[ri] ? num(r[key]) : 0), 0), 0));
    markets.push({ bet: group, kind: "ladder", lines: withHeld(ladderLines(sums, false).filter((l) => l > 0), heldAt(group)).map((l) => ({ label: `Over ${l}`, line: l, chance: sums.filter((v) => v > l).length / n })) });
  }
  }

  markets.push({ bet: "holeInOne", kind: "yesNo", chance: holeInOneChance(setup) });

  // Player over / unders for today's round (one round, even on a 36-hole day): birdies and doubles or worse.
  const everyRound = rounds.map((_, r) => r).filter((r) => counted[r]); // round bets for every round that counts (owner 2026-12-07)
  // …and for the whole trip (round null, owner 2026-12-30), over the rounds that count.
  for (const r of [...everyRound, ...(individual ? [null] : [])]) for (const [bet, key] of [["roundBirdies", "birdies"], ["roundDoubles", "doubles"]] as const) {
    const rs = r === null ? everyRound : [r];
    markets.push({ bet, kind: "playerLines", round: r, rows: players.map((p, i) => {
      const samples = sim.results.map((s) => rs.reduce((a, x) => a + s[i][x][key], 0));
      const played = rs.reduce((sum, x) => sum + (setup.live?.holes?.[p.id]?.[x] ?? []).reduce<number>((a, strokes, h) => {
        const par = rounds[x].course.par[h];
        return strokes == null ? a : a + (key === "birdies" ? Number(strokes < par) : Number(strokes >= par + 2));
      }, 0), 0);
      const line = evenLine(samples, played);
      return { id: p.id, name: p.name, line, over: samples.filter((v) => v > line).length / n, count: played, lines: lineRange(samples, played, line, heldAt(`${bet}:${r}:${p.id}`)) };
    }) });
  }

  // Player score over / unders (gross strokes): this round (Today) and the whole trip (Scoring). "So far" = strokes already made.
  const strokesSoFar = (id: string, r: number) => setup.live?.roundTotals?.[id]?.[r] ?? (setup.live?.holes?.[id]?.[r] ?? []).reduce<number>((a, x) => a + (x ?? 0), 0);
  // Net (net trip): strokes off; the line stays above what's already locked in (made − strokes), "so far" isn't shown.
  for (const net of setup.net ? [false, true] : [false]) for (const scope of [...everyRound, ...(individual ? [null] : [])]) {
    // Player Score (Trip) reads to par (owner 2026-12-03): same lines and pools, shown as e.g. "+12.5".
    const tripPar = countedPar;
    const parPlayed = (id: string, r: number) => setup.live?.roundTotals?.[id]?.[r] != null ? coursePars[r]
      : (setup.live?.holes?.[id]?.[r] ?? []).reduce<number>((a, x, h) => a + (x == null ? 0 : rounds[r].course.par[h] ?? 0), 0);
    markets.push({ bet: scope === null ? "tripScore" : "roundScore", ...(net ? { variant: "net" as const } : {}), kind: "playerLines", round: scope, ...(scope === null ? { par: tripPar } : {}), rows: players.map((p, i) => {
      const off = net ? (scope === null ? strokes[i] : roundStrokes[i][scope]) : 0;
      const samples = (scope === null ? totals.map((t) => t[i]) : sim.results.map((s) => s[i][scope].total)).map((v) => v - off);
      const made = scope === null ? rounds.reduce((a, _, r) => a + (counted[r] ? strokesSoFar(p.id, r) : 0), 0) : strokesSoFar(p.id, scope);
      const line = nearMiddleLine(samples, Math.max(0, made - off));
      return { id: p.id, name: p.name, line, over: samples.filter((v) => v > line).length / n, count: net ? 0 : made, lines: lineRange(samples, Math.max(0, made - off), line, heldAt(`${scope === null ? "tripScore" : "roundScore"}${net ? "@net" : ""}:${scope}:${p.id}`)),
        ...(scope === null ? { parSoFar: rounds.reduce((a, _, r) => a + (counted[r] ? parPlayed(p.id, r) : 0), 0) } : {}) };
    }) });
  }

  // Greens, fairways and putts: this round (Today) and the whole trip (Props).
  // Fewer runs for rounds other than today's (they're further off and it keeps the odds quick on a phone).
  // A round with stats off has none (owner 2026-12-09); the trip's lines only count rounds with stats.
  for (const r of everyRound) if (rounds[r].stats !== false) {
    markets.push({ bet: "roundStats", kind: "statLines", round: r, stats: statLines(setup, r, r === today ? 4000 : 1500, 3 + r, (stat, id) => heldAt(`roundStats:${r}:${stat}:${id}`)) });
    if (individual && players.length >= 2) markets.push(...statLeaderMarkets(setup, [r], undefined, r, goneFrom([r]))); // the round's stat leaders (owner 2026-12-15)
  }
  if (individual && rounds.some((r) => r.stats !== false && r.ownBall !== false)) {
    markets.push({ bet: "tripStats", kind: "statLines", round: null, stats: statLines(setup, "trip", 4000, 3, (stat, id) => heldAt(`tripStats:${stat}:${id}`)) });
    if (players.length >= 2) markets.push(...statLeaderMarkets(setup, "trip", undefined, undefined, goneFrom(everyRound)));
  }

  // New bets (owner 2026-12-03). The individual standings: net on a net trip, gross on a gross one (as Individual Winner).
  const standing = totals.map((t) => t.map((x, i) => x - (setup.net ? strokes[i] : 0)));
  // Golf days (owner 2026-12-08): which rounds each day has; a day with two sessions gets Day bets (both added up).
  const dayOf = (r: number) => rounds[r].day ?? r + 1;
  const byDay = new Map<number, number[]>();
  rounds.forEach((_, r) => byDay.set(dayOf(r), [...(byDay.get(dayOf(r)) ?? []), r]));
  // A day's individual bets need every session that day to count for handicap (owner 2026-12-08: a scramble morning means
  // no individual Day bets; the afternoon's own Session bets stay).
  const todayDay = dayOf(today), todayAll = byDay.get(todayDay) ?? [], todayDayRounds = todayAll.every((r) => counted[r]) ? todayAll : [];
  // Head To Head's round: today's, or the nearest earlier round that counts (a shared-ball day has no individual scores).
  const h2hRound = counted[today] ? today : [...everyRound].reverse().find((r) => r < today) ?? everyRound[0] ?? today;
  if (individual && players.length >= 2) {
    // Winning Margin: runner-up minus winner (0 = a tie for first), Over each .5 line.
    const margins = standing.map((t) => { const [first, second] = t.filter((v) => !Number.isNaN(v)).sort((a, b) => a - b); return second - first; });
    markets.push({ bet: "winMargin", kind: "ladder", lines: withHeld(ladderLines(margins, false).filter((l) => l > 0), heldAt("winMargin")).map((l) => ({ label: `Over ${l}`, line: l, chance: margins.filter((v) => v > l).length / n })) });
    // Last Place: the highest standing total (ties split).
    const last = players.map(() => 0);
    for (const t of standing) shareWins(t, false, last);
    markets.push({ bet: "lastPlace", kind: "outcomes", outcomes: outcomes(last) });
    // Head To Head: every pair, today and the trip.
    const todayStanding = sim.results.map((s) => s.map((rs, i) => rs[h2hRound].total - (setup.net ? roundStrokes[i][h2hRound] : 0)));
    const spreadLines = (raw: number[]): SpreadLine[] => { // raw = B − A (positive = A lower)
      const diffs = Float64Array.from(raw).sort() as unknown as number[];
      const lines: SpreadLine[] = [];
      const top = Math.ceil(Math.max(Math.abs(diffs[0]), Math.abs(diffs[diffs.length - 1]))) + 0.5;
      for (let spread = -top; spread <= top; spread += 1) {
        const chanceA = countAbove(diffs, -spread) / diffs.length;
        if (chanceA >= 0.03 && chanceA <= 0.97) lines.push({ spread, chanceA });
      }
      return lines.length ? lines : [{ spread: 0.5, chanceA: countAbove(diffs, -0.5) / diffs.length }];
    };
    // Day lines: both of today's day sessions added up (only when the day has two).
    const dayStanding = todayDayRounds.length > 1 ? sim.results.map((s) => s.map((rs, i) => todayDayRounds.reduce((a, r) => a + rs[r].total - (setup.net ? roundStrokes[i][r] : 0), 0))) : null;
    /** [A, tie, B] from each run's B − A strokes. */
    const winTie = (diffs: number[]): WinTie => [diffs.filter((d) => d > 0).length / diffs.length, diffs.filter((d) => d === 0).length / diffs.length, diffs.filter((d) => d < 0).length / diffs.length];
    const pairs: HeadToHeadPair[] = [];
    for (let a = 0; a < players.length; a++) for (let b = a + 1; b < players.length; b++) pairs.push({
      a: players[a].id, b: players[b].id, names: [players[a].name, players[b].name],
      today: spreadLines(todayStanding.map((t) => t[b] - t[a])), trip: spreadLines(standing.map((t) => t[b] - t[a])),
      ...(dayStanding ? { day: spreadLines(dayStanding.map((t) => t[b] - t[a])) } : {}),
      win: { today: winTie(todayStanding.map((t) => t[b] - t[a])), trip: winTie(standing.map((t) => t[b] - t[a])), ...(dayStanding ? { day: winTie(dayStanding.map((t) => t[b] - t[a])) } : {}) },
    });
    // Lines people hold that aren't offered now: another round or day, or a spread that's gone too one-sided (owner 2026-12-29).
    const offeredNow = new Set(pairs.flatMap((p) => [`round${h2hRound + 1}:${p.a}:${p.b}:win`, `trip:${p.a}:${p.b}:win`, ...(p.day ? [`day${todayDay}:${p.a}:${p.b}:win`] : []), ...p.today.map((l) => `round${h2hRound + 1}:${p.a}:${p.b}:${l.spread}`), ...(p.day ?? []).map((l) => `day${todayDay}:${p.a}:${p.b}:${l.spread}`), ...p.trip.map((l) => `trip:${p.a}:${p.b}:${l.spread}`)]));
    const held = [...new Set((setup.held ?? []).map((key) => key.replace(/\|no:\d+$/, "")))].flatMap((key): HeldPairLine[] => {
      const [bet, scope, a, b, line] = key.split(":"), winner = line === "win", spread = winner ? 0 : Number(line), x = index.get(a), y = index.get(b);
      if (bet !== "headToHead" || line === undefined || !Number.isFinite(spread) || x === undefined || y === undefined || offeredNow.has(key.slice("headToHead:".length))) return [];
      const n = Number(scope.match(/^(?:round|day)(\d+)$/)?.[1]);
      const rs = scope === "trip" ? rounds.flatMap((_, r) => (counted[r] ? [r] : [])) : scope.startsWith("round") ? [n - 1] : byDay.get(n) ?? [];
      if (!rs.length || rs.some((r) => !counted[r])) return [];
      const total = (run: (typeof sim.results)[number], i: number) => rs.reduce((sum, r) => sum + run[i][r].total - (setup.net ? roundStrokes[i][r] : 0), 0);
      return [{ scope, a, b, names: [players[x].name, players[y].name], ...(winner ? { win: winTie(sim.results.map((run) => total(run, y) - total(run, x))) } : {}), spread, chanceA: sim.results.filter((run) => total(run, y) - total(run, x) + spread > 0).length / sim.results.length,
        ...((scope === "trip" ? tripDone : rs.every((r) => done[r])) ? { done: true } : {}) }];
    });
    markets.push({ bet: "headToHead", kind: "headToHead", round: today, ...(h2hRound !== today ? { scoreRound: h2hRound } : {}), pairs, ...(held.length ? { held } : {}), ...(dayStanding ? { day: todayDay } : {}) });
  }
  if (individual && players.length >= 4) {
    // Top 3 Finish: places 1–3 in the standings; a tie across 3rd shares the spot (two tied for 3rd = half each).
    // Bottom 3 is the same from the other end.
    const top = players.map(() => 0), bottom = players.map(() => 0);
    for (const t of standing) t.forEach((x, i) => {
      if (Number.isNaN(x)) return;
      const better = t.filter((y) => y < x).length, worse = t.filter((y) => y > x).length, tied = t.filter((y) => y === x).length;
      if (better < 3) top[i] += Math.min(1, (3 - better) / tied);
      if (worse < 3) bottom[i] += Math.min(1, (3 - worse) / tied);
    });
    const rowsOf = (wins: number[]) => players.map((p, i) => ({ id: p.id, name: p.name, chance: (1 - upset) * wins[i] / n + upset * 3 / players.length })).sort((x, y) => y.chance - x.chance);
    markets.push({ bet: "topThree", kind: "playerYesNo", rows: rowsOf(top), bottom: rowsOf(bottom) });
  }
  // Low Round: each round's best score (net on a net trip).
  for (const r of everyRound) {
    const low = players.map(() => 0);
    for (const s of sim.results) shareWins(s.map((rs, i) => rs[r].total - (setup.net ? roundStrokes[i][r] : 0)), true, low);
    markets.push({ bet: "lowRoundToday", kind: "outcomes", round: r, outcomes: outcomes(low, done[r]) });
    // …and the worst score (owner 2026-12-15).
    const high = players.map(() => 0);
    for (const s of sim.results) shareWins(s.map((rs, i) => rs[r].total - (setup.net ? roundStrokes[i][r] : 0)), false, high);
    markets.push({ bet: "highRoundToday", kind: "outcomes", round: r, outcomes: outcomes(high, done[r]) });
  }
  // Front 9 / Back 9 score today (gross strokes), Over / Under each player's line; "so far" = strokes made on those holes.
  for (const r of everyRound) if (rounds[r].course.par.length === 18) for (const [bet, nine] of [["frontNine", 0], ["backNine", 1]] as const) {
    markets.push({ bet, kind: "playerLines", round: r, rows: players.map((p, i) => {
      const samples = sim.results.map((s) => nine === 0 ? s[i][r].front : s[i][r].total - s[i][r].front);
      const made = (setup.live?.holes?.[p.id]?.[r] ?? []).slice(nine * 9, nine * 9 + 9).reduce<number>((a, x) => a + (x ?? 0), 0);
      const finished = setup.live?.roundTotals?.[p.id]?.[r] != null;
      const line = nearMiddleLine(samples, finished ? 0 : made);
      return { id: p.id, name: p.name, line, over: samples.filter((v) => v > line).length / n, count: made, lines: lineRange(samples, finished ? 0 : made, line, heldAt(`${bet}:${r}:${p.id}`)) };
    }) });
  }

  // Hole Bets (owner 2026-12-29): the shot from the player's own rates (course, weather, how hard the hole is, today's form),
  // the score from the same runs as everything else. A hole's result comes from the scorecard alone.
  for (const [r, { own, all }] of holesOf) {
    const round = rounds[r], wx = weatherStats(round.course.weather);
    markets.push({ bet: "holeBets", kind: "holes", round: r, ...(r === offeredRound ? {} : { held: true as const }), holes: all.map((hole): HoleBet => {
      const h = hole - 1, par = round.course.par[h], si = round.course.strokeIndex?.[h];
      const shot: HoleShot = par === 3 ? "gr" : "fw", stats = round.stats !== false && round.ownBall !== false, offered = own.has(hole);
      return { hole, par, ...(stats ? { shot } : {}), ...(offered ? {} : { held: true as const }), rows: players.map((p, i): HoleBetRow => {
        const scores = setup.live?.holes?.[p.id]?.[r] ?? [], card = setup.live?.cards?.[p.id]?.[r] ?? null, strokes = scores[h] ?? null;
        const locked = holeLocked(hole, scores, card?.start, card?.started, round.course.par.length) || !!card?.closed;
        const rates = p.roundRates?.[r] ?? p.rates ?? playerRates(p.rounds, p.handicapIndex), form = todayForm(onCourse[r][i], round.course, scores);
        const z = Math.max(-1.5, Math.min(1.5, form.mean / (onCourse[r][i].daySd || 1))), hard = si == null ? 0 : (9.5 - si) / 8.5; // hardest hole = 1, easiest = −1
        const chanceOf = (s: HoleShot) => Math.max(0.03, Math.min(0.95, (s === "gr" ? rates.gir : rates.fairway) * wx.hit * (s === "gr" ? 1 - 0.2 * z - 0.15 * hard : 1 - 0.12 * z - 0.08 * hard)));
        const resultOf = (s: HoleShot) => shotResult(s, par, stats, s === "gr" ? card?.greens[h] : card?.fairways[h], strokes, !!card?.closed);
        const other: HoleShot = shot === "gr" ? "fw" : "gr", holds = (s: HoleShot) => !!setup.held?.includes(`holeBets:${r}:${hole}:${s}:${p.id}`);
        const show = stats || holds(shot), mine = resultOf(shot), runs = holeRuns.get(`${r}:${hole}:${i}`) ?? [par], middle = nearMiddleLine(runs, 0);
        // The score never came in, or the round went to a shared ball: every line gives the coins back.
        const back = round.ownBall === false || (strokes === null && !!card?.closed), lines = lineRange(runs, 0, middle, heldAt(`holeBets:${r}:${hole}:sc:${p.id}`));
        return { id: p.id, name: p.name, ...(locked ? { locked: true as const } : {}), ...(show ? { hits: mine ?? chanceOf(shot), ...(mine !== null ? { hitsDone: true as const } : {}) } : {}),
          ...(holds(other) ? { other: resultOf(other) ?? chanceOf(other), ...(resultOf(other) !== null ? { otherDone: true as const } : {}) } : {}),
          line: middle, lines: back ? lines.map((l) => ({ ...l, over: 0.5 })) : lines, ...(back || strokes !== null ? { scoreDone: true as const } : {}) };
      }) };
    }) });
  }

  // Today's matches: odds per match from the same run (real holes locked in), with the live standing.
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? id;
  for (const r of rounds.map((_, i) => i)) if (setup.teamEvent && rounds[r]?.matches.length) { // matches: every round, shared-ball too
    markets.push({ bet: "todayMatches", kind: "matches", round: r, matches: rounds[r].matches.map((match, i) => {
      const leftName = match.left.map(name).join(" & "), rightName = match.right.map(name).join(" & ");
      const how = teamScoring(match.format, Math.max(match.left.length, match.right.length));
      // Margin: spreads for the left side (left + spread beats right), .5 lines between 3% and 97%.
      const leads = Float64Array.from(matchLeads[r][i]).sort() as unknown as number[];
      const margins: SpreadLine[] = [];
      // Decided (every run ends the same way): every line up to 10&8 stays, at 0 or 1, so slips on any line pay out
      // (owner 2026-12-20: a line that went past 97% used to vanish, leaving its slips with nothing to settle on).
      const decided = leads.length > 0 && leads[0] === leads[leads.length - 1];
      const top = decided ? 10.5 : leads.length ? Math.ceil(Math.max(Math.abs(leads[0]), Math.abs(leads[leads.length - 1]))) + 0.5 : 0.5;
      for (let spread = -top; spread <= top; spread += 1) {
        const chanceA = leads.length ? countAbove(leads, -spread) / leads.length : 0.5;
        if (decided || (chanceA >= 0.03 && chanceA <= 0.97)) margins.push({ spread, chanceA });
      }
      const matchKey = `todayMatches:${r}:${i}`;
      // Lines people hold stay priced after they stop being offered (owner 2026-12-29).
      for (const spread of heldAt(`${matchKey}:m`)) if (leads.length && !margins.some((l) => l.spread === spread)) margins.push({ spread, chanceA: countAbove(leads, -spread) / leads.length });
      margins.sort((x, y) => x.spread - y.spread);
      // Ends By: each side wins and it's over by hole N (N + .5 lines from 9.5 to 17.5), 3%–97% unless decided.
      const ends = matchEnds[r][i], holes = rounds[r].course.par.length || 18;
      const endDecided = ends.length > 0 && ends.every((e) => e.win === ends[0].win && e.hole === ends[0].hole);
      const endsBy = ([0, 1] as const).map((side) => {
        const lines: EndLine[] = [];
        for (let hole = Math.ceil(holes / 2); hole < holes; hole++) {
          const chance = ends.length ? ends.filter((e) => e.win === side && e.hole <= hole).length / ends.length : 0;
          if (endDecided || (chance >= 0.03 && chance <= 0.97) || heldAt(`${matchKey}:e${side}`).includes(hole + 0.5)) lines.push({ line: hole + 0.5, chance });
        }
        return lines;
      }) as [EndLine[], EndLine[]];
      const favorite: 0 | 1 = roundResults[r][i][0] >= roundResults[r][i][2] ? 0 : 1;
      const favLines = endsBy[favorite];
      const defaultEnd = favLines.length ? favLines.reduce((b, l) => Math.abs(l.chance - 0.5) < Math.abs(b.chance - 0.5) ? l : b).line : undefined;
      const defaultMargin = margins.length ? margins.reduce((b, l) => Math.abs(l.chanceA - 0.5) < Math.abs(b.chanceA - 0.5) ? l : b).spread : 0.5;
      const team = (samples: number[], sideName: string, side: 0 | 1): MatchTeamLine => {
        const line = nearMiddleLine(samples, 0);
        return { name: sideName, line, over: samples.filter((v) => v > line).length / (samples.length || 1), lines: lineRange(samples, 0, line, heldAt(`${matchKey}:t${side}`)) };
      };
      const state = matchState(match, setup, r, rounds[r].course.par.length, match.net ? received[r] : null);
      const shownMargins = margins.length ? margins : [{ spread: 0.5, chanceA: 0.5 }];
      const sideOf = (ids: string[], fallback: 0 | 1): MatchSide => {
        const team = players.find((p) => p.id === ids[0])?.team ?? fallback;
        return { team, teamName: setup.teamNames[team] || `Team ${team + 1}`, players: ids.map(name) };
      };
      return {
        left: leftName, right: rightName, sides: [sideOf(match.left, 0), sideOf(match.right, 1)],
        status: state.text,
        // Decided (owner 2026-12-21: "a team won the match … it still shows the bet open with pretty even odds"): the
        // result the card shows, not the model's guess at a missing partner's holes; its bets close.
        chances: state.result !== null ? [0, 1, 2].map((o) => (o === state.result ? 1 : 0)) as [number, number, number] : roundResults[r][i].map((c) => c / n) as [number, number, number],
        // Margin: final only once every card is in (a blank card can still change how much it was won by).
        format: how, margins: state.result !== null && state.complete ? shownMargins.map((l) => ({ ...l, chanceA: state.lead + l.spread > 0 ? 1 : 0 })) : shownMargins, defaultMargin,
        // Ends By: the loser's lines lose; the winner's lines from the certain closing hole on win; earlier ones stay
        // open while a card is blank (the match may have been over sooner), else they lose.
        endsBy: state.result === null ? endsBy : endsBy.map((lines, side) => lines.map((l) => ({ ...l,
          chance: state.result !== (side ? 2 : 0) ? 0 : l.line >= state.closedAt ? 1 : state.complete ? 0 : l.chance }))) as [EndLine[], EndLine[]],
        favorite, ...(defaultEnd !== undefined ? { defaultEnd } : {}), ...(state.result !== null ? { decided: true } : {}), ...(state.result !== null && state.complete ? { complete: true } : {}),
        teams: [team(teamScores[r][i][0], leftName, 0), team(teamScores[r][i][1], rightName, 1)],
      };
    }) });
  }
  // ---------- Day and Session versions (owner 2026-12-08: "every bet … for the trip, the day and the session") ----------
  // A Day = both of a day's sessions added up (only days with two; a one-session day's Day is its Session). A Session = one
  // round. Bets that already exist per round (Low Round, Player Score, birdie / doubles / stats lines, Matches) aren't
  // repeated for a Session.
  const spans: { span: MarketSpan; rs: number[] }[] = [
    ...[...byDay].filter(([, rs]) => rs.length > 1).map(([d, rs]) => ({ span: { kind: "day" as const, n: d }, rs })),
    ...rounds.map((_, r) => ({ span: { kind: "session" as const, n: r }, rs: [r] })),
  ];
  for (const { span, rs } of spans) {
    const isDay = span.kind === "day", decided = rs.every((r) => done[r]);
    const pick = (wins: number[]) => outcomes(wins, decided);
    // Team: the points from these sessions' matches (and Counting Scores rounds).
    const strokesHere = !!setup.teamStrokes && rs.some((r) => setup.teamStrokes!.rounds[r]);
    if (setup.teamEvent && (strokesHere || rs.some((r) => rounds[r].matches.length || rounds[r].fill || rounds[r].counting))) {
      // Strokes (owner 2026-12-10): Team A's margin = how many fewer strokes it took in these sessions.
      const margins = Array.from({ length: n }, (_, s) => strokesHere
        ? Math.round(rs.reduce((a, r) => a + (roundTeamStrokes[r][s]?.[1] ?? 0) - (roundTeamStrokes[r][s]?.[0] ?? 0), 0))
        : rs.reduce((a, r) => a + (roundTeam[r][s]?.[0] ?? 0) - (roundTeam[r][s]?.[1] ?? 0), 0));
      let a = 0, b = 0, tie = 0;
      for (const m of margins) { if (m > 0) a++; else if (m < 0) b++; else tie++; }
      const pointsTotal = strokesHere ? undefined : fixedPointsTotal(Array.from({ length: n }, (_, s) => [0, 1].map((t) => rs.reduce((x, r) => x + (roundTeam[r][s]?.[t] ?? 0), 0))));
      markets.push({ bet: "teamWinner", kind: "outcomes", span, outcomes: [
        { id: "team0", label: setup.teamNames[0], chance: a / n }, { id: "team1", label: setup.teamNames[1], chance: b / n },
        ...(tie || tieHeld(setup.held, marketKey({ bet: "teamWinner", span })) ? [{ id: "tie", label: "Tie", chance: tie / n }] : [])], ...(pointsTotal !== undefined ? { pointsTotal } : {}) });
      const maxPts = Math.max(1, ...margins.map(Math.abs)), lines = [];
      for (let sp = -Math.ceil(maxPts) - 0.5; sp <= Math.ceil(maxPts) + 0.5; sp += 1) lines.push({ spread: sp, chanceA: margins.filter((m) => m + sp > 0).length / n });
      const useful = lines.filter((l) => l.chanceA > 0.02 && l.chanceA < 0.98), shownLines = useful.length ? useful : lines;
      markets.push({ bet: "teamSpread", kind: "spread", span, teams: setup.teamNames, lines: withHeld(shownLines.map((l) => l.spread), heldAt(marketKey({ bet: "teamSpread", span }))).map((spread) => ({ spread, chanceA: margins.filter((m) => m + spread > 0).length / n })), defaultSpread: shownLines.reduce((best, l) => Math.abs(l.chanceA - 0.5) < Math.abs(best.chanceA - 0.5) ? l : best).spread });
      if (rs.some((r) => rounds[r].matches.length || rounds[r].fill || rounds[r].counting)) {
        const top = players.map(() => 0), bottom = players.map(() => 0);
        const spanOut = outIn(rs);
        for (let s = 0; s < n; s++) { const pts = players.map((_, i) => (spanOut[i] ? NaN : rs.reduce((x, r) => x + (roundPlayer[r][s]?.[i] ?? 0), 0))); shareWins(pts, false, top); shareWins(pts, true, bottom); }
        markets.push({ bet: "topPointEarner", kind: "outcomes", span, outcomes: pick(top) });
        markets.push({ bet: "bottomPointEarner", kind: "outcomes", span, outcomes: pick(bottom) });
        markets.push({ bet: "matchMargin", kind: "outcomes", span, outcomes: marginOutcomes(Array.from({ length: n }, (_, s) => Math.max(0, ...rs.map((r) => roundLead[r][s] ?? 0)))) });
      }
    }
    // Individual: these sessions' totals (rounds that count for handicap only).
    // Individual bets only from sessions that count for handicap (shared-ball formats don't); a Day needs all of its
    // sessions to count (owner 2026-12-08), else it has team bets only.
    const crs = isDay && !rs.every((r) => counted[r]) ? [] : rs.filter((r) => counted[r]);
    if (individual && crs.length) {
      const tot = sim.results.map((sr) => sr.map((prs) => crs.reduce((x, r) => x + prs[r].total, 0)));
      const off = players.map((_, i) => crs.reduce((x, r) => x + roundStrokes[i][r], 0)), parSum = crs.reduce((x, r) => x + coursePars[r], 0);
      const stand = tot.map((t) => t.map((x, i) => x - (setup.net ? off[i] : 0)));
      if (isDay) {
        // Individual Winner and Lowest Total for the day (a Session's winner is Low Round).
        const netW = players.map(() => 0), grossW = players.map(() => 0);
        for (const t of tot) { shareWins(t.map((x, i) => x - off[i]), true, netW); shareWins(t, true, grossW); }
        markets.push({ bet: "individualWinner", kind: "outcomes", span, outcomes: pick(setup.net ? netW : grossW) });
        if (setup.net) markets.push({ bet: "individualWinner", variant: "gross", kind: "outcomes", span, outcomes: pick(grossW) });
        markets.push({ bet: "lowTotal", kind: "outcomes", span, outcomes: pick(grossW) });
        if (setup.net) markets.push({ bet: "lowTotal", variant: "net", kind: "outcomes", span, outcomes: pick(netW) });
        const netH = players.map(() => 0), grossH = players.map(() => 0);
        for (const t of tot) { shareWins(t.map((x, i) => x - off[i]), false, netH); shareWins(t, false, grossH); }
        markets.push({ bet: "highTotalPlayer", kind: "outcomes", span, outcomes: pick(grossH) });
        if (setup.net) markets.push({ bet: "highTotalPlayer", variant: "net", kind: "outcomes", span, outcomes: pick(netH) });
      }
      const highs = tot.map((t) => highest(t.map((x, i) => x - parSum - (setup.net ? off[i] : 0))));
      const lows = tot.map((t) => lowest(t.map((x, i) => x - parSum - (setup.net ? off[i] : 0))));
      markets.push({ bet: "lowTotalLine", kind: "ladder", span, lines: withHeld(ladderLines(lows, true), heldAt(marketKey({ bet: "lowTotalLine", span }))).map((l) => ({ label: `Under ${toPar(l)}`, line: l, chance: lows.filter((v) => v < l).length / n })) });
      markets.push({ bet: "highTotal", kind: "ladder", span, lines: withHeld(ladderLines(highs, false), heldAt(marketKey({ bet: "highTotal", span }))).map((l) => ({ label: `Over ${toPar(l)}`, line: l, chance: highs.filter((v) => v > l).length / n })) });
      if (players.length >= 2) {
        const gaps = stand.map((t) => { const [first, second] = t.filter((v) => !Number.isNaN(v)).sort((x, y) => x - y); return second - first; });
        markets.push({ bet: "winMargin", kind: "ladder", span, lines: withHeld(ladderLines(gaps, false).filter((l) => l > 0), heldAt(marketKey({ bet: "winMargin", span }))).map((l) => ({ label: `Over ${l}`, line: l, chance: gaps.filter((v) => v > l).length / n })) });
        const last = players.map(() => 0);
        for (const t of stand) shareWins(t, false, last);
        markets.push({ bet: "lastPlace", kind: "outcomes", span, outcomes: pick(last) });
      }
      if (players.length >= 4) {
        const top3 = players.map(() => 0), bottom3 = players.map(() => 0);
        for (const t of stand) t.forEach((x, i) => { if (Number.isNaN(x)) return; const better = t.filter((y) => y < x).length, worse = t.filter((y) => y > x).length, tied = t.filter((y) => y === x).length; if (better < 3) top3[i] += Math.min(1, (3 - better) / tied); if (worse < 3) bottom3[i] += Math.min(1, (3 - worse) / tied); });
        const rowsOf = (wins: number[]) => players.map((p, i) => ({ id: p.id, name: p.name, chance: decided ? wins[i] / n : (1 - upset) * wins[i] / n + upset * 3 / players.length })).sort((x, y) => y.chance - x.chance);
        markets.push({ bet: "topThree", kind: "playerYesNo", span, rows: rowsOf(top3), bottom: rowsOf(bottom3) });
      }
      for (const [bet, key] of [["birdies", "birdies"], ["doubles", "doubles"]] as const) {
        const most = players.map(() => 0), least = players.map(() => 0);
        for (const sr of sim.results) { const counts = sr.map((prs) => crs.reduce((x, r) => x + prs[r][key], 0)); shareWins(counts, false, most); shareWins(counts, true, least); }
        markets.push({ bet, kind: "twoSided", span, most: pick(most), least: pick(least) });
      }
      if (isDay) {
        // Player Score, birdies / doubles lines and stats for the day (a Session already has its own).
        markets.push({ bet: "roundScore", kind: "playerLines", span, round: null, rows: players.map((p, i) => {
          const samples = tot.map((t) => t[i]), made = crs.reduce((x, r) => x + strokesSoFar(p.id, r), 0);
          const line = nearMiddleLine(samples, made);
          return { id: p.id, name: p.name, line, over: samples.filter((v) => v > line).length / n, count: made, lines: lineRange(samples, made, line, heldAt(`${marketKey({ bet: "roundScore", span })}:null:${p.id}`)) };
        }) });
        for (const [bet, key] of [["roundBirdies", "birdies"], ["roundDoubles", "doubles"]] as const) {
          markets.push({ bet, kind: "playerLines", span, round: null, rows: players.map((p, i) => {
            const samples = sim.results.map((sr) => crs.reduce((x, r) => x + sr[i][r][key], 0));
            const played = crs.reduce((x, r) => x + (setup.live?.holes?.[p.id]?.[r] ?? []).reduce<number>((a, st, h) => {
              const par = rounds[r].course.par[h];
              return st == null ? a : a + (key === "birdies" ? Number(st < par) : Number(st >= par + 2));
            }, 0), 0);
            const line = evenLine(samples, played);
            return { id: p.id, name: p.name, line, over: samples.filter((v) => v > line).length / n, count: played, lines: lineRange(samples, played, line, heldAt(`${marketKey({ bet, span })}:null:${p.id}`)) };
          }) });
        }
        if (crs.some((r) => rounds[r].stats !== false && rounds[r].ownBall !== false)) {
          markets.push({ bet: "roundStats", kind: "statLines", span, round: null, stats: statLines(setup, crs, 1500, 50 + span.n, (stat, id) => heldAt(`${marketKey({ bet: "roundStats", span })}:${stat}:${id}`)) });
          if (players.length >= 2) markets.push(...statLeaderMarkets(setup, crs, span, undefined, goneFrom(crs)));
        }
      }
    }
    markets.push({ bet: "holeInOne", kind: "yesNo", span, chance: holeInOneChance(setup, rs) });
  }
  // Golf context (owner 2027-01-01): a day is official when the organizer ends it, so a Day bet waits for End Day.
  const dayFinal = (day: number) => !setup.daysFinal || setup.daysFinal[day] === true;
  return markets.filter((m) => betAllowed(m.bet, setup.teamEvent)).map((m) => {
    const r = marketRound(m);
    // A Day / Session version: decided once all its sessions are finished (a Day: both).
    const spanRounds = m.span ? (m.span.kind === "day" ? byDay.get(m.span.n) ?? [] : [m.span.n]) : null;
    const decided = spanRounds ? (spanRounds.every((x) => done[x]) && (m.span?.kind !== "day" || dayFinal(m.span.n))) || (m.kind === "yesNo" && m.chance === 1)
      : m.kind === "headToHead" ? done[m.scoreRound ?? m.round] : r === null ? tripDone || (m.kind === "yesNo" && m.chance === 1) : done[r];
    const current = spanRounds ? spanRounds.includes(today) : r === today;
    const dayDone = m.kind === "headToHead" && m.day !== undefined && (byDay.get(m.day) ?? []).every((x) => done[x]) && dayFinal(m.day);
    // Golf context (owner 2026-12-31): nothing for a round pays before the organizer finishes it, a match decided on the
    // course included. `setup.finished` is that answer on a real trip; without it (the sample trip) matches settle as before.
    const hold = m.kind === "matches" && !!setup.finished && setup.finished[m.round] !== true;
    const shown = anyOut ? withOut(m, spanRounds ?? (r === null ? everyRound : [r]), decided, dayDone) : m;
    return { ...shown, ...(hold ? { hold: true as const } : {}), ...(current ? { current: true } : {}), ...(decided && !m.waiting ? { done: true } : {}), ...(m.kind === "headToHead" && tripDone ? { tripDone: true } : {}), ...(dayDone ? { dayDone: true } : {}) } as Market;
  });

  /**
   * Picks on a player who is out (owner 2027-01-02: a withdrawal only voids picks on that player): their option shows 0%
   * while the bet is open, and 50% once it is decided, which gives the coins back (a push). Their own lines (Over /
   * Under, stats, Hole Bets, Head To Head) do the same. Everyone else's stay as worked out.
   */
  function withOut(m: Market, rs: readonly number[], decided: boolean, dayDone: boolean): Market {
    const o = outIn(rs), gone = (id: string) => o[index.get(id) ?? -1] === true;
    if (!players.some((_, i) => o[i])) return m;
    const back = decided ? 0.5 : 0;
    const voidLine = <L extends { line: number; over: number; lines: { line: number; over: number }[] }>(row: L): L =>
      ({ ...row, line: Number.isFinite(row.line) ? row.line : 0.5, over: 0.5, lines: (row.lines.length ? row.lines : [{ line: 0.5, over: 0.5 }]).map((l) => ({ line: Number.isFinite(l.line) ? l.line : 0.5, over: 0.5 })) });
    const third: WinTie = [1 / 3, 1 / 3, 1 / 3];
    switch (m.kind) {
      case "outcomes": return { ...m, outcomes: m.outcomes.map((x) => (gone(x.id) ? { ...x, chance: back } : x)) };
      case "twoSided": return { ...m, most: m.most.map((x) => (gone(x.id) ? { ...x, chance: back } : x)), least: m.least.map((x) => (gone(x.id) ? { ...x, chance: back } : x)) };
      case "playerYesNo": return { ...m, rows: m.rows.map((x) => (gone(x.id) ? { ...x, chance: 0.5 } : x)), ...(m.bottom ? { bottom: m.bottom.map((x) => (gone(x.id) ? { ...x, chance: 0.5 } : x)) } : {}) };
      case "playerLines": return { ...m, rows: m.rows.map((row) => (gone(row.id) ? voidLine(row) : row)) };
      case "statLines": return { ...m, stats: Object.fromEntries(Object.entries(m.stats).map(([stat, rows]) => [stat, rows.map((row) => (gone(row.id) ? voidLine(row) : row))])) as typeof m.stats };
      case "holes": return { ...m, holes: m.holes.map((h) => ({ ...h, rows: h.rows.map((row) => (gone(row.id) ? { ...row, lines: row.lines.map((l) => ({ ...l, over: 0.5 })), ...(row.hits !== undefined ? { hits: 0.5, hitsDone: true as const } : {}), ...(row.other !== undefined ? { other: 0.5, otherDone: true as const } : {}), scoreDone: true as const } : row)) })) };
      case "headToHead": {
        // Each of its lines has its own rounds: today's round, the day, the trip.
        const today = outIn([m.scoreRound ?? m.round]), day = outIn(m.day !== undefined ? byDay.get(m.day) ?? [] : []), trip = outIn(everyRound);
        const off = (list: boolean[], id: string) => list[index.get(id) ?? -1] === true;
        const voidSpread = (lines: SpreadLine[]) => (lines.length ? lines : [{ spread: 0.5, chanceA: 0.5 }]).map((l) => ({ spread: Number.isFinite(l.spread) ? l.spread : 0.5, chanceA: 0.5 }));
        return { ...m, pairs: m.pairs.map((pair) => {
          const t = off(today, pair.a) || off(today, pair.b), d = off(day, pair.a) || off(day, pair.b), tr = off(trip, pair.a) || off(trip, pair.b);
          if (!t && !d && !tr) return pair;
          return { ...pair, ...(t ? { today: voidSpread(pair.today) } : {}), ...(tr ? { trip: voidSpread(pair.trip) } : {}), ...(d && pair.day ? { day: voidSpread(pair.day) } : {}),
            win: { ...pair.win, ...(t ? { today: third } : {}), ...(tr ? { trip: third } : {}), ...(d && pair.win?.day ? { day: third } : {}) } };
        }), ...(m.held ? { held: m.held.map((h) => {
          const rounds = h.scope === "trip" ? everyRound : h.scope.startsWith("round") ? [Number(h.scope.slice(5)) - 1] : byDay.get(Number(h.scope.slice(3))) ?? [];
          const list = outIn(rounds);
          return off(list, h.a) || off(list, h.b) ? { ...h, chanceA: 0.5, ...(h.win ? { win: third } : {}) } : h;
        }) } : {}) };
      }
      default: return m;
    }
    void dayDone;
  }
}
