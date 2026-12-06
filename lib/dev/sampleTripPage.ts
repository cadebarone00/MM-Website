import type { GolfTripViewer, SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { flightSummary } from "@/lib/platform/golfTripFlights";
import { setupPlan, type SetupBasis } from "@/lib/platform/savedTripSetup";
import type { TripPageData } from "@/lib/platform/tripPageData";
import type { TripRoundPars } from "@/lib/platform/tripRoundPars";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import type { HoleScoreEntry, TripRoundScoring, TripScoringGroup } from "@/lib/platform/tripScoring";
import { busyNames } from "./golfTripSimulatorData.ts";

/**
 * Building blocks → Simulators → Trip simulator (project_specs.md "Trip simulator", 2026-11-30): a whole made-up trip in
 * the exact shape the app's trip page loads from /api/app/golf-trips/<id>, so the REAL trip page code works out the
 * board, matches, Start round, Golf Schedule… from it. The trip's setup is what an organizer would save (teams, formats,
 * tee times, who's in each tee time, matches), and today's round has scoring groups + scores for the trip's state.
 * Same picks + seed = same trip. Pure; tested.
 */
export const SAMPLE_TRIP_ID = "00000000-0000-4000-8000-5a3b1e7a1b00";
export type SampleCompetition = "team" | "indi" | "both" | "none";
export type SampleState = "scheduled" | "live" | "roundEnd" | "between" | "complete";
export type SampleTripOptions = {
  competition: SampleCompetition; players: number; state: SampleState; seed: number;
  predict: boolean; stats: boolean; teamColors: [string | null, string | null]; viewAs: "organizer" | "player";
  /** Trip-local today "YYYY-MM-DD" and now (ISO), passed in so the generator stays pure. */
  today: string; now: string;
};
export type LiveTripPage = Extract<TripPageData, { status: "live" }>;

const COURSES = ["Pinehurst No. 2", "Pine Needles", "Mid Pines", "Tobacco Road", "Southern Pines GC"];
const PARS = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const datePlus = (date: string, days: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const pad = (n: number) => String(n).padStart(2, "0");
/** A fake but valid UUID per member (the trip page checks ids look like ids). */
const idFor = (kind: "a" | "b" | "c" | "d", n: number) => `00000000-0000-4000-8${kind}00-${String(n + 1).padStart(12, "0")}`;

function random(seed: number) {
  let t = (seed * 2654435761) >>> 0;
  return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}

/** Where the trip is around today: its first day, how many days, and which golf days have a round. */
function calendar(state: SampleState, today: string): { start: string; days: number; roundDays: number[]; todayDay: number | null } {
  if (state === "scheduled") return { start: datePlus(today, 7), days: 3, roundDays: [0, 1, 2], todayDay: null };
  if (state === "between") return { start: datePlus(today, -1), days: 3, roundDays: [0, 2], todayDay: 1 };
  if (state === "complete") return { start: datePlus(today, -3), days: 3, roundDays: [0, 1, 2], todayDay: null };
  return { start: datePlus(today, -1), days: 3, roundDays: [0, 1, 2], todayDay: 1 }; // live / roundEnd: today is round 2
}

export function sampleTripPage(o: SampleTripOptions): LiveTripPage {
  const rand = random(o.seed);
  const n = Math.max(2, Math.min(32, o.players));
  const names = busyNames(n);
  const cal = calendar(o.state, o.today);
  const team = o.competition === "team" || o.competition === "both";
  const individual = o.competition === "indi" || o.competition === "both";

  const members: SavedGolfTrip["members"] = names.map((name, i) => ({
    id: idFor("b", i), profileId: idFor("a", i), displayName: name, email: i === 0 ? "organizer@example.com" : null,
    role: i === 0 ? "organizer" : "member", invitationStatus: "accepted", username: null, avatarUrl: null,
  }));
  const trip: SavedGolfTrip["trip"] = {
    id: SAMPLE_TRIP_ID, name: "Pinehurst Weekend", destination: "Pinehurst, NC", start_date: cal.start, end_date: datePlus(cal.start, cal.days - 1),
    expected_traveler_count: n, golf_days: cal.roundDays.length, planned_rounds: cal.roundDays.length, includes_tournament: o.competition === "none" ? "no" : "yes",
    lodging_plan: "no", flight_plan: "no", transportation_plan: "no", tournament_id: null, status: "planning", created_by: members[0].profileId!,
    latitude: 35.1955, longitude: -79.4695, watch_code: null, trip_code: "A1B2C3D4",
  };

  // The organizer's setup: one round on each round day, tee times in fours, matches pairing team A against team B.
  const roundsPerDay = Object.fromEntries(Array.from({ length: cal.days }, (_, d) => [String(d), cal.roundDays.includes(d) ? 1 : 0]));
  const slots = cal.roundDays.map((d) => `${d}-0`);
  const groupsOf = Math.ceil(n / 4);
  const teeTimes: Record<string, string[]> = {}, teePlayers: Record<string, Record<string, number[]>> = {}, teeMatches: Record<string, Record<string, { a: number[]; b: number[] }>> = {};
  const pickedCourses: Record<string, { name: string }> = {}, compFormats: Record<string, unknown> = {};
  slots.forEach((key, r) => {
    const startHour = 8 + (r % 2);
    teeTimes[key] = Array.from({ length: groupsOf }, (_, g) => `${pad(startHour + Math.floor((g * 10) / 60))}:${pad((g * 10) % 60)}`);
    // Shuffle who plays with whom each round (seeded).
    const order = Array.from({ length: n }, (_, i) => i).sort(() => rand() - 0.5);
    teePlayers[key] = Object.fromEntries(Array.from({ length: groupsOf }, (_, g) => [String(g), order.slice(g * 4, g * 4 + 4)]));
    pickedCourses[key] = { name: COURSES[r % COURSES.length] };
    if (o.competition !== "none") compFormats[key] = { players: n, pointsPerMatch: 1, matchType: team ? "Match Play" : "Stroke Play", nassau: false, scoring: "Gross", format: team ? "Singles" : "Stroke Play" };
    if (team) {
      const a = order.filter((p) => p % 2 === 0), b = order.filter((p) => p % 2 === 1);
      teeMatches[key] = Object.fromEntries(Array.from({ length: Math.min(a.length, b.length) }, (_, m) => [String(m), { a: [a[m]], b: [b[m]] }]));
    }
  });
  const values: Record<string, unknown> = {
    playerTotal: n, dayCount: cal.days, roundsPerDay, pickedCourses, teeTimes, teePlayers,
    localCompetitionType: { individual: individual ? "Stroke Play" : null, team: team ? "2 Teams" : null },
    playerStats: o.stats, inAppScoring: true, predictSettings: { on: o.predict, off: [] },
    ...(o.competition !== "none" ? { compFormats } : {}),
    ...(team ? { teamNames: ["Maroon", "White"], teamColors: o.teamColors, submittedTeams: [members.map((_, i) => i).filter((i) => i % 2 === 0), members.map((_, i) => i).filter((i) => i % 2 === 1)], teeMatches } : {}),
  };
  const shell: SavedGolfTrip = { trip, members, rounds: [] };
  const basis: SetupBasis = { startDate: trip.start_date, endDate: trip.end_date, rounds: [] };
  const plan = setupPlan(shell, basis, values);
  const savedTrip: SavedGolfTrip = { trip, members, rounds: plan.rounds.map((r) => ({ roundNumber: r.roundNumber, dayNumber: r.dayNumber, playDate: r.playDate, courseName: r.courseName })) };

  const viewerIndex = o.viewAs === "player" ? 1 : 0;
  const viewer: GolfTripViewer = { profileId: members[viewerIndex].profileId!, memberId: members[viewerIndex].id, role: viewerIndex === 0 ? "organizer" : "member", isOrganizer: viewerIndex === 0 };
  const todaySlot = cal.todayDay !== null ? tripSchedule(values, basis).slots.find((s) => s.date === o.today) : undefined;
  const scoring = todaySlot && (o.state === "live" || o.state === "roundEnd")
    ? sampleScoring(members, values, todaySlot.key, todaySlot.number, o, rand) : null;

  return {
    status: "live", savedTrip, viewer,
    setupSnapshot: { values, revision: 1, basis: { ...basis, rounds: savedTrip.rounds }, available: true },
    planSnapshot: { travel: { meId: viewer.memberId, members: [{ id: viewer.memberId, name: members[viewerIndex].displayName, role: viewer.isOrganizer ? "organizer" : "player" }], items: [], participants: [] }, revision: 0, available: true },
    flightSummary: flightSummary([], o.today),
    scoring: scoring ? { tripId: SAMPLE_TRIP_ID, profileId: viewer.profileId, scoring, corrections: null } : null,
  };
}

/** Today's round: its groups (the organizer's tee times), started, with scores (live: part way; round over: all in + submitted). */
function sampleScoring(members: SavedGolfTrip["members"], values: Record<string, unknown>, key: string, roundNumber: number, o: SampleTripOptions, rand: () => number): TripRoundScoring {
  const tees = (values.teeTimes as Record<string, string[]>)[key];
  const placed = (values.teePlayers as Record<string, Record<string, number[]>>)[key];
  const startedAt = new Date(Date.parse(o.now) - 3 * 3600_000).toISOString();
  const groups: TripScoringGroup[] = Object.values(placed).map((places, g) => {
    const ids = places.map((p) => members[p].profileId!);
    return {
      id: idFor("c", roundNumber * 100 + g), groupNumber: g + 1, lockedAt: startedAt, startHole: 1, startedAt, startedBy: ids[0],
      teeIndex: g, teeAt: `${o.today}T${tees[g]}`,
      players: places.map((p, i) => ({ profileId: ids[i], displayName: members[p].displayName, playOrder: i + 1, side: null,
        attesterProfileId: ids[(i + 1) % ids.length], submittedAt: o.state === "roundEnd" ? o.now : null })),
    };
  });
  const entries: HoleScoreEntry[] = [];
  groups.forEach((group, g) => {
    const thru = o.state === "roundEnd" ? 18 : Math.max(3, 15 - 2 * g);
    for (const player of group.players) {
      for (let hole = 1; hole <= thru; hole++) {
        const roll = rand();
        const strokes = PARS[hole - 1] + (roll < 0.12 ? -1 : roll < 0.62 ? 0 : roll < 0.9 ? 1 : 2);
        const entry = { scoredProfileId: player.profileId, hole, strokes, putts: 2, fairway: null, green: null, penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: o.now, version: 1 };
        entries.push({ ...entry, enteredByProfileId: player.profileId });
        if (player.attesterProfileId) entries.push({ ...entry, putts: null, enteredByProfileId: player.attesterProfileId });
      }
    }
  });
  const pars: TripRoundPars = { pars: PARS, source: "manual", courseRef: null, courseName: (values.pickedCourses as Record<string, { name: string }>)[key]?.name ?? null, tee: null,
    confirmedBy: members[0].displayName, confirmedAt: startedAt, lockedAt: startedAt };
  return { roundId: idFor("d", roundNumber), roundNumber, pars, groups, entries };
}
