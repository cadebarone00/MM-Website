import type { SavedGolfTrip } from "./golfTripCreate";
import { toParLabel } from "./teamWin.ts";
import type { GolfLeaderboardEntry, GolfMatchCompetitor, GolfMatchPairing, GolfMatchPreview, GolfMatchSide, RoundScoring } from "./golfTripPreviewFixture";
import type { PlayerRound, PlayerRoundHole } from "./playerRounds";
import { tripStats } from "./tripStats.ts";
import type { TripStatsView } from "@/components/platform/GolfTripStats";
import { COUNTING, countingRound, DEFAULT_PAST_COUNT, ownBall, pastTripResults, roundPointValues, type ImportedTrip, type PastRound, type PastScore, type PastTripResults } from "./pastTripModel.ts";
import type { CountingResult } from "./countingScores.ts";
import { matchPoints, pointsLabel } from "./pastMatchPlay.ts";

/**
 * An imported past trip (golf_trip_imported_results) in the shapes Golf Trip Home already draws for a live trip:
 * each round's leaderboard (totals to par, nets, Stableford points, hole-by-hole cards when entered), every match
 * with its final result, and the team points. Like historicalTripStandings, a shared-ball round (no individual
 * scores) shows the standings from the last own-ball round before it. Nothing is made up: no pars per hole, no margins.
 */

export interface ImportedTripView {
  previewMatch: GolfMatchPreview;
  /** The teams' colors picked when importing (owner 2026-12-14), for the Golf tab's team colors. */
  teamColors?: [string | null, string | null];
  /** Each round's format for the schedule draft ("round<n>Format"). */
  roundFormats: Record<string, string>;
  /** Counting Scores rounds (owner 2026-12-08), shown like a live trip's: each team's total, who counted. `strokes`: shown as
   *  stroke totals (the round has no par). */
  countingRounds: { round: number; count: number; points: number; net: boolean; strokes: boolean; result: CountingResult }[];
  competitionType: { individual: string | null; team: string | null };
  teamNames: [string, string] | null;
  results: PastTripResults;
  /** The Stats section, from the hole-by-hole cards that have pars (null when no card has any). */
  tripStats: TripStatsView | null;
  /** Per round (owner 2026-12-17): false when that round kept no stats, so the match boxes only show stats that exist. */
  roundStats: Record<string, boolean>;
  /** Shown above the trip: the final team score and the champion, by name. */
  headline: { team: string | null; champion: string | null };
}

/** A card's holes with both strokes and a known par, in the live scorecard's shape (PlayerRoundHole). */
function cardHoles(round: PastRound, score: PastScore | undefined): PlayerRoundHole[] {
  if (!score?.holes) return [];
  return score.holes.flatMap((strokes, h) => {
    const par = round.holePars?.[h] ?? null;
    const kept = round.stats !== false; // stats off for the round (owner 2026-12-09): none shown
    return strokes === null || par === null ? [] : [{ number: h + 1, par, strokes, putts: kept ? score.putts?.[h] ?? null : null, fairway: kept ? score.fairway?.[h] ?? null : null, green: kept ? score.green?.[h] ?? null : null }];
  });
}
/**
 * A team's fairways and greens hit on the Team Points card (owner 2026-12-19: imported trips showed 0%), the same rule
 * as a live trip (teamCardStats): every hole its players kept stats on, fairways on par 4s and 5s only, a hit = "center".
 */
function teamPcts(trip: ImportedTrip, team: 0 | 1): { fairwayPct: string; greenPct: string } {
  const pct = (hit: number, of: number) => of ? `${Math.round((hit / of) * 100)}%` : "—";
  const onTeam = new Set(trip.players.filter((p) => p.team === team).map((p) => p.id));
  let fairways = 0, fairwaysHit = 0, greens = 0, greensHit = 0;
  for (const score of trip.scores) {
    const round = trip.rounds.find((r) => r.number === score.round);
    if (!round || !onTeam.has(score.player)) continue;
    for (const hole of cardHoles(round, score)) {
      if (hole.fairway && hole.par !== 3) { fairways++; if (hole.fairway === "center") fairwaysHit++; }
      if (hole.green) { greens++; if (hole.green === "center") greensHit++; }
    }
  }
  return { fairwayPct: pct(fairwaysHit, fairways), greenPct: pct(greensHit, greens) };
}
const fullPars = (round: PastRound) => {
  const pars = round.holes === 9 ? round.holePars?.slice(0, 9) : round.holePars; // a 9-hole course: holes 1–9
  return pars && pars.every((h) => h !== null) ? pars as number[] : [];
};

const toPar = (value: number | null) => value === null ? "—" : value === 0 ? "E" : value > 0 ? `+${value}` : String(value);
const FINAL_SIDE = (name: string, winPct: number): GolfMatchSide => ({ name, winPct, fairwayPct: "—", greenPct: "—", putts: "—", score: "—" });

/** `usernames`: player id → the real username of the account picked for them at import (shown before they join). */
export function importedTripView(trip: ImportedTrip, members: SavedGolfTrip["members"] = [], usernames: Record<string, string> = {}): ImportedTripView {
  const results = pastTripResults(trip);
  const rounds = [...trip.rounds].sort((a, b) => a.number - b.number);
  // A "who won" import has no rounds (owner 2026-12-12): show the trip as one round on its last day, no course.
  const last = rounds.at(-1) ?? { number: 1, date: trip.endDate, course: "", format: "Stroke Play" as const, par: null };
  const member = (id: string) => members.find((m) => m.id === id && m.invitationStatus === "accepted");
  const line = (id: string) => results.players.find((p) => p.player === id);
  const golfer = (id: string, course: string) => {
    const p = trip.players.find((x) => x.id === id);
    return {
    ...(trip.teamColors ? { teamColors: trip.teamColors } : {}), name: p?.name ?? "Unknown player", hcp: p?.handicap ?? 0, thru: "F", score: "", teeTime: "", course, points: line(id)?.matchPoints,
      avatarUrl: member(id)?.avatarUrl ?? null, username: member(id)?.username ?? usernames[id] ?? null };
  };

  // One round's leaderboard: totals run through that round (own-ball rounds only), "today" is that round.
  const standings = (upTo: number, shown: number | null): GolfLeaderboardEntry[] => trip.players.map((p) => {
    const counted = rounds.filter((r) => r.number <= upTo && ownBall(r.format));
    // Missed a round someone else posted a score in = DNF (owner 2026-12-14); their posted scores still count.
    const forfeitWin = (n: number) => trip.matches.some((m) => m.round === n && m.result === "Forfeit" && m.winner !== "halved" && m.sides[m.winner].includes(p.id));
    const dnf = counted.some((r) => trip.scores.some((s) => s.round === r.number) && !trip.scores.some((s) => s.player === p.id && s.round === r.number) && !forfeitWin(r.number));
    const score = (n: number) => trip.scores.find((s) => s.player === p.id && s.round === n);
    const strokes = counted.filter((r) => r.format !== "Stableford" && r.par !== null && score(r.number));
    const points = counted.filter((r) => r.format === "Stableford" && score(r.number));
    const gross = strokes.length ? strokes.reduce((sum, r) => sum + score(r.number)!.total - r.par!, 0) : null;
    // A 9-hole round takes half the handicap (owner 2026-12-09: The Cradle).
    // Whole handicap strokes each round (half on 9 holes), the same as Review's winner (owner 2026-12-14).
    const net = gross === null ? null : gross - strokes.reduce((sum, r) => sum + Math.round((p.handicap ?? 0) * (r.holes === 9 ? 0.5 : 1)), 0);
    const today = shown === null ? undefined : score(shown);
    const todayRound = rounds.find((r) => r.number === shown);
    const stablefordToday = todayRound?.format === "Stableford";
    const todayGross = today && !stablefordToday && todayRound?.par != null ? today.total - todayRound.par : null;
    const todayHcp = (p.handicap ?? 0) * (todayRound?.holes === 9 ? 0.5 : 1);
    const entry: GolfLeaderboardEntry = {
      position: "", golfer: { ...golfer(p.id, todayRound?.course ?? ""), thru: today ? "F" : "" },
      total: toPar(gross), netTotal: toPar(net), today: toPar(todayGross), netToday: toPar(todayGross === null ? null : todayGross - todayHcp),
      thru: today ? "F" : "—", holes: today?.holes ?? Array<null>(18).fill(null),
      ...(today?.putts && todayRound?.stats !== false ? { putts: today.putts } : {}),
      ...(todayRound && today && cardHoles(todayRound, today).length ? { holeDetails: cardHoles(todayRound, today) } : {}),
    };
    if (dnf) { entry.inContention = false; entry.dnf = true; }
    if (points.length) entry.pointsTotal = points.reduce((sum, r) => sum + score(r.number)!.total, 0);
    if (stablefordToday && today) entry.pointsToday = today.total;
    return entry;
  });
  const lastOwnBall = (n: number) => rounds.filter((r) => r.number <= n && ownBall(r.format)).at(-1)?.number;
  const roundStandings = rounds.map((r) => {
    const standingsRound = ownBall(r.format) ? r.number : lastOwnBall(r.number);
    const shownRound = rounds.find((x) => x.number === standingsRound);
    return { round: r.number, standingsRound, datePlayed: r.date ?? undefined, format: r.format, par: shownRound ? fullPars(shownRound) : [],
      leaderboard: standings(r.number, standingsRound ?? null) };
  });

  const side = (ids: string[], course: string): GolfMatchCompetitor => ({ golfers: ids.map((id) => golfer(id, course)), thru: "F", course });
  // A forfeit saved with the forfeiting side left empty (imports before 2026-12-14): that side is the player(s) of that
  // team who have no other match that round, when that's exactly the right number — so the name shows, not "TBD".
  const filledSides = (m: ImportedTrip["matches"][number]): [string[], string[]] => {
    if (m.result !== "Forfeit" || m.winner === "halved") return m.sides;
    const empty = m.winner === 0 ? 1 : 0, size = m.sides[m.winner].length;
    if (m.sides[empty].length || !size) return m.sides;
    const busy = new Set(trip.matches.filter((x) => x.round === m.round).flatMap((x) => [...x.sides[0], ...x.sides[1]]));
    const onTeam = (p: (typeof trip.players)[number]) => trip.kind === "individual" || p.team === empty;
    const free = trip.players.filter((p) => onTeam(p) && !busy.has(p.id)).map((p) => p.id);
    if (free.length !== size) return m.sides;
    return empty === 0 ? [free, m.sides[1]] : [m.sides[0], free];
  };
  const halves = pointsLabel;
  const matches: GolfMatchPairing[] = trip.matches.map((m) => {
    const round = rounds.find((r) => r.number === m.round);
    const course = round?.course ?? "";
    const sidesShown = filledSides(m);
    // What the match card shows (owner 2026-12-14): a Nassau round its points earned ("1½", the side with more
    // leads); any other round its result ("3&2", "1 UP", "FORFEIT").
    // The round's own points (owner 2026-12-24): points a match and the Nassau split.
    const values = roundPointValues(round ?? {});
    const nassau = values.nassau !== null;
    const pts = nassau ? matchPoints(m, true, values) : null;
    const leaderOf = pts ? (pts[0] === pts[1] ? "halved" : pts[0] > pts[1] ? 0 : 1) : m.winner;
    const standing = leaderOf === "halved" ? { leader: null, up: 0 } : { leader: leaderOf === 0 ? "left" as const : "right" as const, up: 1 };
    // Nassau: each side shows its own points ("1½" and "½"); otherwise the leader shows how it ended ("3 & 2").
    const text = m.result === "Forfeit" ? "FORFEIT" : leaderOf === "halved" && !pts ? "AS"
      : pts ? halves(Math.max(pts[0], pts[1])) : m.result ? m.result.replace(/\s*&\s*/, " & ").toUpperCase() : "WON";
    const sideScores: [string, string] | undefined = pts && m.result !== "Forfeit" ? [halves(pts[0]), halves(pts[1])] : undefined;
    // A finished match: 100 / 0 for the winner, 50 each when halved (matchWinPct's rule for a match that's over).
    const left = m.winner === "halved" ? 50 : m.winner === 0 ? 100 : 0;
    const sides: [GolfMatchSide, GolfMatchSide] = [FINAL_SIDE("", left), FINAL_SIDE("", 100 - left)];
    // Each player's points in the team pop-up (owner 2026-12-19: totals were off): what the match is really worth to each
    // side, the same rule as the team score (Nassau ½ / ½ / 1, a forfeit the full match), not 1 per win.
    const earned = matchPoints(m, nassau, values);
    return { left: { ...side(sidesShown[0], course), points: earned[0] }, right: { ...side(sidesShown[1], course), points: earned[1] }, gross: standing, net: standing, round: m.round, result: text, ...(sideScores ? { sideScores } : {}), sides };
  });

  const team = trip.kind !== "individual" && trip.teamNames;
  const roundScoring: RoundScoring[] = team ? results.teamRounds.map((r) => {
    const count = trip.matches.filter((m) => m.round === r.round).length;
    if (rounds.find((x) => x.number === r.round)?.format === COUNTING) return { round: r.round, matchPlay: false, pointsPerMatch: 1, nassau: false, pointsAvailable: 1 };
    // A match is worth the round's points; Nassau rounds the sum of Front, Back and Overall (owner 2026-12-24).
    const values = roundPointValues(rounds.find((x) => x.number === r.round) ?? {});
    const each = values.nassau ? values.nassau[0] + values.nassau[1] + values.nassau[2] : values.perMatch;
    return { round: r.round, matchPlay: true, pointsPerMatch: values.perMatch, nassau: false, pointsAvailable: count * each };
  }) : [];
  const winPct = (s: 0 | 1) => results.teamWinner === null || results.teamWinner === "tied" ? 50 : results.teamWinner === s ? 100 : 0;
  const names = trip.teamNames ?? ["Team A", "Team B"];
  const hasHandicaps = trip.players.some((p) => (p.handicap ?? 0) !== 0);

  const previewMatch: GolfMatchPreview = {
    round: last.number, roundCount: rounds.length, course: last.course, roundDate: last.date ?? trip.endDate, format: last.format,
    handicap: hasHandicaps, scoring: hasHandicaps ? "Both" : "Gross", par: fullPars(rounds.find((r) => r.number === roundStandings.at(-1)?.standingsRound) ?? last), parIsReference: true,
    sides: [{ ...FINAL_SIDE(names[0], winPct(0)), ...teamPcts(trip, 0) }, { ...FINAL_SIDE(names[1], winPct(1)), ...teamPcts(trip, 1) }],
    matches, leaderboard: roundStandings.at(-1)?.leaderboard ?? [], roundStandings, ...(team ? { roundScoring } : {}),
    // The team score is the import's own result (owner 2026-12-14: "the points didn't add up"): Nassau ½ / ½ / 1, forfeits
    // worth the full match and Counting rounds, never a recount of 1 point a match.
    ...(team && results.teamTotals && !results.byStrokes ? { teamResult: { by: "points" as const, won: results.teamTotals, projected: null,
      available: roundScoring.reduce((sum, r) => sum + r.pointsAvailable, 0), strokes: null, counted: null,
      // An imported trip keeps its stored totals: no per-round split; TO WIN / RETAIN by the engine's formula (teamScore.ts).
      byRound: [], toWin: roundScoring.reduce((sum, r) => sum + r.pointsAvailable, 0) / 2 + 0.5, retain: roundScoring.reduce((sum, r) => sum + r.pointsAvailable, 0) / 2 } } : {}),
  };
  const championName = trip.players.find((p) => p.id === results.champion)?.name ?? null;
  // Won on strokes (owner 2026-12-12): totals to par, the lower team first ("won −12 to −8").
  const tp = (n: number) => toParLabel(n);
  const teamLine = team && results.teamTotals ? results.byStrokes
    ? (results.teamWinner === "tied" ? `${names[0]} and ${names[1]} tied at ${tp(results.teamTotals[0])}`
      : results.teamWinner === null ? null : `${names[results.teamWinner]} won ${tp(Math.min(...results.teamTotals))} to ${tp(Math.max(...results.teamTotals))}`)
    : results.teamWinner === "tied"
    ? `${names[0]} and ${names[1]} tied ${results.teamTotals[0]}–${results.teamTotals[1]}`
    : results.teamWinner === null ? null : `${names[results.teamWinner]} won ${Math.max(...results.teamTotals)}–${Math.min(...results.teamTotals)}` : null;
  // Counting Scores rounds as the Golf tab's counting card shows them (to par when the round has a par, else strokes).
  const countingRounds = team ? rounds.filter((r) => r.format === COUNTING).map((r) => {
    const point = countingRound(trip, r), strokes = r.par === null;
    const shown = (total: number) => strokes ? total : total - (r.par as number);
    const teamOf = (t: 0 | 1) => {
      const players = trip.players.filter((p) => p.team === t).map((p) => {
        const s = trip.scores.find((x) => x.round === r.number && x.player === p.id);
        return { name: p.name, toPar: s ? shown(s.total) : null, thru: s ? 18 : 0, counted: point.counted.includes(p.id), points: null };
      });
      const counted = players.filter((p) => p.counted && p.toPar !== null);
      return { toPar: counted.length ? counted.reduce((a, p) => a + (p.toPar as number), 0) : null, points: null, players };
    };
    return { round: r.number, count: r.count ?? DEFAULT_PAST_COUNT, points: 1, net: false, strokes, result: { by: "strokes" as const, teams: [teamOf(0), teamOf(1)] as CountingResult["teams"], final: true, points: point.points } };
  }) : [];
  return {
    previewMatch,
    countingRounds,
    roundFormats: Object.fromEntries(rounds.map((r) => [`round${r.number}Format`, r.format])),
    competitionType: {
      individual: trip.kind === "team" ? null : trip.method === "Most Stableford points" ? "Stableford" : "Stroke Play",
      team: trip.kind === "individual" ? null : "2 Teams",
    },
    teamNames: trip.teamNames,
    tripStats: statsFor(trip, members),
    // Only that round's own cards (owner 2026-12-17): a shared-ball round (Alternate Shot, Scramble…) has no player
    // stats, so none are shown, instead of the earlier round its leaderboard borrows.
    roundStats: Object.fromEntries(rounds.map((r) => [String(r.number), ownBall(r.format) && r.stats !== false
      && trip.scores.some((s) => s.round === r.number && [s.putts, s.fairway, s.green].some((a) => a?.some((v) => v !== null && v !== undefined)))])),
    results,
    headline: { team: teamLine, champion: trip.method ? championName ?? "Tied" : null },
  };
}

/**
 * The Stats section for an imported trip: every own-ball card with 9 or 18 holes that have both strokes and a par, run
 * through the same code a live trip uses (tripStats + the Course / Individual views). Null when no card has any.
 */
function statsFor(trip: ImportedTrip, members: SavedGolfTrip["members"]): TripStatsView | null {
  const STATS_TRIP = "imported";
  const roundOf: number[] = []; // each card's trip round number, same order as cards
  const cards: PlayerRound[] = trip.scores.flatMap((score, i) => {
    const round = trip.rounds.find((r) => r.number === score.round);
    if (!round || !ownBall(round.format) || round.format === "Stableford") return [];
    const holes = cardHoles(round, score);
    if (holes.length !== 9 && holes.length !== 18) return [];
    roundOf.push(round.number);
    return [{
      id: `imported-${i}`, profileId: score.player, source: "trip", tripId: STATS_TRIP, datePlayed: round.date ?? trip.startDate,
      course: { ref: null, name: round.course, place: "" }, tee: null, holesPlayed: holes.length as 9 | 18, format: round.format, holes,
      total: holes.reduce((sum, h) => sum + h.strokes, 0), countsForHandicap: false, notCountedReason: "Imported past trip", differential: null,
      enteredBy: "organizer", status: "submitted",
    }];
  });
  if (!cards.length) return null;
  const name = (id: string) => trip.players.find((p) => p.id === id)?.name ?? members.find((m) => m.id === id)?.displayName ?? "Player";
  const totals = tripStats(cards, STATS_TRIP);
  return { players: totals.players.map((row) => ({ ...row, name: name(row.profileId) })), trip: totals.trip,
    rounds: cards.map((c, i) => ({ profileId: c.profileId, course: c.course, holes: c.holes, total: c.total, holesPlayed: c.holesPlayed, roundNumber: roundOf[i] })) };
}
