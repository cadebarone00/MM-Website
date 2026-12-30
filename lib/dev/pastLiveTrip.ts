import type { GolfMatchPreview } from "../platform/golfTripPreviewFixture.ts";
import type { SavedGolfTrip } from "../platform/golfTripCreate.ts";
import type { TripSetupSnapshot } from "../platform/savedTripSetup.ts";
import type { HoleScoreEntry, TripRoundScoring } from "../platform/tripScoring.ts";
import { watchedResults } from "../platform/watchRound.ts";
import { spectatorTrip, watchRoundNumber, type WatchView } from "../platform/watchView.ts";
import { PAST_LIVE_TRIPS, type PastRound, type PastTrip } from "./pastLiveTrips.generated.ts";

/**
 * DEV ONLY: a real past Maroon Masters trip as Balata Live would show it at a day and time (project_specs.md "Balata Live
 * simulator with real past trips"). Goes through the same code as the server's reply (watchServer.ts): the real scores up
 * to that minute, the round pick, the results engine, the privacy stripping. Pure; nothing is loaded or saved.
 *
 * Estimated: the clock (tee times where saved, else 8:00 and 1:00 with groups 10 minutes apart; 15 minutes a hole), and
 * which side a fairway or green was missed on (only hit / missed was saved; a miss is stored as "left").
 */
export const HOLE_MINUTES = 15;
export type PastMoment = { year: number; /** 0 = the day before the trip; then the golf days in order, 1 first. */ day: number; /** Minutes after midnight. */ minute: number };
export const pastYears = PAST_LIVE_TRIPS.map((t) => t.year);
const tripOf = (year: number): PastTrip => PAST_LIVE_TRIPS.find((t) => t.year === year) ?? PAST_LIVE_TRIPS[0];
/** The trip's days with golf, as it numbered them (2025 had a day off). */
const golfDays = (trip: PastTrip) => [...new Set(trip.rounds.map((r) => r.day))];
export const pastDayCount = (year: number) => golfDays(tripOf(year)).length;

export const PAST_TIMES: [string, number][] = [["First tee", 485], ["Mid-morning", 610], ["Late morning", 720], ["Between rounds", 775], ["Early afternoon", 840], ["Late afternoon", 975], ["End of day", 1140]];
export const FIRST_MINUTE = 420, LAST_MINUTE = 1140;
export const clockLabel = (minute: number) => `${Math.floor(minute / 60) % 12 || 12}:${String(minute % 60).padStart(2, "0")} ${minute < 720 ? "AM" : "PM"}`;

const uuid = (kind: string, n: number) => `${kind.repeat(8)}-0000-4000-8000-${String(n).padStart(12, "0")}`;
const datePlus = (date: string, days: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const teeMinute = (text: string) => { const [, h, m, half] = /^(\d+):(\d+) (AM|PM)$/.exec(text)!; return (Number(h) % 12 + (half === "PM" ? 12 : 0)) * 60 + Number(m); };

/** The round's playing groups: a match of four is a group; singles go out two matches at a time. */
function groupsOf(trip: PastTrip, round: PastRound): { players: number[]; tee: number }[] {
  const each = round.matches[0]?.a.length === 1 ? 2 : 1;
  const groups: { players: number[]; tee: number }[] = [];
  for (let i = 0; i < round.matches.length; i += each) {
    const matches = round.matches.slice(i, i + each), saved = matches[0].tee;
    groups.push({ players: matches.flatMap((m) => [...m.a, ...m.b]), tee: saved ? teeMinute(saved) : (round.afternoon ? 780 : 480) + groups.length * 10 });
  }
  // Someone with a card but no match (2024's last afternoon) goes out with the last group.
  const placed = new Set(groups.flatMap((g) => g.players));
  for (const card of round.cards) if (!placed.has(card.p)) groups.at(-1)?.players.push(card.p);
  return groups;
}

/** One round's scores as of now, like the database holds them; null = nobody has teed off. */
function scoringAt(trip: PastTrip, round: PastRound, number: number, elapsed: number): TripRoundScoring | null {
  const groups = groupsOf(trip, round);
  if (!groups.some((g) => elapsed >= g.tee)) return null;
  const id = (p: number) => uuid("a", p + 1), entries: HoleScoreEntry[] = [];
  const shot = (mark: string) => mark === "-" ? null : mark === "1" ? "center" as const : "left" as const;
  const done = (tee: number) => Math.max(0, Math.min(18, Math.floor((elapsed - tee) / HOLE_MINUTES)));
  for (const group of groups) for (const card of round.cards.filter((c) => group.players.includes(c.p))) for (let h = 0; h < done(group.tee); h++) {
    entries.push({ scoredProfileId: id(card.p), enteredByProfileId: id(card.p), hole: h + 1, strokes: card.s[h], putts: card.t[h], fairway: shot(card.f[h]), green: shot(card.g[h]),
      penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: "", version: 1 });
  }
  return { roundId: `r${number}`, roundNumber: number, pars: round.par && { pars: round.par, source: "manual", courseName: round.course ?? "", courseRef: null, tee: null, confirmedBy: null, confirmedAt: null, lockedAt: null },
    groups: groups.map((group, g) => ({ id: `g${number}-${g}`, groupNumber: g + 1, lockedAt: null, startHole: 1, startedAt: elapsed >= group.tee ? "2026-01-01T00:00:00Z" : null, players: group.players.map((p, i) => ({ profileId: id(p), displayName: trip.players[p], playOrder: i + 1, side: null,
      attesterProfileId: id(group.players[(i + 1) % group.players.length]), submittedAt: done(group.tee) === 18 ? "2026-01-01T00:00:00Z" : null })) })), entries } as TripRoundScoring;
}

/** Rounds with no saved hole scores (alternate shot, the Cradle): once over, their result on record joins the board. */
function withRecordedResults(match: GolfMatchPreview, trip: PastTrip, over: number[]): GolfMatchPreview {
  if (!over.length) return match;
  const golfer = (p: number) => match.leaderboard.find((e) => e.golfer.name === trip.players[p])?.golfer ?? { name: trip.players[p], hcp: 0, score: "", teeTime: "", course: "" };
  const side = (players: number[]) => ({ ...(players.length > 1 ? { name: players.map((p) => trip.players[p]).join(" / ") } : {}), golfers: players.map((p) => ({ ...golfer(p), thru: "F" })), thru: "F" });
  const added = over.flatMap((n) => trip.rounds[n - 1].matches.map((m) => {
    const leader = m.points[0] === m.points[1] ? null : m.points[0] > m.points[1] ? "left" as const : "right" as const;
    const text = !leader ? "AS" : !m.margin ? "Won" : m.left ? `${m.margin}&${m.left}` : `${m.margin} UP`;
    return { round: n, left: side(m.a), right: side(m.b), gross: { leader, up: m.margin }, net: null, result: text };
  }));
  const sum = (i: 0 | 1) => over.reduce((s, n) => s + trip.rounds[n - 1].matches.reduce((t, m) => t + m.points[i], 0), 0);
  const plus = (points: [number, number] | null): [number, number] | null => points && [points[0] + sum(0), points[1] + sum(1)];
  const team = match.teamResult;
  return { ...match, matches: [...match.matches.filter((m) => !over.includes(m.round ?? match.round)), ...added], ...(team ? { teamResult: { ...team, won: plus(team.won), projected: plus(team.projected) } } : {}) };
}

/** The trip as the database would hold it at this moment. `today` = the viewer's own date: the trip is moved so the picked day is today. */
export function pastTripState({ year, day, minute }: PastMoment, today: string) {
  const trip = tripOf(year), days = golfDays(trip), number = Math.max(0, Math.min(days.length, day));
  const start = datePlus(today, number === 0 ? 1 : days[0] - days[number - 1]);
  const dateOf = (round: PastRound) => datePlus(start, round.day - days[0]);
  // Minutes since midnight of the round's own day.
  const elapsed = (round: PastRound) => number === 0 ? -1 : (days[number - 1] - round.day) * 1440 + minute;
  const slotKey = (round: PastRound) => `${round.day - days[0]}-${trip.rounds.filter((r) => r.day === round.day).indexOf(round)}`;
  const id = (p: number) => uuid("a", p + 1), dayCount = days[days.length - 1] - days[0] + 1;

  const savedTrip: SavedGolfTrip = {
    trip: { id: uuid("c", 1), name: "The Maroon Masters", destination: trip.venue, start_date: start, end_date: datePlus(start, dayCount - 1), expected_traveler_count: trip.players.length, golf_days: days.length,
      planned_rounds: trip.rounds.length, includes_tournament: "yes", lodging_plan: "undecided", flight_plan: "undecided", transportation_plan: "undecided", tournament_id: null, status: "planning", created_by: id(0) },
    members: trip.players.map((name, p) => ({ id: uuid("b", p + 1), profileId: id(p), displayName: name, email: null, role: p === 0 ? "organizer" : "member", invitationStatus: "accepted", username: null, avatarUrl: null })),
    rounds: trip.rounds.map((r, i) => ({ roundNumber: i + 1, dayNumber: r.day - days[0] + 1, playDate: dateOf(r), courseName: r.course })),
  };
  // A match pays 1 point in 2026; before that a Nassau (2025: 1 + 1 + 2, 2024: ½ + ½ + 1).
  const each = trip.rounds[0].matches[0].points[0] + trip.rounds[0].matches[0].points[1];
  const byKey = <T,>(value: (round: PastRound) => T) => Object.fromEntries(trip.rounds.map((r) => [slotKey(r), value(r)]));
  const places = trip.players.map((_, p) => p);
  const values = {
    playerTotal: trip.players.length, dayCount, roundsPerDay: Object.fromEntries(Array.from({ length: dayCount }, (_, i) => [i, trip.rounds.filter((r) => r.day - days[0] === i).length])),
    localCompetitionType: { individual: "Stroke Play", team: "2 Teams" }, teamNames: ["Maroon", "White"], teamColors: ["maroon", "white"], submittedTeams: [places.slice(0, trip.maroonCount), places.slice(trip.maroonCount)],
    compFormats: byKey((r) => ({ players: trip.players.length, matchType: "Match Play", scoring: "Gross", nassau: each > 1 && r.format !== "Play 4, Take 3",
      format: r.format === "Alt Shot" ? "Alternate Shot" : r.format === "Play 4, Take 3" ? "Counting Scores" : r.format,
      pointsPerMatch: r.format === "Play 4, Take 3" ? r.matches[0].points[0] + r.matches[0].points[1] : each > 1 ? each / 2 : each, ...(each > 1 ? { nassauPoints: [each / 4, each / 4, each / 2] } : {}) })),
    teeTimes: byKey((r) => groupsOf(trip, r).map((g) => `${String(Math.floor(g.tee / 60)).padStart(2, "0")}:${String(g.tee % 60).padStart(2, "0")}`)),
    teeMatches: byKey((r) => r.format === "Play 4, Take 3" ? {} : Object.fromEntries(r.matches.map((m, i) => [String(i), { a: m.a, b: m.b }]))),
  };
  const setup: TripSetupSnapshot = { available: true, revision: 1, basis: { startDate: savedTrip.trip.start_date, endDate: savedTrip.trip.end_date, rounds: savedTrip.rounds }, values };

  const scored = trip.rounds.flatMap((r, i) => { const s = scoringAt(trip, r, i + 1, elapsed(r)); return s ? [s] : []; });
  return { trip, elapsed, savedTrip, setup, scored };
}

/** What a watcher gets at this moment. */
export function pastLiveTrip(moment: PastMoment, today: string): { view: WatchView; note: string | null } {
  const { trip, elapsed, savedTrip, setup, scored } = pastTripState(moment, today);
  const lastTee = (r: PastRound) => Math.max(...groupsOf(trip, r).map((g) => g.tee));
  const unscored = trip.rounds.flatMap((r, i) => r.par ? [] : [{ round: r, n: i + 1 }]);
  const over = unscored.filter(({ round }) => elapsed(round) >= lastTee(round) + 18 * HOLE_MINUTES).map(({ n }) => n);
  const shown = watchRoundNumber(savedTrip.rounds, scored.map((s) => s.roundNumber));
  const match = withRecordedResults(watchedResults(savedTrip, setup, scored, shown, {}), trip, over);
  const playing = unscored.find(({ round, n }) => !over.includes(n) && elapsed(round) >= groupsOf(trip, round)[0].tee);
  return {
    view: { kind: "trip", trip: { ...spectatorTrip(savedTrip, scored.find((s) => s.roundNumber === shown) ?? null, setup, "watch-WPASTT", match), place: trip.venue } },
    note: playing ? `Round ${playing.n} (${playing.round.format}) is being played now, but its hole scores were never saved, so only its final result shows once it's over.` : null,
  };
}
