import { PAST_TRIP_KINDS, type PastTripKind } from "./pastTripTemplates.ts";
import { matchPlay, matchPoints, strokesByHole, type MatchWinner, type PointValues } from "./pastMatchPlay.ts";
import { GREEN_MISFIT, greenFits, puttsFit, puttsMisfitMessage } from "./stats/hole.ts";
export { PAST_TRIP_KINDS, pastTripTemplate, type PastTripKind } from "./pastTripTemplates.ts";

/**
 * Import past trip (project_specs.md, "Import past trip, phone-first"): the one trip format every way in produces (the
 * spreadsheet reader in pastTripImport.ts, the in-app walkthrough), its rules and its results. No spreadsheet code
 * here, so the phone screens can use it.
 */

/** The app's format names (savedTripSetup formatNames). The template says "Fourball (best ball)" for Fourball. */
export type PastFormat = "Fourball" | "Singles" | "Alternate Shot" | "Chapman" | "Scramble" | "Shamble" | "Stroke Play" | "Stableford" | "Counting Scores";
export const TEAM_FORMATS: PastFormat[] = ["Fourball", "Singles", "Alternate Shot", "Chapman", "Scramble", "Shamble"];
export const SOLO_FORMATS: PastFormat[] = ["Stroke Play", "Stableford"];
/** Everyone plays their own ball: these rounds count for the individual too. Shared-ball rounds count for the team only. */
export const ownBall = (format: PastFormat) => ["Fourball", "Singles", "Stroke Play", "Stableford", "Counting Scores"].includes(format);
/** Counting Scores (owner 2026-12-08, as in the trip builder): everyone plays, each team's best `count` totals add up, and
 *  the lower team wins the round's point (a tie splits it). No matches; scores are entered for every player. */
export const COUNTING = "Counting Scores" as const;
export const DEFAULT_PAST_COUNT = 4;
export const isMatchRound = (kind: PastTripKind, format: PastFormat) => kind === "individual" ? format === "Singles" : TEAM_FORMATS.includes(format);

export const WINNER_METHODS = ["Lowest net total", "Lowest gross total", "Most Stableford points", "Most match points"] as const;
export type WinnerMethod = (typeof WINNER_METHODS)[number];

/** `id` is the player's key in matches and scores: their name while importing, their member row id once saved. */
/** `profileId`: the account picked for this player (owner 2026-12-09); they get the trip invite for this spot. */
export interface PastPlayer { id: string; name: string; handicap: number | null; team: 0 | 1 | null; profileId?: string }
/** `par`: the course par, asked for in files with individual scores (totals show against it); null in the team-only file. */
/** Shot results stored the way live scoring stores them (lib/platform/playerRounds.ts ShotResult): fairway left / center /
 *  right; green center = hit, "right" = missed (a past miss's direction isn't known — the 2026 historical import does the same). */
export type FairwayResult = "left" | "center" | "right";
export type GreenResult = "center" | "right";
/** `holePars`: each hole's par (from the course's scorecard, or typed), for hole-by-hole stats; null/absent when unknown. */
/** `count`: a Counting Scores round's scores that count per team. */
/** `holes`: 9 = a 9-hole course (owner 2026-12-09: The Cradle); its hole lists stay 18 long with holes 10–18 empty. Absent = 18. */
export interface PastRound { number: number; date: string | null; course: string; format: PastFormat; par: number | null; holePars?: (number | null)[] | null; count?: number; holes?: 9;
  /** false = stats were off for this round (owner 2026-12-09): no putts / fairways / greens kept or shown. */ stats?: false;
  /** "nassau" = Front 9 ½, Back 9 ½, Overall 1 (owner 2026-12-14); absent = Regular (1 a match). */ points?: "nassau";
  /** Points a match is worth (owner 2026-12-24); absent = 1. */ pointsPerMatch?: number;
  /** A Nassau round's Front / Back / Overall points (owner 2026-12-24); absent = half / half / full of pointsPerMatch. */ nassauPoints?: [number, number, number];
  /** The course's hole handicaps (1 = hardest), for net match play. */ strokeIndex?: (number | null)[] | null }
/** `nassau`: each part's winner (Front 9, Back 9, Overall). `result`: "2 & 1" when worked out from hole scores. `sideHoles`: a shared-ball match's score per hole for each side. */
export interface PastMatch { round: number; sides: [string[], string[]]; winner: 0 | 1 | "halved"; nassau?: [MatchWinner, MatchWinner, MatchWinner]; result?: string; sideHoles?: [(number | null)[], (number | null)[]] }
/** `putts` / `fairway` / `green`: per-hole stats (18 each), only on holes with strokes; null/absent when not kept. */
export interface PastScore { round: number; player: string; total: number; holes: (number | null)[] | null; putts?: (number | null)[] | null; fairway?: (FairwayResult | null)[] | null; green?: (GreenResult | null)[] | null }
export interface ImportedTrip {
  kind: PastTripKind; name: string; place: string; startDate: string; endDate: string;
  teamNames: [string, string] | null; method: WinnerMethod | null;
  players: PastPlayer[]; rounds: PastRound[]; matches: PastMatch[]; scores: PastScore[];
  /** What was remembered (owner 2026-12-09): "holes" (winners worked out from hole scores) or "winner" (only who won the trip). Absent = match winners. */
  remember?: "holes" | "winner";
  /** Only who won (remember "winner"): the winning team (or tied) and / or the champion's player key. */
  winner?: { team?: 0 | 1 | "tied"; champion?: string };
  /** The team result by strokes (owner 2026-12-12): "strokes" = every score, "counting" = each team's best `teamWinCount`. Absent = points. */
  teamWinBy?: PastTeamWinBy; teamWinCount?: number;
  /** Each team's color (lib/platform/teamColors ids; owner 2026-12-14); null / missing = the default. */
  teamColors?: [string | null, string | null];
  /** false: the team side was gross (its Handicaps switch off, owner 2026-12-12). */
  teamHandicaps?: false;
}
export type PastTeamWinBy = "strokes" | "counting";
/** `row` is the spreadsheet row (null = the whole sheet). */
export interface ImportProblem { sheet: string; row: number | null; message: string }

export const MAX_PLAYERS = 64, MAX_ROUNDS = 62, MAX_TRIP_DAYS = 31;

// ---------------------------------------------------------------- results (the same rules as the template's Results sheet)

/** A round's point values (owner 2026-12-24, the live-trip rule nassauPointsOf): points a match, and the Nassau parts
 *  (null when the round isn't Nassau; a 9-hole round never is). Older rounds: 1 a match, Nassau ½ / ½ / 1. */
export function roundPointValues(r: { points?: "nassau"; pointsPerMatch?: number; nassauPoints?: [number, number, number]; holes?: 9 }): PointValues {
  const perMatch = r.pointsPerMatch ?? 1, half = Math.ceil(perMatch) / 2; // halves only: 1½ a match = 1 / 1 / 1½
  return { perMatch, nassau: r.points === "nassau" && r.holes !== 9 ? r.nassauPoints ?? [half, half, perMatch] : null };
}
const halfSteps = (n: unknown, low: number, high: number) => typeof n === "number" && Number.isFinite(n) && n >= low && n <= high && Number.isInteger(n * 2);

export interface TeamRound { round: number; points: [number, number] }
export interface PlayerLine {
  player: string; name: string; team: 0 | 1 | null; rounds: number; gross: number | null; net: number | null; stableford: number | null;
  won: number; lost: number; halved: number; matchPoints: number; place: number | null;
}
export interface PastTripResults {
  teamRounds: TeamRound[]; teamTotals: [number, number] | null; teamWinner: 0 | 1 | "tied" | null;
  players: PlayerLine[]; champion: string | null;
  /** The team totals are strokes to par (lower wins), not points (owner 2026-12-12). */
  byStrokes?: true;
}

/** Team points per match round (1 a win, half each when halved), everyone's line, and the champion (null while tied or unscored). */
export function pastTripResults(trip: ImportedTrip): PastTripResults {
  const team = trip.kind !== "individual", solo = trip.kind !== "team";
  const formatOf = (round: number) => trip.rounds.find((r) => r.number === round)?.format;
  const teamRounds = team ? trip.rounds.filter((r) => TEAM_FORMATS.includes(r.format)).map((r) => {
    const points: [number, number] = [0, 0];
    for (const m of trip.matches.filter((x) => x.round === r.number)) {
      const values = roundPointValues(r);
      const got = matchPoints(m, values.nassau !== null, values); points[0] += got[0]; points[1] += got[1]; // the round's own points (Nassau: Front, Back, Overall)
    }
    return { round: r.number, points };
  }).concat(trip.rounds.filter((r) => r.format === COUNTING).map((r) => countingRound(trip, r))).sort((a, b) => a.round - b.round) : [];
  const strokes = team && !!trip.teamWinBy && trip.remember !== "winner" ? teamStrokes(trip) : null;
  const teamTotals: [number, number] | null = !team ? null : strokes ? strokes.totals
    : [teamRounds.reduce((s, r) => s + r.points[0], 0), teamRounds.reduce((s, r) => s + r.points[1], 0)];
  const teamWinner = trip.remember === "winner" ? trip.winner?.team ?? null
    : strokes ? (strokes.rounds === 0 ? null : strokes.totals[0] < strokes.totals[1] ? 0 : strokes.totals[1] < strokes.totals[0] ? 1 : "tied")
    : !teamTotals || teamTotals[0] + teamTotals[1] === 0 ? null : teamTotals[0] > teamTotals[1] ? 0 : teamTotals[1] > teamTotals[0] ? 1 : "tied";

  const players = trip.players.map((p): PlayerLine => {
    // The team-only trip records every match; with an individual winner, only own-ball matches count for the player.
    const counted = trip.matches.filter((m) => !solo || ownBall(formatOf(m.round) ?? "Alternate Shot"));
    const record = { won: 0, lost: 0, halved: 0 };
    let weighted = 0;
    for (const m of counted) {
      const side = m.sides[0].includes(p.id) ? 0 : m.sides[1].includes(p.id) ? 1 : null;
      if (side === null) continue;
      if (m.winner === "halved") record.halved++; else if (m.winner === side) record.won++; else record.lost++;
      // A round with its own points (owner 2026-12-24) counts them for Most match points; older rounds stay 1 a match.
      const r = trip.rounds.find((x) => x.number === m.round);
      if (r && (r.pointsPerMatch !== undefined || r.nassauPoints !== undefined)) { const values = roundPointValues(r); weighted += matchPoints(m, values.nassau !== null, values)[side] - (m.winner === "halved" ? 0.5 : m.winner === side ? 1 : 0); }
    }
    const mine = trip.scores.filter((s) => s.player === p.id);
    const strokes = mine.filter((s) => formatOf(s.round) !== "Stableford"), points = mine.filter((s) => formatOf(s.round) === "Stableford");
    const gross = strokes.length ? strokes.reduce((sum, s) => sum + s.total, 0) : null;
    return { player: p.id, name: p.name, team: p.team, rounds: mine.length, gross, net: gross === null ? null : gross - strokes.reduce((n, s) => n + (trip.rounds.find((r) => r.number === s.round)?.holes === 9 ? 0.5 : 1), 0) * (p.handicap ?? 0),
      stableford: points.length ? points.reduce((sum, s) => sum + s.total, 0) : null, ...record, matchPoints: record.won + record.halved / 2 + weighted, place: null };
  });
  if (solo && trip.method) {
    const [key, low] = ({ "Lowest net total": ["net", true], "Lowest gross total": ["gross", true], "Most Stableford points": ["stableford", false], "Most match points": ["matchPoints", false] } as const)[trip.method];
    // Gross / net (owner 2026-12-14: Review must match the Results leaderboard): to par over every stroke round anyone
    // posted, net taking each round's whole handicap strokes (half on 9 holes). Missing one of those rounds = DNF, ranked
    // after everyone who played them all; winning a match by forfeit counts as playing it.
    const strokeRounds = trip.rounds.filter((r) => ownBall(r.format) && r.format !== "Stableford" && trip.scores.some((s) => s.round === r.number));
    const forfeitWin = (id: string, n: number) => trip.matches.some((m) => m.round === n && m.result === "Forfeit" && m.winner !== "halved" && m.sides[m.winner].includes(id));
    const toParOf = (line: PlayerLine) => {
      const p = trip.players.find((x) => x.id === line.player);
      let sum = 0, any = false;
      for (const r of strokeRounds) {
        const sc = trip.scores.find((s) => s.player === line.player && s.round === r.number);
        if (!sc) continue;
        any = true;
        sum += sc.total - (r.par ?? 0) - (key === "net" ? Math.round((p?.handicap ?? 0) * (r.holes === 9 ? 0.5 : 1)) : 0);
      }
      return any ? sum : null;
    };
    const stroke = key === "gross" || key === "net";
    const value = (line: PlayerLine) => stroke ? toParOf(line) : line[key];
    const missed = (line: PlayerLine) => stroke ? strokeRounds.filter((r) => !trip.scores.some((s) => s.player === line.player && s.round === r.number) && !forfeitWin(line.player, r.number)).length : 0;
    for (const line of players) {
      const mine = value(line);
      if (mine === null) continue;
      line.place = 1 + players.filter((other) => {
        const v = value(other);
        if (v === null) return false;
        if (missed(other) !== missed(line)) return missed(other) < missed(line);
        return low ? v < mine : v > mine;
      }).length;
    }
  }
  const leaders = players.filter((p) => p.place === 1);
  if (trip.remember === "winner") return { teamRounds: [], teamTotals: null, teamWinner, players, champion: trip.winner?.champion ?? null };
  return { teamRounds: strokes ? [] : teamRounds, teamTotals, teamWinner, players, champion: leaders.length === 1 ? leaders[0].player : null, ...(strokes ? { byStrokes: true as const } : {}) };
}

/**
 * The team result by strokes (owner 2026-12-12): every own-ball round with scores on both teams; each team's counted
 * scores to par (net with handicaps; Total = as many as the smaller team has, Counted = `teamWinCount`, never more than
 * that), added up across the rounds. Lower wins. Shared-ball rounds (Scramble, Alternate Shot…) have no own scores.
 */
export function teamStrokes(trip: ImportedTrip): { totals: [number, number]; rounds: number } {
  const totals: [number, number] = [0, 0];
  let rounds = 0;
  for (const r of trip.rounds.filter((x) => ownBall(x.format) && x.format !== "Stableford")) {
    const toPar = (t: 0 | 1) => trip.scores.filter((s) => s.round === r.number && trip.players.find((p) => p.id === s.player)?.team === t).map((s) => {
      const p = trip.players.find((x) => x.id === s.player);
      const strokesBack = p?.handicap != null && trip.teamHandicaps !== false ? Math.round(p.handicap * (r.holes === 9 ? 0.5 : 1)) : 0;
      return s.total - strokesBack - (r.par ?? 0);
    }).sort((a, b) => a - b);
    const [a, b] = [toPar(0), toPar(1)];
    if (!a.length || !b.length) continue;
    const smaller = Math.min(a.length, b.length);
    const count = trip.teamWinBy === "counting" ? Math.max(1, Math.min(trip.teamWinCount ?? 4, smaller)) : smaller;
    totals[0] += a.slice(0, count).reduce((x, y) => x + y, 0);
    totals[1] += b.slice(0, count).reduce((x, y) => x + y, 0);
    rounds++;
  }
  return { totals, rounds };
}


/** A Counting Scores round's point: each team's best `count` totals (gross) added up; the lower team wins it. */
export function countingRound(trip: ImportedTrip, r: PastRound): TeamRound & { totals: [number | null, number | null]; counted: string[] } {
  const count = Math.max(1, r.count ?? DEFAULT_PAST_COUNT);
  const counted: string[] = [];
  const totals = ([0, 1] as const).map((t) => {
    const mine = trip.scores.filter((s) => s.round === r.number && trip.players.find((p) => p.id === s.player)?.team === t).sort((a, b) => a.total - b.total).slice(0, count);
    counted.push(...mine.map((s) => s.player));
    return mine.length ? mine.reduce((a, s) => a + s.total, 0) : null;
  }) as [number | null, number | null];
  const [a, b] = totals;
  const points: [number, number] = a === null || b === null ? [0, 0] : a < b ? [1, 0] : a > b ? [0, 1] : [0.5, 0.5];
  return { round: r.number, points, totals, counted };
}

/** golf_trip_imported_results.results back into a trip, or null when it isn't the shape import_golf_trip saves. */
export function importedTripFromJson(value: unknown): ImportedTrip | null {
  const v = value as Partial<ImportedTrip> | null;
  if (!v || typeof v !== "object" || !PAST_TRIP_KINDS.includes(v.kind as PastTripKind)) return null;
  if (![v.players, v.rounds, v.matches, v.scores].every(Array.isArray)) return null;
  if (!v.players!.every((p) => p && typeof p.id === "string" && typeof p.name === "string")) return null;
  if (!v.rounds!.every((r) => r && Number.isInteger(r.number) && typeof r.format === "string")) return null;
  if (!v.matches!.every((m) => m && Array.isArray(m.sides) && m.sides.length === 2 && (m.winner === 0 || m.winner === 1 || m.winner === "halved"))) return null;
  if (!v.scores!.every((s) => s && typeof s.player === "string" && typeof s.total === "number")) return null;
  return v as ImportedTrip;
}

/** What the Import screen shows before saving: the trip, the team result and the champion, by name. */
export interface ImportSummary {
  kind: PastTripKind; name: string; place: string; startDate: string; endDate: string;
  players: string[]; roundCount: number; matchCount: number; scoreCount: number;
  teams: { names: [string, string]; points: [number, number]; winner: string | null; /** `points` are strokes to par. */ byStrokes?: true } | null;
  champion: { name: string | null; method: WinnerMethod } | null;
}
export function importSummary(trip: ImportedTrip): ImportSummary {
  const results = pastTripResults(trip);
  const name = (id: string | null) => trip.players.find((p) => p.id === id)?.name ?? null;
  return {
    kind: trip.kind, name: trip.name, place: trip.place, startDate: trip.startDate, endDate: trip.endDate,
    players: trip.players.map((p) => p.name), roundCount: trip.rounds.length, matchCount: trip.matches.length, scoreCount: trip.scores.length,
    teams: trip.teamNames && results.teamTotals ? { names: trip.teamNames, points: results.teamTotals,
      winner: results.teamWinner === null ? null : results.teamWinner === "tied" ? "Tied" : trip.teamNames[results.teamWinner], ...(results.byStrokes ? { byStrokes: true as const } : {}) } : null,
    champion: trip.method ? { name: name(results.champion), method: trip.method } : null,
  };
}

// ---------------------------------------------------------------- the walkthrough's draft and the shared checks

/** Where a problem is fixed in the walkthrough. */
export type DraftStep = "kind" | "basics" | "won" | "rounds" | "players" | "matches" | "scores" | "winner";
/** `teams`: a team-name problem (the app shows those on its own Teams page, owner 2026-12-09). */
export interface DraftProblem { step: DraftStep; message: string; teams?: true }
/** The walkthrough's trip while it's being entered: anything may still be blank. `id`s are local keys. */
export interface TripDraft {
  kind: PastTripKind | null; name: string; place: string; startDate: string; endDate: string;
  teamNames: [string, string]; method: WinnerMethod | null;
  /** How Was It Won? (owner 2026-12-12): a small Handicaps switch on each winner. `handicaps` = the individual side,
   *  `teamHandicaps` = the team side (net matches / net strokes). false = off; missing = not set (older drafts and the
   *  spreadsheet: treated as on). Handicap boxes show when either side uses them. */
  handicaps?: boolean; teamHandicaps?: boolean;
  /** Nassau for every 18-hole match round (owner 2026-12-14: one switch on How Was It Won?). Missing = per round, as before. */
  nassau?: boolean;
  /** Points per match and the Nassau split for every match round (owner 2026-12-24: set beside the Nassau switch). App only; each round keeps its own copy. */
  pointsPerMatch?: number; nassauPoints?: [number, number, number];
  /** I took my own card off (owner 2026-12-14: I didn't play), so I'm not added back. App only. */ skipMe?: true;
  /** `profileId` / `username` / `photoUrl`: an account picked from search (owner 2026-12-09); only `profileId` is saved. */
  players: { id: string; name: string; handicap: number | null; team: 0 | 1 | null; profileId?: string; username?: string | null; photoUrl?: string | null }[];
  rounds: { number: number; date: string | null; course: string; format: PastFormat | null; par: number | null; holePars?: (number | null)[] | null; count?: number | null; holes?: 9; stats?: false; points?: "nassau"; pointsPerMatch?: number; nassauPoints?: [number, number, number]; strokeIndex?: (number | null)[] | null }[];
  /** `forfeit` (owner 2026-12-14): 0 / 1 = that side forfeited (both sides keep their names), the other side wins;
   *  true = Forfeit Match tapped but the side not picked yet (or an older draft with the forfeiting side left empty). */
  matches: { id: string; round: number; sides: [string[], string[]]; winner: 0 | 1 | "halved" | null; forfeit?: true | 0 | 1; nassau?: (MatchWinner | null)[]; sideHoles?: [(number | null)[], (number | null)[]] }[];
  /** The "What do you remember?" page (owner 2026-12-09). Absent = "matches". */
  remember?: "holes" | "matches" | "winner";
  winner?: { team?: 0 | 1 | "tied"; champion?: string };
  /** How Was It Won? (owner 2026-12-12): the team result by strokes instead of points; absent = points. */
  teamWinBy?: PastTeamWinBy | "points"; teamWinCount?: number;
  /** Teams page color boxes (owner 2026-12-14). */
  teamColors?: [string | null, string | null];
  /** The Players page's count (owner 2026-12-14): how many spots to fill. Missing = as many as are listed. */
  playerCount?: number;
  scores: { round: number; player: string; total: number | null; holes: (number | null)[] | null; putts?: (number | null)[] | null; fairway?: (FairwayResult | null)[] | null; green?: (GreenResult | null)[] | null }[];
}
/** Handicap boxes show unless Handicaps? is No — a net individual winner always needs them. */
export const handicapsShown = (draft: Pick<TripDraft, "handicaps" | "method"> & { teamHandicaps?: boolean }) => draft.handicaps !== false || draft.teamHandicaps === true || draft.method === "Lowest net total";
/** The team side plays net (matches with strokes, net team strokes): its own switch, else whatever the trip uses. */
export const teamNet = (draft: Pick<TripDraft, "handicaps" | "method"> & { teamHandicaps?: boolean }) => draft.teamHandicaps ?? handicapsShown(draft);
export const emptyDraft = (): TripDraft => ({ kind: null, name: "", place: "", startDate: "", endDate: "", teamNames: ["", ""], method: null, players: [], rounds: [], matches: [], scores: [] });
/** A finished trip back into a draft (so the spreadsheet's result goes through the same checks). */
export const draftFromTrip = (trip: ImportedTrip): TripDraft => ({
  kind: trip.kind, name: trip.name, place: trip.place, startDate: trip.startDate, endDate: trip.endDate,
  teamNames: trip.teamNames ?? ["", ""], method: trip.method, players: trip.players.map((p) => ({ ...p })),
  rounds: trip.rounds.map((r) => ({ ...r })), matches: trip.matches.map((m, i) => ({ id: `m${i}`, ...m })), scores: trip.scores.map((s) => ({ ...s })),
  ...(trip.teamWinBy ? { teamWinBy: trip.teamWinBy, ...(trip.teamWinCount ? { teamWinCount: trip.teamWinCount } : {}) } : {}),
  ...(trip.teamColors ? { teamColors: trip.teamColors } : {}),
});

/** The formats a kind of trip can use (the same lists as the templates). */
export const formatsFor = (kind: PastTripKind): PastFormat[] => kind === "individual" ? [...SOLO_FORMATS, "Singles"] : kind === "team" ? [...TEAM_FORMATS, COUNTING] : [...TEAM_FORMATS, COUNTING, ...SOLO_FORMATS];
/** Rounds with individual scores to enter: own-ball rounds when there's an individual winner, Counting Scores always. */
/** `strokes`: the team wins on strokes, so every own-ball round needs everyone's score (owner 2026-12-12). */
export const hasRoundScores = (kind: PastTripKind, format: PastFormat, strokes = false) => format === COUNTING || ((kind !== "team" || strokes) && ownBall(format));
/** The team result is by strokes (and scores were kept, not just who won). */
export const teamByStrokes = (d: Pick<TripDraft, "kind" | "teamWinBy" | "remember">) => !!d.kind && d.kind !== "individual" && (d.teamWinBy === "strokes" || d.teamWinBy === "counting") && d.remember !== "winner";
/** Players a side for a match round: Singles 1, the other team formats 2. */
export const playersPerSide = (format: PastFormat) => format === "Singles" ? 1 : 2;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (value: string) => ISO.test(value) && !Number.isNaN(Date.parse(`${value}T12:00:00Z`));
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Every rule a past trip must meet, whichever way it came in (walkthrough or spreadsheet), in plain words with the step
 * to fix it at. Returns the finished trip only when there's nothing to fix.
 */
/** `fullStats`: which cards the "no half-kept stats" rule looks at. A new import = every card; an edit to a saved trip =
 *  only the cards being changed, so a fix elsewhere (hole pars, a match) is never blocked by an older card. */
export function checkDraft(draft: TripDraft, today: string, fullStats: (score: { round: number; player: string }) => boolean = () => true): { trip: ImportedTrip | null; problems: DraftProblem[] } {
  const problems: DraftProblem[] = [];
  const flag = (step: DraftStep, message: string) => problems.push({ step, message });
  const kind = draft.kind;
  if (!kind) { flag("kind", "Pick the kind of trip."); return { trip: null, problems }; }
  const team = kind !== "individual", solo = kind !== "team";

  const name = draft.name.trim(), place = draft.place.trim();
  if (!name) flag("basics", "Add the trip name.");
  if (name.length > 120) flag("basics", "The trip name is too long.");
  if (!place) flag("basics", "Add where the trip was.");
  const start = validDate(draft.startDate) ? draft.startDate : null, end = validDate(draft.endDate) ? draft.endDate : null;
  if (!start) flag("basics", "Add the start date.");
  if (!end) flag("basics", "Add the end date.");
  if (start && end) {
    if (end < start) flag("basics", "The end date is before the start date.");
    else if ((Date.parse(end) - Date.parse(start)) / 86400000 >= MAX_TRIP_DAYS) flag("basics", `A trip can be at most ${MAX_TRIP_DAYS} days.`);
    if (end >= today) flag("basics", "This trip hasn't finished yet. Only past trips can be imported.");
  }
  const teamNames: [string, string] | null = team ? [draft.teamNames[0].trim(), draft.teamNames[1].trim()] : null;
  if (teamNames) {
    if (!teamNames[0] || !teamNames[1]) problems.push({ step: "players", message: "Name both teams.", teams: true });
    else if (sameName(teamNames[0], teamNames[1])) problems.push({ step: "players", message: "The two teams need different names.", teams: true });
  }
  const remember = draft.remember ?? "matches", onlyWinner = remember === "winner";
  // Only who won: rounds, matches and scores aren't asked for (their pages are skipped), so leftovers from before the
  // choice changed can't block saving (owner 2026-12-12).
  if (onlyWinner) draft = { ...draft, rounds: [], matches: [], scores: [] };
  if (solo && !draft.method && !onlyWinner) flag("won", "Pick how the individual winner is decided.");
  const strokes = teamByStrokes(draft);
  if (draft.teamWinBy !== undefined && !["points", "strokes", "counting"].includes(draft.teamWinBy)) flag("won", "Pick how the team winner is decided.");
  if (draft.teamWinBy === "counting" && !(Number.isInteger(draft.teamWinCount) && (draft.teamWinCount as number) >= 1 && (draft.teamWinCount as number) <= 8)) flag("won", "Scores that count per team should be 1 to 8.");

  const players = draft.players.filter((p) => p.name.trim());
  if (players.length < 2) flag("players", "Add at least two players.");
  if (players.length > MAX_PLAYERS) flag("players", `A trip can have at most ${MAX_PLAYERS} players.`);
  players.forEach((p, i) => {
    if (players.slice(0, i).some((o) => sameName(o.name, p.name))) flag("players", `${p.name.trim()} is listed twice.`);
    if (p.handicap !== null && (!Number.isFinite(p.handicap) || p.handicap < -10 || p.handicap > 54)) flag("players", `${p.name.trim()}'s handicap should be from -10 to 54.`);
    if (team && p.team === null) flag("players", `Pick ${p.name.trim()}'s team.`);
    if (p.profileId !== undefined && !/^[0-9a-f-]{36}$/i.test(p.profileId)) flag("players", `${p.name.trim()}'s account isn't valid.`);
    if (p.profileId && players.slice(0, i).some((o) => o.profileId === p.profileId)) flag("players", `${p.name.trim()} is added twice.`);
  });
  const player = (id: string) => players.find((p) => p.id === id);
  // Only who won the trip (owner 2026-12-09): the winning team and / or the champion.
  if (onlyWinner) {
    if (team && draft.winner?.team === undefined) flag("winner", "Pick the team that won.");
    if (solo && !(draft.winner?.champion && player(draft.winner.champion))) flag("winner", "Pick who won.");
  }

  const allowed = formatsFor(kind);
  // Only who won (owner 2026-12-12): no Rounds page, so no rounds are needed.
  if (!draft.rounds.length && !onlyWinner) flag("rounds", "Add at least one round.");
  if (draft.rounds.length > MAX_ROUNDS) flag("rounds", `A trip can have at most ${MAX_ROUNDS} rounds.`);
  draft.rounds.forEach((r, i) => {
    const label = `Round ${r.number}`;
    if (!Number.isInteger(r.number) || r.number < 1 || draft.rounds.slice(0, i).some((o) => o.number === r.number)) flag("rounds", `${label} is listed twice.`);
    if (!r.course.trim()) flag("rounds", `${label}: add the course.`);
    if (!r.format || !allowed.includes(r.format)) flag("rounds", `${label}: pick a format.`);
    if (r.date && !validDate(r.date)) flag("rounds", `${label}: the date isn't valid.`);
    if (r.date && start && end && (r.date < start || r.date > end)) flag("rounds", `${label}'s date isn't between the trip's start and end dates.`);
    const holeCount = r.holes === 9 ? 9 : 18;
    if (r.holes !== undefined && r.holes !== 9) flag("rounds", `${label}: a course has 9 or 18 holes.`);
    if (holeCount === 9 && (r.holePars ?? []).slice(9).some((h) => h !== null)) flag("rounds", `${label}: a 9-hole course has no holes 10–18.`);
    const allHolePars = (r.holePars ?? []).filter((h) => h !== null).length === holeCount;
    if (solo && !onlyWinner && r.format && ownBall(r.format) && r.par === null && !allHolePars) flag("rounds", `${label}: add the course par.`);
    if (r.par !== null && (!Number.isInteger(r.par) || r.par < 27 || r.par > 80)) flag("rounds", `${label}: the par should be a whole number, like 72.`);
    const holePars = r.holePars ?? [];
    if (holePars.some((h) => h !== null && (!Number.isInteger(h) || h < 3 || h > 6))) flag("rounds", `${label}: each hole's par should be 3, 4, 5 or 6.`);
    const known = holePars.filter((h): h is number => h !== null);
    if (known.length === holeCount && r.par !== null && known.reduce((a, b) => a + b, 0) !== r.par) flag("rounds", `${label}: the hole pars add up to ${known.reduce((a, b) => a + b, 0)}, not ${r.par}.`);
    if (r.format === COUNTING && r.count != null && (!Number.isInteger(r.count) || r.count < 1 || r.count > MAX_PLAYERS)) flag("rounds", `${label}: scores that count should be 1 or more.`);
    // Round points (owner 2026-12-24): 0.5 to 10 a match, Nassau parts 0 to 10 each, all in halves.
    if (r.pointsPerMatch !== undefined && !halfSteps(r.pointsPerMatch, 0.5, 10)) flag("rounds", `${label}: points per match should be 0.5 to 10, in halves.`);
    if (r.nassauPoints !== undefined && !(Array.isArray(r.nassauPoints) && r.nassauPoints.length === 3 && r.nassauPoints.every((n) => halfSteps(n, 0, 10)) && r.nassauPoints.some((n) => n > 0))) flag("rounds", `${label}: the Nassau points should be 0 to 10 each, in halves, and not all 0.`);
  });
  // A Counting Scores round needs at least one score on each team; so does every own-ball round when the team wins on strokes.
  if (team) for (const r of draft.rounds.filter((x) => x.format === COUNTING || (strokes && !!x.format && ownBall(x.format)))) {
    for (const t of [0, 1] as const) if (!draft.scores.some((s) => s.round === r.number && (s.total !== null || (s.holes ?? []).some((h) => h !== null)) && players.find((p) => p.id === s.player)?.team === t)) flag("scores", `Round ${r.number}: add the scores for ${teamNames?.[t] || `team ${t + 1}`}.`);
  }
  const round = (n: number) => draft.rounds.find((r) => r.number === n);

  // Each match's result: picked ("matches"), or worked out from the hole scores ("holes"), falling back to a pick.
  const decided = new Map<string, { winner: MatchWinner; nassau?: [MatchWinner, MatchWinner, MatchWinner]; result?: string }>();
  if (!onlyWinner) draft.matches.forEach((m, i) => {
    const r = round(m.round);
    const label = `Round ${m.round}, match ${draft.matches.filter((o, j) => o.round === m.round && j <= i).length}`;
    if (!r || !r.format) return flag("matches", `${label}: that round doesn't exist any more.`);
    if (!isMatchRound(kind, r.format)) return flag("matches", `${label}: ${r.format} has no matches.`);
    const per = playersPerSide(r.format);
    // Forfeit (owner 2026-12-14): both sides named, the side that forfeited picked; the other side wins.
    const forfeit = m.forfeit !== undefined, winnerByForfeit = forfeitWinnerOf(m);
    if (forfeit && winnerByForfeit === null) flag("matches", `${label}: pick who forfeited.`);
    m.sides.forEach((side, s) => {
      if (forfeit && m.forfeit === true && !side.length) return;
      if (side.length !== per) flag("matches", `${label}: ${r.format} is ${per === 1 ? "one player" : "two players"} a side.`);
      side.forEach((id) => {
        const p = player(id);
        if (!p) flag("matches", `${label}: a player here isn't on the trip any more.`);
        else if (team && p.team !== s) flag("matches", `${label}: ${p.name.trim()} isn't on ${teamNames?.[s] || `team ${s + 1}`}.`);
      });
    });
    const everyone = [...m.sides[0], ...m.sides[1]];
    if (new Set(everyone).size < everyone.length) flag("matches", `${label}: the same player is on both sides.`);
    for (const id of new Set(everyone)) {
      if (draft.matches.some((o, j) => j < i && o.round === m.round && [...o.sides[0], ...o.sides[1]].includes(id))) flag("matches", `${label}: ${player(id)?.name.trim() ?? "a player"} is already in a match in round ${m.round}.`);
    }
    if (forfeit) { if (winnerByForfeit !== null) decided.set(m.id, { winner: winnerByForfeit, result: "Forfeit" }); return; }
    const nassau = roundPointValues(r).nassau !== null;
    const fromHoles = remember === "holes" ? matchFromHoles(draft, m, r, player) : null;
    if (fromHoles) { decided.set(m.id, fromHoles); return; }
    // Hole by hole (owner 2026-12-12): the winner is only ever worked out from the holes, never picked.
    if (remember === "holes") { flag("scores", `${label}: add every hole to work out who won.`); return; }
    const parts = m.nassau ?? [];
    if (nassau) {
      if ([0, 1, 2].some((k) => parts[k] == null)) flag("matches", `${label}: pick who won the Front 9, Back 9 and Overall.`);
      else decided.set(m.id, { winner: parts[2] as MatchWinner, nassau: parts as [MatchWinner, MatchWinner, MatchWinner] });
    } else if (m.winner === null) flag("matches", `${label}: pick who won.`);
    else decided.set(m.id, { winner: m.winner });
  });

  // Kept scores: an individual winner's rounds, Counting Scores, and (hole by hole) every own-ball match round.
  const keepScore = (s: TripDraft["scores"][number]) => { const f = round(s.round)?.format; return !onlyWinner && (solo || f === COUNTING || (strokes && !!f && ownBall(f)) || (!!f && isMatchRound(kind, f) && ownBall(f))); };
  draft.scores.forEach((s, i) => {
    const r = round(s.round), p = player(s.player);
    if (!keepScore(s)) return;
    const label = `Round ${s.round}${p ? `, ${p.name.trim()}` : ""}`;
    if (!r || !r.format) return flag("scores", `${label}: that round doesn't exist any more.`);
    if (!p) return flag("scores", `${label}: that player isn't on the trip any more.`);
    if (!ownBall(r.format)) return flag("scores", `${label}: ${r.format} has no individual scores.`);
    const filled = (s.holes ?? []).filter((h): h is number => h !== null);
    if (s.holes && s.holes.some((h) => h !== null && (!Number.isInteger(h) || h < 1 || h > 15))) flag("scores", `${label}: each hole score should be a whole number from 1 to 15.`);
    if (filled.length && filled.length !== 9 && filled.length !== 18) flag("scores", `${label}: only ${filled.length} holes filled in.`);
    if (r.holes === 9 && (s.holes ?? []).slice(9).some((h) => h !== null)) flag("scores", `${label}: a 9-hole course has no holes 10–18.`);
    const stableford = r.format === "Stableford";
    if (s.total !== null && (!Number.isInteger(s.total) || s.total < 0 || s.total > 200)) flag("scores", `${label}: the total should be a whole number.`);
    if (stableford && s.total === null) flag("scores", `${label}: type the Stableford points.`);
    if (!stableford && s.total === null && !filled.length) flag("scores", `${label}: add the score.`);
    const sum = filled.reduce((a, b) => a + b, 0);
    if (!stableford && s.total !== null && filled.length && s.total !== sum) flag("scores", `${label}: total ${s.total} doesn't match the holes (${sum}).`);
    if (!stableford && s.total !== null && s.total < 18) flag("scores", `${label}: that total looks too low for strokes.`);
    if (draft.scores.slice(0, i).some((o) => o.round === s.round && o.player === s.player)) flag("scores", `${label}: has two scores for this round.`);
    // Hole stats: only on holes with strokes; putts no more than the strokes; a fairway only on a par 4 or 5.
    const strokesOn = (h: number) => s.holes?.[h] ?? null, holePar = (h: number) => r.holePars?.[h] ?? null;
    // Stats off for the round (owner 2026-12-14): pasted stats wait in the draft unchecked and aren't saved.
    for (let h = 0; h < (r.stats === false ? 0 : 18); h++) {
      const putts = s.putts?.[h] ?? null, fairway = s.fairway?.[h] ?? null, green = s.green?.[h] ?? null;
      if ((putts !== null || fairway !== null || green !== null) && strokesOn(h) === null) { flag("scores", `${label}: hole ${h + 1} has stats but no score.`); continue; }
      if (putts !== null && (!Number.isInteger(putts) || putts < 0 || putts > 10)) flag("scores", `${label}: hole ${h + 1}'s putts should be 0 to 10.`);
      else if (putts !== null && !puttsFit(strokesOn(h) as number, putts)) flag("scores", `${label}: hole ${h + 1}: ${puttsMisfitMessage(strokesOn(h) as number, putts)}.`);
      if (fairway !== null && !["left", "center", "right"].includes(fairway)) flag("scores", `${label}: hole ${h + 1}'s fairway isn't valid.`);
      else if (fairway !== null && holePar(h) === 3) flag("scores", `${label}: hole ${h + 1} is a par 3, so it has no fairway.`);
      if (green !== null && !["center", "right"].includes(green)) flag("scores", `${label}: hole ${h + 1}'s green isn't valid.`);
      // A green ticked hit that the score and putts rule out (owner 2026-12-30). New and changed cards only: older saved
      // cards with one of these don't block a fix elsewhere on the trip.
      else if (fullStats({ round: s.round as number, player: s.player }) && !greenFits(holePar(h), strokesOn(h) as number, putts, green === null ? null : green === "center")) flag("scores", `${label}: hole ${h + 1}: ${GREEN_MISFIT}.`);
    }
    // No half-kept stats (owner 2026-12-30): a card that keeps a stat keeps it on every hole played, so nothing has to be
    // guessed later. A stat left off the whole card is fine (it wasn't tracked). Fairways: par 4s and 5s only.
    if (r.stats !== false && fullStats({ round: s.round as number, player: s.player })) {
      const scored = Array.from({ length: 18 }, (_, h) => h).filter((h) => strokesOn(h) !== null);
      const gaps = (name: string, value: (h: number) => unknown, needs: (h: number) => boolean) => {
        const holes = scored.filter(needs), missing = holes.filter((h) => (value(h) ?? null) === null);
        if (missing.length && missing.length < holes.length) flag("scores", `${label}: ${name} missing on hole${missing.length > 1 ? "s" : ""} ${missing.map((h) => h + 1).join(", ")}.`);
      };
      gaps("putts", (h) => s.putts?.[h], () => true);
      gaps("green", (h) => s.green?.[h], () => true);
      gaps("fairway", (h) => s.fairway?.[h], (h) => holePar(h) !== null && (holePar(h) as number) >= 4);
    }
  });

  if (problems.length || !start || !end) return { trip: null, problems };
  const sortedRounds = [...draft.rounds].sort((a, b) => a.number - b.number);
  return { problems, trip: {
    kind, name, place, startDate: start, endDate: end, teamNames, method: solo && !onlyWinner ? draft.method : null,
    ...(remember === "holes" ? { remember: "holes" as const } : {}),
    ...(team && draft.teamHandicaps === false ? { teamHandicaps: false as const } : {}),
    ...(team && draft.teamColors?.some(Boolean) ? { teamColors: draft.teamColors } : {}),
    ...(strokes ? { teamWinBy: draft.teamWinBy as PastTeamWinBy, ...(draft.teamWinBy === "counting" ? { teamWinCount: draft.teamWinCount } : {}) } : {}),
    ...(onlyWinner ? { remember: "winner" as const, winner: { ...(team && draft.winner?.team !== undefined ? { team: draft.winner.team } : {}), ...(solo && draft.winner?.champion ? { champion: draft.winner.champion } : {}) } } : {}),
    players: players.map((p) => ({ id: p.id, name: p.name.trim().slice(0, 120), handicap: p.handicap === null || !handicapsShown(draft) ? null : Math.round(p.handicap * 10) / 10, team: team ? p.team : null, ...(p.profileId ? { profileId: p.profileId } : {}) })),
    rounds: sortedRounds.map((r) => {
      const holePars = r.holePars && r.holePars.some((h) => h !== null) ? r.holePars : null;
      const known = (holePars ?? []).filter((h): h is number => h !== null);
      return { number: r.number, date: r.date, course: r.course.trim().slice(0, 200), format: r.format as PastFormat,
        par: r.par ?? (known.length === (r.holes === 9 ? 9 : 18) ? known.reduce((a, b) => a + b, 0) : null), holePars, ...(r.format === COUNTING ? { count: r.count ?? DEFAULT_PAST_COUNT } : {}),
        ...(r.holes === 9 ? { holes: 9 as const } : {}), ...(r.stats === false ? { stats: false as const } : {}),
        ...(r.points === "nassau" && r.holes !== 9 && !onlyWinner ? { points: "nassau" as const } : {}), ...(r.strokeIndex?.some((x) => x != null) ? { strokeIndex: r.strokeIndex } : {}),
        // Round points (owner 2026-12-24): kept on match rounds only; 1 a match and the default Nassau split aren't saved.
        ...(!onlyWinner && isMatchRound(kind, r.format as PastFormat) && r.pointsPerMatch !== undefined && r.pointsPerMatch !== 1 ? { pointsPerMatch: r.pointsPerMatch } : {}),
        ...(!onlyWinner && isMatchRound(kind, r.format as PastFormat) && r.points === "nassau" && r.holes !== 9 && r.nassauPoints ? { nassauPoints: [...r.nassauPoints] as [number, number, number] } : {}) };
    }),
    matches: onlyWinner ? [] : draft.matches.map((m) => { const d = decided.get(m.id)!;
      return { round: m.round, sides: m.sides, winner: d.winner, ...(d.nassau ? { nassau: d.nassau } : {}), ...(d.result ? { result: d.result } : {}), ...(m.sideHoles ? { sideHoles: m.sideHoles } : {}) }; }),
    scores: draft.scores.filter(keepScore).map((s) => {
      const filled = (s.holes ?? []).filter((h): h is number => h !== null);
      // A round with stats off keeps no putts / fairways / greens (owner 2026-12-09).
      const statsOff = round(s.round)?.stats === false;
      const kept = <T,>(list: (T | null)[] | null | undefined) => !statsOff && filled.length && list && list.some((x) => x !== null) ? list : null;
      return { round: s.round, player: s.player, total: s.total ?? filled.reduce((a, b) => a + b, 0), holes: filled.length ? s.holes : null,
        putts: kept(s.putts), fairway: kept(s.fairway), green: kept(s.green) };
    }),
  } };
}

/** A draft as the server receives it (JSON from the walkthrough), or null when it isn't draft-shaped. Values are checked by checkDraft. */
export function draftFromJson(value: unknown): TripDraft | null {
  const v = value as Partial<TripDraft> | null;
  const str = (x: unknown) => typeof x === "string";
  const num = (x: unknown) => x === null || (typeof x === "number" && Number.isFinite(x));
  if (!v || typeof v !== "object" || !(v.kind === null || PAST_TRIP_KINDS.includes(v.kind as PastTripKind))) return null;
  if (![v.name, v.place, v.startDate, v.endDate].every(str) || !Array.isArray(v.teamNames) || v.teamNames.length !== 2 || !v.teamNames.every(str)) return null;
  if (v.handicaps !== undefined && typeof v.handicaps !== "boolean") return null;
  if (v.teamHandicaps !== undefined && typeof v.teamHandicaps !== "boolean") return null;
  if (v.nassau !== undefined && typeof v.nassau !== "boolean") return null;
  if (v.playerCount !== undefined && !(Number.isInteger(v.playerCount) && v.playerCount >= 1 && v.playerCount <= MAX_PLAYERS)) return null;
  if (v.teamColors !== undefined && !(Array.isArray(v.teamColors) && v.teamColors.length === 2 && v.teamColors.every((c) => c === null || (typeof c === "string" && c.length <= 32)))) return null;
  if (!(v.method === null || WINNER_METHODS.includes(v.method as WinnerMethod))) return null;
  if (![v.players, v.rounds, v.matches, v.scores].every((a) => Array.isArray(a) && a.length <= 2000)) return null;
  if (!v.players!.every((p) => p && str(p.id) && p.id.length <= 64 && str(p.name) && num(p.handicap) && (p.team === null || p.team === 0 || p.team === 1)
    && (p.profileId === undefined || (str(p.profileId) && p.profileId.length <= 64)) && (p.username == null || (str(p.username) && p.username.length <= 64)) && (p.photoUrl == null || (str(p.photoUrl) && p.photoUrl.length <= 2000)))) return null;
  const eighteen = (x: unknown, each: (y: unknown) => boolean) => x === undefined || x === null || (Array.isArray(x) && x.length === 18 && x.every(each));
  const shot = (allowed: string[]) => (y: unknown) => y === null || (typeof y === "string" && allowed.includes(y));
  if (!v.rounds!.every((r) => r && Number.isInteger(r.number) && (r.date === null || str(r.date)) && str(r.course) && (r.format === null || str(r.format)) && num(r.par) && eighteen(r.holePars, num) && (r.count === undefined || num(r.count)) && (r.holes === undefined || r.holes === 9) && (r.stats === undefined || r.stats === false)
    && (r.points === undefined || r.points === "nassau") && (r.pointsPerMatch === undefined || num(r.pointsPerMatch)) && (r.nassauPoints === undefined || (Array.isArray(r.nassauPoints) && r.nassauPoints.length === 3 && r.nassauPoints.every(num))) && (r.strokeIndex == null || (Array.isArray(r.strokeIndex) && r.strokeIndex.length <= 18 && r.strokeIndex.every(num))))) return null;
  const winnerish = (w: unknown) => [0, 1, "halved", null].includes(w as never);
  if (!v.matches!.every((m) => m && str(m.id) && Number.isInteger(m.round) && Array.isArray(m.sides) && m.sides.length === 2 && m.sides.every((s) => Array.isArray(s) && s.length <= 4 && s.every(str)) && winnerish(m.winner)
    && (m.nassau === undefined || (Array.isArray(m.nassau) && m.nassau.length <= 3 && m.nassau.every(winnerish)))
    && (m.sideHoles === undefined || (Array.isArray(m.sideHoles) && m.sideHoles.length === 2 && m.sideHoles.every((h) => Array.isArray(h) && h.length === 18 && h.every(num)))))) return null;
  if (v.remember !== undefined && !["holes", "matches", "winner"].includes(v.remember)) return null;
  if (v.teamWinBy !== undefined && !["points", "strokes", "counting"].includes(v.teamWinBy)) return null;
  if (v.teamWinCount !== undefined && !(Number.isInteger(v.teamWinCount) && v.teamWinCount >= 1 && v.teamWinCount <= 8)) return null;
  if (v.winner !== undefined && (typeof v.winner !== "object" || v.winner === null || (v.winner.team !== undefined && ![0, 1, "tied"].includes(v.winner.team as never)) || (v.winner.champion !== undefined && !str(v.winner.champion)))) return null;
  if (!v.scores!.every((s) => s && Number.isInteger(s.round) && str(s.player) && num(s.total) && (s.holes === null || (Array.isArray(s.holes) && s.holes.length === 18 && s.holes.every(num)))
    && eighteen(s.putts, num) && eighteen(s.fairway, shot(["left", "center", "right"])) && eighteen(s.green, shot(["center", "right"])))) return null;
  return v as TripDraft;
}

// ---------------------------------------------------------------- fixing results after the trip is added

/** One round's score for one player: a total and/or holes; both null removes the score. */
export interface ScoreChange { round: number; player: string; total: number | null; holes: (number | null)[] | null; putts?: (number | null)[] | null; fairway?: (FairwayResult | null)[] | null; green?: (GreenResult | null)[] | null }
/** A round's hole pars (organizer only). */
export interface ParChange { round: number; holePars: (number | null)[] }
/** `index` is the match's position in the trip's matches. `nassau`: Front, Back, Overall in a Nassau round (owner 2026-12-24). */
export interface MatchChange { index: number; winner: 0 | 1 | "halved"; nassau?: [MatchWinner, MatchWinner, MatchWinner] }
/** A round's settings (organizer only, owner 2026-12-24). `nassauPoints` null = back to the default split. */
export interface RoundChange { round: number; format?: PastFormat; pointsPerMatch?: number; nassau?: boolean; nassauPoints?: [number, number, number] | null }
export interface ResultChanges { scores: ScoreChange[]; matches: MatchChange[]; pars?: ParChange[]; rounds?: RoundChange[] }

const TWO_A_SIDE: PastFormat[] = ["Fourball", "Alternate Shot", "Chapman", "Scramble", "Shamble"];
/** The formats a saved round may switch to (owner 2026-12-24, option A): match formats with the same players a side. */
export const sameKindFormats = (format: PastFormat): PastFormat[] => TWO_A_SIDE.includes(format) ? [...TWO_A_SIDE] : [format];

/** A saved trip back into a draft for fixing: keeps what draftFromTrip leaves out (hole-by-hole, gross team play, forfeits). */
function draftForEdit(trip: ImportedTrip): TripDraft {
  const d = draftFromTrip(trip);
  if (trip.remember === "holes") d.remember = "holes";
  if (trip.teamHandicaps === false) d.teamHandicaps = false;
  d.matches = d.matches.map((m, i) => {
    const saved = trip.matches[i];
    if (saved.result !== "Forfeit" || saved.winner === "halved") return m;
    const loser = saved.winner === 0 ? 1 : 0;
    return { ...m, forfeit: saved.sides[loser].length ? loser : true };
  });
  return d;
}

/**
 * Applies score and match fixes to a saved trip. A player (`editor.organizer` false) may change only their own scores;
 * the organizer may change any score, match winner or round's hole pars. The changed trip must still pass every check.
 */
export function applyResultChanges(trip: ImportedTrip, changes: ResultChanges, editor: { memberId: string; organizer: boolean }, today: string):
  { ok: true; trip: ImportedTrip } | { ok: false; error: string } {
  const pars = changes.pars ?? [], rounds = changes.rounds ?? [];
  if (!changes.scores.length && !changes.matches.length && !pars.length && !rounds.length) return { ok: false, error: "Nothing changed." };
  if (!editor.organizer && (changes.matches.length || pars.length || rounds.length || changes.scores.some((s) => s.player !== editor.memberId))) return { ok: false, error: "You can only change your own scores." };
  const draft = draftForEdit(trip);
  for (const c of rounds) {
    const r = draft.rounds.find((x) => x.number === c.round);
    if (!r || !r.format) return { ok: false, error: "That round isn't on the trip." };
    if (c.format !== undefined && c.format !== r.format) {
      if (!sameKindFormats(r.format).includes(c.format)) return { ok: false, error: `Round ${c.round} can't switch to ${c.format}. Only formats with the same players a side can.` };
      r.format = c.format;
      // Own ball (Fourball) plays off players' cards, so a shared ball's per-side holes go.
      if (ownBall(c.format)) draft.matches.filter((m) => m.round === r.number).forEach((m) => { delete m.sideHoles; });
    }
    const pointsChange = c.pointsPerMatch !== undefined || c.nassau !== undefined || c.nassauPoints !== undefined;
    if (pointsChange && !isMatchRound(trip.kind, r.format)) return { ok: false, error: `Round ${c.round} has no matches, so it has no points to set.` };
    if (c.pointsPerMatch !== undefined) r.pointsPerMatch = c.pointsPerMatch;
    if (c.nassau === true) {
      if (r.holes === 9) return { ok: false, error: "A 9-hole round can't be Nassau." };
      r.points = "nassau";
    }
    if (c.nassau === false) {
      delete r.points; delete r.nassauPoints;
      draft.matches.filter((m) => m.round === r.number).forEach((m) => { delete m.nassau; });
    }
    if (c.nassauPoints === null) delete r.nassauPoints;
    else if (c.nassauPoints !== undefined && c.nassau !== false) r.nassauPoints = c.nassauPoints;
  }
  for (const c of pars) {
    const r = draft.rounds.find((x) => x.number === c.round);
    if (!r) return { ok: false, error: "That round isn't on the trip." };
    r.holePars = c.holePars;
    const known = c.holePars.filter((h): h is number => h !== null);
    if (known.length === (r.holes === 9 ? 9 : 18)) r.par = known.reduce((a, b) => a + b, 0);
  }
  for (const m of changes.matches) {
    if (!Number.isInteger(m.index) || !draft.matches[m.index]) return { ok: false, error: "That match isn't on the trip." };
    draft.matches[m.index].winner = m.nassau ? m.nassau[2] : m.winner;
    if (m.nassau) draft.matches[m.index].nassau = [...m.nassau];
  }
  for (const s of changes.scores) {
    if (!trip.players.some((p) => p.id === s.player) || !trip.rounds.some((r) => r.number === s.round)) return { ok: false, error: "That score isn't on the trip." };
    draft.scores = draft.scores.filter((o) => !(o.round === s.round && o.player === s.player));
    if (s.total !== null || (s.holes && s.holes.some((h) => h !== null))) draft.scores.push({ round: s.round, player: s.player, total: s.total, holes: s.holes, putts: s.putts ?? null, fairway: s.fairway ?? null, green: s.green ?? null });
  }
  // A saved trip is in the past by definition, so its own end date can't trip the "hasn't finished" rule here.
  const dayAfterTrip = new Date(Date.parse(`${trip.endDate}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
  const checked = checkDraft(draft, today > trip.endDate ? today : dayAfterTrip, (card) => changes.scores.some((s) => s.round === card.round && s.player === card.player));
  if (!checked.trip) return { ok: false, error: checked.problems[0]?.message ?? "That change isn't valid." };
  // A round change never drops what was saved (owner 2026-12-24: "the saved matches and scores stay exactly as they are").
  if (rounds.length && (checked.trip.scores.length !== trip.scores.length || checked.trip.matches.length !== trip.matches.length)) return { ok: false, error: "That change would lose saved scores or matches, so it can't be saved." };
  return { ok: true, trip: checked.trip };
}

/** Score and match fixes as the server receives them, or null when they aren't that shape. */
export function resultChangesFromJson(value: unknown): ResultChanges | null {
  const v = value as Partial<ResultChanges> | null;
  if (!v || !Array.isArray(v.scores) || !Array.isArray(v.matches) || v.scores.length > 400 || v.matches.length > 150) return null;
  const num = (x: unknown) => x === null || (typeof x === "number" && Number.isFinite(x));
  if (!v.scores.every((s) => s && Number.isInteger(s.round) && typeof s.player === "string" && num(s.total) && (s.holes === null || (Array.isArray(s.holes) && s.holes.length === 18 && s.holes.every(num))))) return null;
  const winner = (w: unknown) => [0, 1, "halved"].includes(w as never);
  if (!v.matches.every((m) => m && Number.isInteger(m.index) && winner(m.winner) && (m.nassau === undefined || (Array.isArray(m.nassau) && m.nassau.length === 3 && m.nassau.every(winner))))) return null;
  const number = (x: unknown) => typeof x === "number" && Number.isFinite(x);
  const formats = [...TEAM_FORMATS, ...SOLO_FORMATS, COUNTING] as string[];
  if (v.rounds !== undefined && (!Array.isArray(v.rounds) || v.rounds.length > 62 || !v.rounds.every((r) => r && Number.isInteger(r.round)
    && (r.format === undefined || formats.includes(r.format)) && (r.pointsPerMatch === undefined || number(r.pointsPerMatch))
    && (r.nassau === undefined || typeof r.nassau === "boolean")
    && (r.nassauPoints === undefined || r.nassauPoints === null || (Array.isArray(r.nassauPoints) && r.nassauPoints.length === 3 && r.nassauPoints.every(number)))))) return null;
  const eighteen = (x: unknown, each: (y: unknown) => boolean) => x === undefined || x === null || (Array.isArray(x) && x.length === 18 && x.every(each));
  const shot = (allowed: string[]) => (y: unknown) => y === null || (typeof y === "string" && allowed.includes(y));
  if (!v.scores.every((s) => eighteen(s.putts, num) && eighteen(s.fairway, shot(["left", "center", "right"])) && eighteen(s.green, shot(["center", "right"])))) return null;
  if (v.pars !== undefined && (!Array.isArray(v.pars) || v.pars.length > 62 || !v.pars.every((c) => c && Number.isInteger(c.round) && Array.isArray(c.holePars) && c.holePars.length === 18 && c.holePars.every(num)))) return null;
  return v as ResultChanges;
}

/**
 * A match's result from the hole scores (remember "holes", owner 2026-12-09), or null when a hole is missing. Singles: each
 * player's holes; Fourball: the better of the two on each hole; shared-ball formats: the side's own score per hole.
 * Net (Handicaps? not No, and the course's hole handicaps known): strokes off the lowest handicap in the match.
 */
function matchFromHoles(draft: TripDraft, m: TripDraft["matches"][number], r: TripDraft["rounds"][number], player: (id: string) => TripDraft["players"][number] | undefined) {
  const holeCount: 9 | 18 = r.holes === 9 ? 9 : 18;
  const nassau = r.points === "nassau" && holeCount === 18;
  if (!r.format || !ownBall(r.format)) {
    const sides = m.sideHoles;
    if (!sides) return null;
    const played = matchPlay(sides, holeCount, nassau);
    return played ? { winner: played.winner, ...(played.nassau ? { nassau: played.nassau } : {}), result: played.text } : null;
  }
  const net = teamNet(draft);
  const everyone = [...m.sides[0], ...m.sides[1]];
  const hcp = (id: string) => (net ? player(id)?.handicap : null) ?? null;
  const low = everyone.every((id) => hcp(id) !== null) ? Math.min(...everyone.map((id) => hcp(id) as number)) : null;
  const holesOf = (id: string) => {
    const card = draft.scores.find((s) => s.round === m.round && s.player === id)?.holes ?? null;
    if (!card) return null;
    const extra = low === null ? null : strokesByHole((hcp(id) as number) - low, r.strokeIndex, holeCount);
    return card.map((x, h) => x == null ? null : x - (extra?.[h] ?? 0));
  };
  const side = (ids: string[]) => {
    const cards = ids.map(holesOf);
    return Array.from({ length: 18 }, (_, h) => {
      const scores = cards.map((c) => c?.[h]).filter((x): x is number => x != null);
      return scores.length ? Math.min(...scores) : null; // Fourball: the better ball (a pick-up leaves the partner's)
    });
  };
  const played = matchPlay([side(m.sides[0]), side(m.sides[1])], holeCount, nassau);
  return played ? { winner: played.winner, ...(played.nassau ? { nassau: played.nassau } : {}), result: played.text } : null;
}

/** One draft match's result from its hole scores (the app's Scores page shows it), or null while a hole is missing. */
/** Who wins a forfeited match: the side that didn't forfeit (older drafts: the only side named); null = not picked. */
export function forfeitWinnerOf(m: TripDraft["matches"][number]): 0 | 1 | null {
  if (m.forfeit === 0) return 1;
  if (m.forfeit === 1) return 0;
  return m.sides[0].length && !m.sides[1].length ? 0 : m.sides[1].length && !m.sides[0].length ? 1 : null;
}
export function draftMatchResult(draft: TripDraft, m: TripDraft["matches"][number]): { winner: MatchWinner; nassau?: [MatchWinner, MatchWinner, MatchWinner]; result?: string } | null {
  const r = draft.rounds.find((x) => x.number === m.round);
  if (!r?.format) return null;
  if (m.forfeit !== undefined) { const w = forfeitWinnerOf(m); return w === null ? null : { winner: w, result: "Forfeit" }; }
  // "Who won the matches" (owner 2026-12-17): the picked winner (and Nassau parts) is the result.
  if ((draft.remember ?? "matches") !== "holes") {
    const parts = m.nassau && m.nassau.length === 3 && m.nassau.every((x) => x !== null) ? m.nassau as [MatchWinner, MatchWinner, MatchWinner] : undefined;
    return m.winner === null ? null : { winner: m.winner, ...(parts && r.points === "nassau" ? { nassau: parts } : {}) };
  }
  return matchFromHoles(draft, m, r, (id) => draft.players.find((p) => p.id === id));
}
