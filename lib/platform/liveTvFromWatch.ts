import { tournamentPreview, teeTimeLabel, type CodeTournament } from "./codeTournaments.ts";
import { matchScoring, matchStatus, normalizeCompetitor, type GolfMatchPairing, type GolfMatchPreview } from "./golfTripPreviewFixture.ts";
import { leaderboard, type League } from "./leagues.ts";
import { savedTripPresentation } from "./savedTripPresentation.ts";
import { golfDayNumber } from "./savedTripSetup.ts";
import { roundScoringFrom, teamPoints } from "./teamPoints.ts";
import type { RoundCompSettings } from "./roundCompetition.ts";
import { pointsText } from "./liveTv.ts";
import { tripSchedule } from "./tripScheduleView.ts";
import type { TvBoardData, TvMatchRow, TvPhase, TvPlayerRow, TvStatusItem, TvTeam } from "./liveTv.ts";
import type { SpectatorTrip, WatchView } from "./watchView.ts";

/**
 * The Maroon Live TV mode (project_specs.md, Step 4) on real events: what a watcher already gets (/api/watch/<code>,
 * private data removed on the server) turned into the TV board. Pure, no React; `today` is "YYYY-MM-DD".
 * Stage (owner 2026-11-22): before it starts / a round being played / between rounds / completed.
 */
export function tvFromWatch(view: WatchView, today: string): TvBoardData {
  if (view.kind === "league") return tvFromLeague(view.league, today);
  if (view.kind === "tournament") return tvFromTournament(view.tournament, today);
  return tvFromTrip(view.trip, today);
}

const DEFAULT_COLORS: [string, string] = ["#8a1c24", "#1f3a5f"];

/** "-3" / "−3" (toParLabel's real minus sign) / "E" / "+2" → a number; anything else ("—", "") → no score. */
export function parseToPar(text: string | undefined): number | null {
  if (!text) return null;
  if (text === "E") return 0;
  const plain = text.replace("−", "-");
  return /^[+-]?\d+$/.test(plain) ? Number(plain) : null;
}

/** "Today", "Tomorrow" or "Oct 9" for a round's date (nothing when it has none). */
export function dayLabel(date: string | null | undefined, today: string): string {
  if (!date) return "";
  if (date === today) return "Today";
  const next = new Date(`${today}T12:00:00Z`); next.setUTCDate(next.getUTCDate() + 1);
  if (date === next.toISOString().slice(0, 10)) return "Tomorrow";
  const d = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** "8:40 AM" → "8:40" (the board's columns are narrow); "HH:MM" 24-hour → "8:40". */
const shortTime = (time: string | undefined) => {
  if (!time) return "";
  const label = /^\d{1,2}:\d{2}$/.test(time) ? teeTimeLabel(time) : time;
  return label.replace(/\s?(AM|PM)$/i, "");
};

/** Best total first; players with no score go last (by name). Shared places get a "T". */
export function ranked(rows: TvPlayerRow[], before: boolean, most = false): TvPlayerRow[] {
  const sorted = [...rows].sort((a, b) => a.total == null ? (b.total == null ? a.name.localeCompare(b.name) : 1) : b.total == null ? -1 : (most ? b.total - a.total : a.total - b.total) || a.name.localeCompare(b.name));
  return sorted.map((row) => {
    if (before || row.total == null) return { ...row, position: before ? "" : "–" };
    const first = sorted.findIndex((r) => r.total === row.total);
    const shared = sorted.filter((r) => r.total === row.total).length > 1;
    return { ...row, position: `${shared ? "T" : ""}${first + 1}` };
  });
}

/** Points needed to win: more than half of what's available (24 → 12½, 11 → 6). */
export function toWinFrom(available: number): number | null {
  if (!(available > 0)) return null;
  return available % 2 === 0 ? available / 2 + 0.5 : Math.ceil(available / 2);
}

function matchRow(pairing: GolfMatchPairing, index: number, net: boolean): TvMatchRow {
  const left = normalizeCompetitor(pairing.left);
  const right = pairing.right ? normalizeCompetitor(pairing.right) : null;
  const label = (side: typeof left | null) => side ? side.name ?? side.golfers.map((g) => g.name).join(" / ") : "—";
  const standing = net ? pairing.net : pairing.gross;
  const status = matchStatus({ thru: left.thru ?? left.golfers[0]?.thru, teeTime: left.teeTime ?? left.golfers[0]?.teeTime, standing, result: pairing.result });
  const middle = status.kind === "final" ? "F" : status.kind === "thru" ? `Thru ${status.holes}` : shortTime(status.time);
  const score = status.kind === "final" ? status.text : status.kind === "thru" && standing ? (standing.leader ? `${standing.up} UP` : "AS") : "";
  const leader = status.kind === "tee" || !standing || (status.kind === "final" && status.text === "AS") ? null : standing.leader;
  return { number: index + 1, left: label(left), right: label(right), middle, score, leader };
}

/** Between the two totals on a trip won by strokes. */
const strokesWord = (counted: number | null | undefined) => (counted ? `Best ${counted}` : "Strokes");

type Round = { number: number; date: string | null; course?: string | null };

/** A trip's or tournament's board, from the leaderboard / matches the app already draws (GolfMatchPreview). */
export function tvFromPreview(p: GolfMatchPreview, event: { name: string; place: string | null; rounds: Round[]; ended: boolean; colors?: (string | null)[];
  /** Who is in the shown round's groups. Someone sitting it out (or withdrawn) doesn't keep it "Live". Left out: everyone. */ playing?: Set<string>;
  /** A group pressed Start round: live before its first score. */ started?: boolean;
  /** The trip page's own results (`trip.match`): each match counts Net when it has a net result, the leaderboard only on a Net round. */ results?: { net: boolean; stableford: boolean } }, today: string): TvBoardData {
  const net = event.results ? event.results.net : matchScoring(p) === "Net", stableford = !!event.results?.stableford;
  const netMatch = (m: GolfMatchPairing) => (event.results ? !!m.net : net);
  const played = (holes: (number | null)[], thru: string) => thru === "F" ? 18 : holes.filter((h) => h != null).length;
  const entries = p.leaderboard.map((e) => ({ e, played: played(e.holes ?? [], e.golfer.thru) }));
  const anyStarted = !!event.started || entries.some((x) => x.played > 0);
  const expected = entries.filter((x) => !event.playing || event.playing.has(x.e.golfer.name));
  const pairings = p.matches.filter((m) => (m.round ?? p.round) === p.round);
  // One ball a side (Alternate Shot, Scramble): a player has no score of their own and only one partner's card may be
  // filled in, so they are done when their match is.
  const overFor = new Set(pairings.flatMap((m, i) => matchRow(m, i, netMatch(m)).middle === "F" ? [m.left, ...(m.right ? [m.right] : [])].flatMap((side) => normalizeCompetitor(side).golfers.map((g) => g.name)) : []));
  const noOwnScore = (e: (typeof p.leaderboard)[number]) => parseToPar(e.today) == null && parseToPar(e.netToday) == null;
  const allDone = expected.length > 0 && expected.every((x) => x.played >= Math.max(18, (p.par ?? []).length || 18) || x.e.golfer.thru === "F" || (noOwnScore(x.e) && overFor.has(x.e.golfer.name)));
  const anyTotals = p.leaderboard.some((e) => parseToPar(net ? e.netTotal : e.total) != null);
  const phase: TvPhase = event.ended ? "final" : anyStarted && !allDone ? "live"
    : allDone ? (p.round < p.roundCount ? "between" : "final") : anyTotals ? "between" : "before";
  // Between: the next round to play (after this one once it's done, else this one).
  const nextNumber = phase === "between" && allDone ? p.round + 1 : p.round;
  const dateOf = (n: number) => event.rounds.find((r) => r.number === n)?.date ?? null;
  const withDate = (n: number) => [`Round ${n}`, dayLabel(dateOf(n), today)].filter(Boolean).join(" · ");
  const roundLabel = phase === "before" ? withDate(p.round) : phase === "live" ? `Round ${p.round}`
    : phase === "between" ? withDate(nextNumber) : `After ${p.roundCount} ${p.roundCount === 1 ? "round" : "rounds"}`;

  const individual = ranked(p.leaderboard.map((e) => {
    const thru = e.golfer.thru === "F" ? "F" : /^Thru (\d+)$/.exec(e.golfer.thru)?.[1] ?? (/^\d+$/.test(e.thru) ? e.thru : "");
    return { position: "", name: e.golfer.name, total: stableford ? e.pointsTotal ?? null : parseToPar(net ? e.netTotal : e.total), today: stableford ? e.pointsToday ?? null : parseToPar(net ? e.netToday : e.today),
      thru: thru || (phase === "between" || phase === "final" ? "F" : shortTime(e.golfer.teeTime) || "–") };
  }), phase === "before", stableford);

  const points = teamPoints(p), byStrokes = p.teamResult && p.teamResult.by !== "points" ? p.teamResult : null;
  const colors = event.colors ?? [];
  const match = pairings.length ? {
    teams: [0, 1].map((i) => ({ name: p.sides[i].name, color: colors[i] || DEFAULT_COLORS[i], points: byStrokes ? 0 : points?.points[i] ?? 0, ...(byStrokes ? { total: byStrokes.strokes?.[i] ?? null } : {}) })) as [TvTeam, TvTeam],
    toWin: points && !byStrokes && !points.pending ? toWinFrom(points.available) : null, ...(byStrokes ? { strokes: strokesWord(byStrokes.counted) } : {}),
    matches: pairings.map((m, i) => matchRow(m, i, netMatch(m))),
  } : null;
  const courseOf = (n: number) => event.rounds.find((r) => r.number === n)?.course || null;
  const item = (word: TvStatusItem["word"], n: number): TvStatusItem => ({ word, round: n, course: courseOf(n) });
  // Before: Upcoming. Live: Live. Between rounds: the round just played (Final) then the next one (Upcoming), shown in turn. After: Final with the last round.
  const statusItems: TvStatusItem[] = phase === "before" ? [item("Upcoming", p.round)] : phase === "live" ? [item("Live", p.round)]
    : phase === "between" ? [...(nextNumber > 1 ? [item("Final", nextNumber - 1)] : []), item("Upcoming", nextNumber)]
    : [item("Final", Math.max(p.round, p.roundCount))];
  return { eventName: event.name, place: event.place, roundLabel, phase, individual: individual.length ? individual : null, match, statusItems, ...(stableford ? { stableford } : {}) };
}

/** A tournament: today's round, else the latest round with scores, else round 1. */
export function tvFromTournament(t: CodeTournament, today: string): TvBoardData {
  const preview = tournamentShownPreview(t, today);
  return tvFromPreview(preview, { name: t.name, place: preview.course || null, rounds: t.rounds.map((r) => ({ number: r.number, date: r.date, course: r.setup.course.name })), ended: t.status === "ended" }, today);
}

/** A trip: the same leaderboard and matches the live page shows (WatchPage's SpectatorTrip). */
export function tvFromTrip(trip: SpectatorTrip, today: string): TvBoardData {
  const { savedTrip } = trip;
  const values = trip.setup.values;
  const preview = tripPreview(trip, today);
  const colors = values.teamColors as (string | null)[] | undefined;
  const competition = values.localCompetitionType as { individual?: string | null; team?: string | null } | undefined;
  const slot = tripSchedule(values, trip.setup.basis).slots.find((s) => s.number === preview.round);
  const comp = slot && (values.compFormats as Record<string, RoundCompSettings> | undefined)?.[slot.key];
  const pairs = trip.boards?.pairs;
  const shown = tvFromPreview(preview, {
    ...(trip.match ? { results: { net: comp?.scoring === "Net", stableford: competition?.individual === "Stableford" } } : {}),
    name: savedTrip.trip.name, place: trip.place || preview.course || null,
    rounds: savedTrip.rounds.map((r) => ({ number: r.roundNumber, date: r.playDate, course: r.courseName })), ended: savedTrip.trip.status === "completed",
    colors, started: !!trip.scoring?.groups.some((g) => g.startedAt), ...(trip.scoring?.groups.length ? { playing: new Set(trip.scoring.groups.flatMap((g) => g.players.map((p) => p.displayName))) } : {}),
  }, today);
  // Pairs / 3-Ball / 4-Ball: every team's place, and no "Team 1 v Team 2" over the matches.
  const data: TvBoardData = !pairs ? shown : { ...shown, match: shown.match && { ...shown.match, teamHeader: false }, standings: {
    by: pairs.mode === "score" ? "strokes" : "points",
    rows: pairs.rows.map((r) => ({ position: r.place === null ? "–" : `${pairs.rows.filter((o) => o.place === r.place).length > 1 ? "T" : ""}${r.place}`, name: r.names.join(" / "),
      ...(pairs.mode === "score" ? { total: r.toPar, today: r.today, thru: r.thru === null ? "–" : r.thru >= 18 ? "F" : String(r.thru) } : { points: pointsText(r.points), record: `${r.won}-${r.lost}-${r.halved}` }) })) } };
  if (pairs) return data;
  // A 2-team competition with no matches made yet: no match board, but the teams (and their colors) still show in the header.
  if (!data.match && competition?.team) {
    const points = teamPoints(preview), byStrokes = preview.teamResult && preview.teamResult.by !== "points" ? preview.teamResult : null;
    return { ...data, headerTeams: {
      teams: [0, 1].map((i) => ({ name: preview.sides[i].name, color: colors?.[i] || DEFAULT_COLORS[i], points: points?.points[i] ?? 0, ...(byStrokes ? { total: byStrokes.strokes?.[i] ?? null } : {}) })) as [TvTeam, TvTeam],
      toWin: points && !byStrokes && !points.pending ? toWinFrom(points.available) : null } };
  }
  return data;
}

/** A league: one round, one day, one course; no "between rounds". Its group tee times show before it starts. */
export function tvFromLeague(league: League, today: string): TvBoardData {
  const rows = leaderboard(league, league.scoring);
  const anyStarted = rows.some((r) => r.thru > 0);
  const allDone = rows.length > 0 && rows.every((r) => r.thru >= league.course.par.length);
  const phase: TvPhase = league.status === "ended" || allDone ? "final" : anyStarted ? "live" : "before";
  const teeOf = (id: string) => shortTime(league.groups.find((g) => g.players.includes(id))?.time);
  const individual = ranked(rows.map((r) => ({ position: "", name: r.name, total: r.toPar, today: r.toPar,
    thru: r.thru >= league.course.par.length ? "F" : r.thru > 0 ? String(r.thru) : teeOf(r.profileId) || "–" })), phase === "before");
  const day = dayLabel(league.date, today);
  const word = phase === "live" ? "Live" : phase === "final" ? "Final" : "Upcoming";
  return { eventName: league.name, place: league.course.name || null, phase, individual: individual.length ? individual : null, match: null,
    roundLabel: phase === "live" ? "Today" : day, statusItems: [{ word, round: null, course: league.course.name || null }] };
}

/** A tournament's round on the board: today's round, else the latest round with scores, else round 1. */
function tournamentShownPreview(t: CodeTournament, today: string): GolfMatchPreview {
  const withScores = t.rounds.filter((r) => t.holes.some((h) => h.round === r.number));
  const shown = t.rounds.find((r) => r.date === today)?.number ?? withScores.at(-1)?.number ?? t.rounds[0]?.number ?? 1;
  return tournamentPreview(t, shown);
}

/** A trip's leaderboard and matches, built the same way as the live page (WatchPage's SpectatorTrip). */
function tripPreview(trip: SpectatorTrip, today: string): GolfMatchPreview {
  const { savedTrip, scoring, setup } = trip;
  const values = setup.values;
  if (trip.match) return trip.match;
  return { ...savedTripPresentation(savedTrip, scoring, today, values.teamNames),
    roundScoring: roundScoringFrom(savedTrip.rounds.map((r) => ({ number: r.roundNumber, dayNumber: golfDayNumber(r.dayNumber, values) })), values.compFormats as Record<string, RoundCompSettings> | undefined,
      values.compRounds as Record<string, boolean> | undefined, Number(values.playerTotal) || savedTrip.members.length, values.teeTimes as Record<string, string[]> | undefined, values.groupSizes as Record<string, number[]> | undefined) };
}

/**
 * Desktop = TV (owner 2026-11-23): the leaderboard behind the board, so clicking a name can open that golfer's trip
 * profile. Trips and tournaments only; a league has no trip profile (null).
 */
export function previewFromWatch(view: WatchView, today: string): GolfMatchPreview | null {
  if (view.kind === "trip") return tripPreview(view.trip, today);
  if (view.kind === "tournament") return tournamentShownPreview(view.tournament, today);
  return null;
}
