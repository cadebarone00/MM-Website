import type { GolfTripViewer, SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { flightSummary } from "@/lib/platform/golfTripFlights";
import type { BoardNetInputs } from "@/lib/platform/boardTripMatches";
import { setupPlan, type SetupBasis } from "@/lib/platform/savedTripSetup";
import type { TripPageData } from "@/lib/platform/tripPageData";
import type { TripRoundPars } from "@/lib/platform/tripRoundPars";
import type { HoleScoreEntry, TripRoundScoring, TripScoringGroup } from "@/lib/platform/tripScoring";
import { busyNames } from "./golfTripSimulatorData.ts";
import { roundStatus, simCalendar, simTeeTimes, SIM_DAYS, SIM_SCHEDULE, type SimMoment } from "./simTimeline.ts";

/**
 * Building blocks → Simulators → Trip simulator (project_specs.md "Trip simulator", 2026-11-30; timeline: spec
 * docs/superpowers/specs/2026-12-14-trip-results-engine-design.md → Project 2): a whole made-up 4-day, 6-round trip in
 * the exact shape the app's trip page loads from /api/app/golf-trips/<id>, at one stop of the timeline (Week before →
 * each round's Before / Live / After → Week after). The setup is what an organizer would save (teams, mixed formats,
 * tee times, groups, matches saved up to the picked round); every round has the scores it would have at that stop:
 * earlier rounds final and submitted (`played`), the picked round before / live / after (`scoring`), later rounds none.
 * Same picks + seed = same trip. Pure; tested.
 */
export const SAMPLE_TRIP_ID = "00000000-0000-4000-8000-5a3b1e7a1b00";
export type SampleCompetition = "team" | "indi" | "both" | "none";
/** Trip Settings' Individual / Team competition types (owner 2026-12-16: the simulator offers every one). */
export type SampleIndiType = "Stroke Play" | "Stableford";
export type SampleTeamType = "2 Teams" | "Pairs" | "3-Ball" | "4-Ball";
export type SampleTripOptions = {
  competition: SampleCompetition; players: number; moment: SimMoment; seed: number;
  /** The individual comp's type (default Stroke Play) and the team comp's type (default 2 Teams). */
  indiType?: SampleIndiType; teamType?: SampleTeamType;
  /** 2 Teams: how the trip is won (default Points) and how many count (Counting Strokes / Best Players, default 3). */
  teamWinBy?: "points" | "strokes" | "counting" | "players"; teamWinCount?: number;
  /** Pairs: match play points or score (default match). */
  pairsMode?: "match" | "score";
  /** Each round's format, by round index (null / missing = the default for that round). */
  roundFormats?: (SampleRoundFormat | null | undefined)[];
  predict: boolean; stats: boolean; teamColors: [string | null, string | null]; viewAs: "organizer" | "player";
  /** Trip-local today "YYYY-MM-DD", now (ISO) and the phone's clock "HH:mm" (tee times), passed in so the generator stays pure. */
  today: string; now: string; nowLocal?: string;
  /** "mixed" (default): every round a different format so each rule is exercised; "singles": every round Singles match play. */
  formats?: "mixed" | "singles";
};
export type LiveTripPage = Extract<TripPageData, { status: "live" }>;

type CompFormat = { players: number; pointsPerMatch: number; matchType: "Match Play" | "Stroke Play"; nassau: boolean; scoring: "Gross" | "Net" | "Both"; format: string; count?: number;
  /** Counting Scores: count each team's best stroke totals (default) or best Stableford point totals. */
  countBy?: "strokes" | "stableford" };
/** One round's format settings, as Trip Settings saves them (without the player count). */
export type SampleRoundFormat = Omit<CompFormat, "players">;
/** Formats with no head-to-head matches (everyone plays for the team or for themselves). */
const NO_MATCHES = new Set(["Counting Scores", "Stroke Play", "Stableford"]);
/** The six rounds' team formats (spec Project 2, controller call): one of each rule the engine has. */
export const SIM_FORMATS: Omit<CompFormat, "players">[] = [
  { format: "Fourball", matchType: "Match Play", pointsPerMatch: 1, nassau: false, scoring: "Gross" },
  { format: "Singles", matchType: "Match Play", pointsPerMatch: 1, nassau: false, scoring: "Gross" },
  { format: "Alternate Shot", matchType: "Match Play", pointsPerMatch: 1, nassau: false, scoring: "Gross" },
  // Counting Scores, not a stroke-play match: organizers can't set stroke-play matches up yet (final review 2026-12-14).
  { format: "Counting Scores", matchType: "Stroke Play", pointsPerMatch: 1, nassau: false, scoring: "Gross", count: 3 },
  { format: "Fourball", matchType: "Match Play", pointsPerMatch: 1, nassau: true, scoring: "Both" },
  { format: "Singles", matchType: "Match Play", pointsPerMatch: 2, nassau: false, scoring: "Gross" },
];
const SHARED_BALL = new Set(["Alternate Shot", "Scramble", "Chapman"]);
const COURSES = ["Pinehurst No. 2", "Pine Needles", "Mid Pines", "Tobacco Road", "Southern Pines GC", "Pinehurst No. 4"];
const PARS = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const STROKE_INDEX = [7, 3, 15, 1, 11, 9, 17, 5, 13, 8, 4, 16, 2, 12, 10, 18, 6, 14];
const FIXED_TEES = ["08:00", "13:30"];
const datePlus = (date: string, days: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const pad = (n: number) => String(n).padStart(2, "0");
const plusMinutes = (hhmm: string, minutes: number) => { const t = Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)) + minutes; return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`; };
/** A fake but valid UUID per member (the trip page checks ids look like ids). */
const idFor = (kind: "a" | "b" | "c" | "d", n: number) => `00000000-0000-4000-8${kind}00-${String(n + 1).padStart(12, "0")}`;
const keyOf = (round: number) => { const s = SIM_SCHEDULE.find((r) => r.round === round)!; return `${s.day}-${s.slot}`; };

function random(seed: number) {
  let t = (seed * 2654435761) >>> 0;
  return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}
const shuffled = <T,>(items: T[], rand: () => number) => items.map((item) => [rand(), item] as const).sort((a, b) => a[0] - b[0]).map(([, item]) => item);

/** The two-player formats a Pairs round can use. */
const PAIR_FORMATS = new Set(["Fourball", "Alternate Shot", "Chapman", "Scramble", "Shamble"]);

/**
 * A round's format for this trip: the simulator's pick for that round, else the mixed list (or Singles everywhere),
 * fitted to the comp: an individual-only trip plays its individual type; Pairs plays two-player formats; 3-Ball / 4-Ball
 * count their best scores. 2v2 formats fall back to Singles with fewer than 4 players.
 */
function roundFormat(index: number, o: SampleTripOptions, n: number): SampleRoundFormat {
  const picked = o.roundFormats?.[index];
  if (picked) return picked;
  const f = o.formats === "singles" ? SIM_FORMATS[1] : SIM_FORMATS[index];
  const teamType = o.teamType ?? "2 Teams";
  if (o.competition === "indi") return { format: o.indiType ?? "Stroke Play", matchType: "Stroke Play", pointsPerMatch: 1, nassau: false, scoring: f.scoring };
  if (teamType === "Pairs") { const { count: _count, ...rest } = f; return PAIR_FORMATS.has(f.format) ? f : { ...rest, format: "Fourball", matchType: "Match Play" }; }
  if (teamType === "3-Ball" || teamType === "4-Ball") return { format: "Counting Scores", matchType: "Stroke Play", pointsPerMatch: 1, nassau: false, scoring: f.scoring, count: teamType === "3-Ball" ? 2 : 3 };
  return n < 4 && f.format !== "Singles" ? { ...f, format: "Singles", nassau: false } : f;
}
const chunk = <T,>(items: T[], size: number): T[][] => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size));

export function sampleTripPage(o: SampleTripOptions): LiveTripPage {
  const rand = random(o.seed);
  const n = Math.max(2, Math.min(32, o.players));
  const names = busyNames(n);
  const cal = simCalendar(o.moment, o.today);
  const team = o.competition === "team" || o.competition === "both";
  const individual = o.competition === "indi" || o.competition === "both";
  const competitive = o.competition !== "none";

  const members: SavedGolfTrip["members"] = names.map((name, i) => ({
    id: idFor("b", i), profileId: idFor("a", i), displayName: name, email: i === 0 ? "organizer@example.com" : null,
    role: i === 0 ? "organizer" : "member", invitationStatus: "accepted", username: null, avatarUrl: null,
  }));
  const ids = members.map((m) => m.profileId!);
  const trip: SavedGolfTrip["trip"] = {
    id: SAMPLE_TRIP_ID, name: "Pinehurst Weekend", destination: "Pinehurst, NC", start_date: cal.start, end_date: datePlus(cal.start, SIM_DAYS - 1),
    expected_traveler_count: n, golf_days: SIM_DAYS, planned_rounds: SIM_SCHEDULE.length, includes_tournament: competitive ? "yes" : "no",
    lodging_plan: "no", flight_plan: "no", transportation_plan: "no", tournament_id: null, status: "planning", created_by: ids[0],
    latitude: 35.1955, longitude: -79.4695, watch_code: null, trip_code: "A1B2C3D4",
  };

  // Teams. 2 Teams: even places vs odd places; groups of 4 = two from each team (shuffled per round), matches inside each
  // group. Pairs / 3-Ball / 4-Ball (owner 2026-12-16): fixed teams of 2 / 3 / 4 in place order (spare players sit out);
  // Pairs groups are two pairs (pair vs pair in match mode), 3-Ball / 4-Ball teams play as their own group.
  const teamType: SampleTeamType | null = team ? o.teamType ?? "2 Teams" : null;
  const twoTeams = teamType === "2 Teams";
  const squadSize = teamType === "Pairs" ? 2 : teamType === "3-Ball" ? 3 : teamType === "4-Ball" ? 4 : null;
  const squads = squadSize ? Array.from({ length: Math.floor(n / squadSize) }, (_, t) => Array.from({ length: squadSize }, (_, k) => t * squadSize + k)) : [];
  const loose = squadSize ? ids.map((_, i) => i).slice(squads.length * squadSize) : [];
  const sides: [number[], number[]] = [ids.map((_, i) => i).filter((i) => i % 2 === 0), ids.map((_, i) => i).filter((i) => i % 2 === 1)];
  const groupsOf = squadSize === 2 ? Math.ceil(squads.length / 2) + Math.ceil(loose.length / 4) : squadSize ? squads.length + Math.ceil(loose.length / 4) : Math.ceil(n / 4);
  const pairsMode = o.pairsMode ?? "match";
  const clock = simTeeTimes(o.moment, o.nowLocal ?? "10:00", groupsOf);
  const teeTimes: Record<string, string[]> = {}, teePlayers: Record<string, Record<string, number[]>> = {}, teeMatches: Record<string, Record<string, { a: number[]; b: number[] }>> = {};
  const pickedCourses: Record<string, { name: string }> = {}, compFormats: Record<string, CompFormat> = {}, matchSelections: Record<string, unknown> = {};
  const completedMatchDrafts: string[] = [];
  const groupsByRound = new Map<number, number[][]>(), matchesByRound = new Map<number, { a: number[]; b: number[] }[]>();
  /** Who plays one ball together each round (shared-ball formats): a match side, or a fixed team. */
  const ballSidesByRound = new Map<number, number[][]>();
  SIM_SCHEDULE.forEach(({ round, slot }, r) => {
    const key = keyOf(round);
    const fmt = roundFormat(r, o, n);
    let groups: number[][];
    let matches: { a: number[]; b: number[] }[] = [];
    if (!squadSize) {
      const twoPlayer = fmt.format !== "Singles" && fmt.format !== "Stroke Play";
      const [a, b] = [shuffled(sides[0], rand), shuffled(sides[1], rand)];
      groups = Array.from({ length: groupsOf }, (_, g) => [...a.slice(g * 2, g * 2 + 2), ...b.slice(g * 2, g * 2 + 2)]).filter((g) => g.length);
      if (twoTeams && !NO_MATCHES.has(fmt.format)) matches = Array.from({ length: groupsOf }, (_, g) => twoPlayer
        ? [{ a: a.slice(g * 2, g * 2 + 2), b: b.slice(g * 2, g * 2 + 2) }]
        : [0, 1].map((k) => ({ a: a.slice(g * 2 + k, g * 2 + k + 1), b: b.slice(g * 2 + k, g * 2 + k + 1) })))
        .flat().filter((m) => m.a.length && m.b.length && (!twoPlayer || (m.a.length === 2 && m.b.length === 2)));
      ballSidesByRound.set(round, matches.flatMap((m) => [m.a, m.b]));
    } else {
      const order = shuffled(squads, rand);
      groups = squadSize === 2 ? chunk(order, 2).map((two) => two.flat()) : order.map((t) => [...t]);
      groups.push(...chunk(loose, 4));
      // Pairs match play: the round's Matchups, pair vs pair in each group.
      if (squadSize === 2 && pairsMode === "match") matches = chunk(order, 2).filter((two) => two.length === 2).map(([x, y]) => ({ a: x, b: y }));
      ballSidesByRound.set(round, squads);
    }
    groupsByRound.set(round, groups);
    teePlayers[key] = Object.fromEntries(groups.map((g, i) => [String(i), g]));
    teeTimes[key] = clock[round] ?? Array.from({ length: groups.length }, (_, g) => plusMinutes(FIXED_TEES[slot], g * 10));
    pickedCourses[key] = { name: COURSES[r % COURSES.length] };
    if (competitive) compFormats[key] = { players: n, ...fmt };
    if (!matches.length) return;
    matchesByRound.set(round, matches);
    if (twoTeams) matchSelections[key] = { method: "Match Draft", draftType: "Response", date: "", time: "" };
    // Match Selection (Matchups for Pairs) is done for every round up to the picked one; later rounds are still waiting.
    if (roundStatus(round, o.moment) !== "unplayed") {
      teeMatches[key] = Object.fromEntries(matches.map((m, i) => [String(i), m]));
      if (twoTeams) completedMatchDrafts.push(key);
    }
  });
  const values: Record<string, unknown> = {
    playerTotal: n, dayCount: SIM_DAYS, roundsPerDay: { 0: 1, 1: 2, 2: 2, 3: 1 }, pickedCourses, teeTimes, teePlayers,
    localCompetitionType: { individual: individual ? o.indiType ?? "Stroke Play" : null, team: teamType },
    playerStats: o.stats, inAppScoring: true, predictSettings: { on: o.predict, off: [] },
    ...(competitive ? { compFormats } : {}),
    ...(team ? { teamNames: twoTeams ? ["Maroon", "White"] : squads.map((_, t) => `Team ${t + 1}`), teamColors: o.teamColors, submittedTeams: twoTeams ? sides : squads,
      teeMatches, matchPerRound: true, ...(twoTeams ? { matchSelections, completedMatchDrafts } : {}) } : {}),
    ...(twoTeams && o.teamWinBy && o.teamWinBy !== "points" ? { teamWinBy: o.teamWinBy, teamWinCount: o.teamWinCount ?? 3 } : {}),
    ...(teamType === "Pairs" ? { pairsMode } : {}),
  };
  const shell: SavedGolfTrip = { trip, members, rounds: [] };
  const basis: SetupBasis = { startDate: trip.start_date, endDate: trip.end_date, rounds: [] };
  const plan = setupPlan(shell, basis, values);
  const savedTrip: SavedGolfTrip = { trip, members, rounds: plan.rounds.map((r) => ({ roundNumber: r.roundNumber, dayNumber: r.dayNumber, playDate: r.playDate, courseName: r.courseName })) };

  const viewerIndex = o.viewAs === "player" ? 1 : 0;
  const viewer: GolfTripViewer = { profileId: ids[viewerIndex], memberId: members[viewerIndex].id, role: viewerIndex === 0 ? "organizer" : "member", isOrganizer: viewerIndex === 0 };

  // Every round's scores for this stop. Each player's skill is fixed for the whole trip (seeded).
  const handicapById = Object.fromEntries(ids.map((id) => [id, 2 + Math.floor(rand() * 19)]));
  const roundScoring = new Map<number, TripRoundScoring>();
  for (const { round } of SIM_SCHEDULE) {
    const status = roundStatus(round, o.moment);
    if (status === "unplayed") continue;
    const date = savedTrip.rounds.find((r) => r.roundNumber === round)?.playDate ?? o.today;
    roundScoring.set(round, scoringFor(round, status, date, groupsByRound.get(round)!, ballSidesByRound.get(round) ?? [], (compFormats[keyOf(round)]?.format ?? "Stroke Play"),
      teeTimes[keyOf(round)], members, handicapById, o, random(o.seed * 97 + round)));
  }
  const picked = o.moment.kind === "round" ? o.moment.round : null;
  const scoring = picked !== null ? roundScoring.get(picked)! : null;
  const played = [...roundScoring.values()].filter((s) => s.roundNumber !== picked);
  const netInputs: Record<number, BoardNetInputs> = Object.fromEntries([...roundScoring.keys()].map((round) => [round,
    { par: PARS, rating: 72, slope: 130, strokeIndex: STROKE_INDEX, handicapById }]));

  return {
    status: "live", savedTrip, viewer,
    setupSnapshot: { values, revision: 1, basis: { ...basis, rounds: savedTrip.rounds }, available: true },
    planSnapshot: { travel: { meId: viewer.memberId, members: [{ id: viewer.memberId, name: members[viewerIndex].displayName, role: viewer.isOrganizer ? "organizer" : "player" }], items: [], participants: [] }, revision: 0, available: true },
    flightSummary: flightSummary([], o.today),
    scoring: scoring ? { tripId: SAMPLE_TRIP_ID, profileId: viewer.profileId, scoring, corrections: null } : null,
    played, netInputs,
  };
}

/**
 * One round's scoring at this stop: groups from the tee sheet; before = locked, not started, no scores; live = started,
 * group g thru max(3, 15 − 3g); final = all 18 in and every card submitted. Shared-ball sides enter one score together.
 */
function scoringFor(round: number, status: "before" | "live" | "final", date: string, groups: number[][], ballSides: number[][], format: string,
  tees: string[], members: SavedGolfTrip["members"], handicapById: Record<string, number>, o: SampleTripOptions, rand: () => number): TripRoundScoring {
  const lockedAt = `${date}T06:00:00.000Z`;
  const startedAt = status === "before" ? null : `${date}T${tees[0]}:00.000Z`;
  const ids = members.map((m) => m.profileId!);
  const scoringGroups: TripScoringGroup[] = groups.map((places, g) => ({
    id: idFor("c", round * 100 + g), groupNumber: g + 1, lockedAt, startHole: 1, startedAt: status === "before" ? null : startedAt, startedBy: status === "before" ? null : ids[places[0]],
    teeIndex: g, teeAt: `${date}T${tees[g] ?? tees[0]}`,
    players: places.map((p, i) => ({ profileId: ids[p], displayName: members[p].displayName, playOrder: i + 1, side: null,
      attesterProfileId: ids[places[(i + 1) % places.length]], submittedAt: status === "final" ? o.now : null })),
  }) as TripScoringGroup);
  // Who shares a ball with whom this round (everyone on a shared-ball side copies its first player), so they enter one score.
  const partnerOf = new Map<number, number>();
  if (SHARED_BALL.has(format)) for (const side of ballSides) for (const p of side.slice(1)) partnerOf.set(p, side[0]);
  const strokes = new Map<number, number[]>();
  for (const p of groups.flat()) {
    if (partnerOf.has(p)) continue;
    const skill = handicapById[ids[p]] / 18;
    // A higher handicap is a worse roll (the first version had it backwards: a 20 out-shot a 2).
    strokes.set(p, PARS.map((par) => { const roll = rand() + skill * 0.25; return par + (roll < 0.1 ? -1 : roll < 0.6 ? 0 : roll < 0.88 ? 1 : 2); }));
  }
  for (const [p, partner] of partnerOf) strokes.set(p, strokes.get(partner)!);
  const entries: HoleScoreEntry[] = [];
  scoringGroups.forEach((group, g) => {
    const thru = status === "final" ? 18 : status === "live" ? Math.max(3, 15 - 3 * g) : 0;
    for (const [i, player] of group.players.entries()) {
      const holes = strokes.get(groups[g][i])!;
      for (let hole = 1; hole <= thru; hole++) {
        const entry = { scoredProfileId: player.profileId, hole, strokes: holes[hole - 1], putts: 2, fairway: null, green: null, penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: o.now, version: 1 };
        entries.push({ ...entry, enteredByProfileId: player.profileId });
        if (player.attesterProfileId) entries.push({ ...entry, putts: null, enteredByProfileId: player.attesterProfileId });
      }
    }
  });
  const pars: TripRoundPars = { pars: PARS, source: "manual", courseRef: null, courseName: null, tee: null, confirmedBy: members[0].displayName, confirmedAt: lockedAt, lockedAt };
  return { roundId: idFor("d", round), roundNumber: round, pars, groups: scoringGroups, entries };
}
