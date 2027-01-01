import assert from "node:assert/strict";
import test from "node:test";
import { golfDayNumber } from "./savedTripSetup";
import { roundScoringFrom } from "./teamPoints";
import { sampleTripPage, type SampleTripOptions } from "../dev/sampleTripPage";
import type { SimMoment } from "../dev/simTimeline";
import { card } from "./tripResults/fixtures.test-helpers";
import { DEFAULT_PAR } from "./tripResults/types";
import { competitionRoundFormats, dateRangeLabel, flightsSlide, homeSlides, tripHomeView, validDay } from "./tripHome";

test("trip dates: the year once, both years across New Year, one date alone, nothing when missing or broken", () => {
  assert.equal(dateRangeLabel("2026-01-07", "2026-01-10"), "Jan 7 – Jan 10, 2026");
  assert.equal(dateRangeLabel("2026-12-30", "2027-01-02"), "Dec 30, 2026 – Jan 2, 2027");
  assert.equal(dateRangeLabel("2026-04-22", undefined), "Apr 22, 2026");
  assert.equal(dateRangeLabel(undefined, "2026-04-25"), "Apr 25, 2026");
  assert.equal(dateRangeLabel(undefined, undefined), "");
  assert.equal(dateRangeLabel("not a date", ""), "");
  assert.equal(validDay("2026-02-30"), true); // Date.parse rolls it over; same as the website always did
  assert.equal(validDay("2026/02/03"), false);
});

test("Flights slide: the next flight, else no upcoming flights, else add your flights", () => {
  const next = { flightNumber: "AA1234", departureAirport: "RDU", arrivalAirport: "DFW", departureLocal: "2026-04-22T06:10" };
  const withNext = flightsSlide({ next, arrivalCount: 2, returnCount: 1 } as never);
  assert.equal(withNext.title, "AA1234  RDU → DFW");
  assert.equal(withNext.status, "NEXT");
  assert.equal(withNext.opens, "flights");
  const none = flightsSlide({ next: null, arrivalCount: 1, returnCount: 0 } as never);
  assert.equal(none.title, "Flights");
  assert.equal(none.when, "No upcoming flights");
  assert.equal(flightsSlide(undefined).when, "Add your flights");
});

test("Big Board slides: no itinerary = Flights; nothing ahead = one Itinerary slide; plans in time order with NEXT first", () => {
  assert.equal(homeSlides(undefined, "2026-04-22T08:00", undefined)[0].key, "flights");
  const past = [{ id: "a", kind: "dinner", title: "Dinner", startsAt: "2026-04-20T19:00" }];
  const nothing = homeSlides(past as never, "2026-04-22T08:00", undefined);
  assert.deepEqual(nothing.map((s) => [s.key, s.when]), [["nothing", "Nothing else coming up"]]);
  const plans = [{ id: "b", kind: "dinner", title: "Dinner", startsAt: "2026-04-22T19:00" }, { id: "c", kind: "teeTime", title: "Round 2", startsAt: "2026-04-23T08:00" }];
  const slides = homeSlides(plans as never, "2026-04-22T08:00", undefined);
  // Golf never shows in Coming up (owner 2026-12-16): the tee time is left out.
  assert.deepEqual(slides.map((s) => s.key), ["b"]);
  assert.equal(slides[0].status, "NEXT");
  assert.ok(slides.every((s) => s.opens === "itinerary"));
});

test("Comp Info round formats follow Trip Settings' schedule keys, even when the arrival day has no golf (owner 2026-12-13)", () => {
  // 5 trip days, no golf on arrival: golf days are Apr 23–26 (Settings keys "0-…" to "3-…"); day 3 has two rounds.
  const basis = { startDate: "2026-04-22", endDate: "2026-04-26", rounds: [] };
  const values = {
    golfOnArrival: false, roundsPerDay: { 0: 1, 1: 1, 2: 2, 3: 1 },
    localCompetitionType: { team: "2 Teams", individual: null },
    compFormats: { "0-0": { format: "Singles" }, "1-0": { format: "Singles" }, "2-0": { format: "Singles" }, "2-1": { format: "Alternate Shot" }, "3-0": { format: "Fourball" } },
  };
  const formats = competitionRoundFormats(values, basis);
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => formats.get(n)), ["Singles", "Singles", "Singles", "Alternate Shot", "Fourball"]);
});

test("Team points read each round's settings by its golf day, not its trip day, when the arrival day has no golf (owner 2026-12-13)", () => {
  // Saved rounds count trip days (setupPlan): no golf on arrival → the first golf day is saved as day 2.
  const values = { golfOnArrival: false };
  const saved = [{ number: 1, dayNumber: 2 }, { number: 2, dayNumber: 3 }, { number: 3, dayNumber: 4 }, { number: 4, dayNumber: 4 }, { number: 5, dayNumber: 5 }];
  assert.deepEqual(saved.map((r) => golfDayNumber(r.dayNumber, values)), [1, 2, 3, 3, 4]);
  assert.equal(golfDayNumber(1, {}), 1); // golf on arrival (the default): trip day = golf day
  const comp = (pointsPerMatch: number) => ({ players: 8, pointsPerMatch, matchType: "Match Play", nassau: false, scoring: "Gross", format: "Fourball" }) as never;
  const scoring = roundScoringFrom(saved.map((r) => ({ ...r, dayNumber: golfDayNumber(r.dayNumber, values) })), { "2-1": comp(2), "3-0": comp(3) }, undefined, 8);
  assert.deepEqual(scoring.filter((r) => r.round >= 4).map((r) => r.pointsPerMatch), [2, 3]);
});

// Trip results engine on the trip page (Task 7): the sample trip is on round 2 (live); round 1 is "played".
const sampleOptions: SampleTripOptions = { competition: "team", players: 4, moment: { kind: "round", round: 2, phase: "live" }, formats: "singles", nowLocal: "10:00", seed: 3, predict: true, stats: true, teamColors: ["maroon", "white"], viewAs: "organizer", today: "2027-04-23", now: "2027-04-23T15:00:00.000Z" };
const ids = (p: ReturnType<typeof sampleTripPage>) => p.savedTrip.members.map((m) => m.profileId!);
const toPar = (label: string) => label === "E" ? 0 : Number(label.replace("−", "-"));

test("a points trip mid-round 2 shows round 1's final matches, round 2's live matches, won + projected", () => {
  const p = sampleTripPage(sampleOptions);
  const [a0, b0, a1, b1] = ids(p); // teams: even places vs odd places
  const par = (delta: number) => DEFAULT_PAR.map((x) => x + delta);
  const round1 = card(1, { [a0]: par(-1), [a1]: par(-1), [b0]: par(0), [b1]: par(0) });
  const view = tripHomeView({ ...p, played: [round1], netInputs: {} }, "2027-04-23T10:00", []);
  assert.deepEqual(view.match.matches.map((m) => m.round), [1, 1, 2, 2]);
  assert.ok(view.match.matches.filter((m) => m.round === 1).every((m) => !!m.result), "round 1 is final");
  const team = view.match.teamResult!;
  assert.equal(team.by, "points");
  assert.equal(team.won![0], 2, "team 1 won both round-1 matches");
  assert.ok(team.projected![0] + team.projected![1] >= team.won![0] + team.won![1], "projected adds round 2's live leads");
  // TO WIN = the whole trip (6 rounds × 2 matches), not only the rounds with scores; same as the round settings' total.
  assert.equal(team.available, 12); // 6 rounds × 2 singles matches (the 6-round simulator trip)
  assert.equal(team.available, view.match.roundScoring!.reduce((sum, r) => sum + r.pointsAvailable, 0));
  assert.equal(view.roundLive, true);
});

test("individual board totals rounds 1–2, today = round 2, thru from round 2", () => {
  const p = sampleTripPage({ ...sampleOptions, competition: "both" });
  const places = ids(p);
  const round1 = card(1, Object.fromEntries(places.map((id, i) => [id, DEFAULT_PAR.map((x, h) => x + (h === 0 ? i : 0))])));
  const view = tripHomeView({ ...p, played: [round1], netInputs: {} }, "2027-04-23T10:00", []);
  assert.equal(view.match.leaderboard.length, 4);
  for (const row of view.match.leaderboard) {
    const i = places.indexOf(p.savedTrip.members.find((m) => m.displayName === row.golfer.name)!.profileId!);
    assert.equal(toPar(row.total), toPar(row.today) + i, `${row.golfer.name}: total = round 2 + round 1`);
    assert.equal(row.thru, "Thru 15");
  }
});

test("two rounds today: round 2 final and round 3 live both counted", () => {
  const p = sampleTripPage({ ...sampleOptions, moment: { kind: "round", round: 3, phase: "live" } });
  const [a0, b0, a1, b1] = ids(p);
  const par = (delta: number) => DEFAULT_PAR.map((x) => x + delta);
  const score = (round: number) => card(round, { [a0]: par(-1), [a1]: par(-1), [b0]: par(0), [b1]: par(0) });
  assert.equal(p.scoring!.scoring.roundNumber, 3, "the afternoon round is live");
  const liveThree = { ...p, played: [score(1), score(2)], netInputs: {} };
  const view = tripHomeView(liveThree, "2027-04-23T10:00", []);
  assert.deepEqual([...new Set(view.match.matches.map((m) => m.round))], [1, 2, 3]);
  assert.ok(view.match.matches.filter((m) => m.round === 2).every((m) => !!m.result), "round 2 is final");
  const early = view.match.matches.filter((m) => (m.round ?? 0) < 3);
  assert.equal(early.length, 4);
  assert.ok(early.every((m) => m.gross?.leader === "left"), "rounds 1 and 2: team 1 won all four matches");
  assert.ok(view.match.teamResult!.won![0] >= 4, "and those four are counted (round 3's live matches may add more)");
});

test("without played / netInputs the Golf tab is exactly today's (no engine)", () => {
  const view = tripHomeView({ ...sampleTripPage(sampleOptions), played: undefined, netInputs: undefined }, "2027-04-23T10:00", []);
  assert.equal(view.match.teamResult, undefined);
  assert.equal(view.match.sitOuts, undefined);
});

test("team-only trip with the server's played rounds (even none): Home still lists every player", () => {
  const p = sampleTripPage({ ...sampleOptions, moment: { kind: "weekBefore" } });
  const view = tripHomeView({ ...p, played: [], netInputs: {} }, "2027-04-20T10:00", []);
  assert.equal(view.match.leaderboard.length, 4);
  assert.equal(view.roster.players.length, 4);
});

// Trip Home "My Day" snapshot (owner 2026-12-14): `mine` is what I'm doing today, from the sample trip at a stop.
const mineAt = (moment: SimMoment, competition: SampleTripOptions["competition"] = "team") =>
  tripHomeView({ ...sampleTripPage({ ...sampleOptions, competition, players: 8, moment }) }, "2027-04-23T10:00", []).mine;
const R = (round: number, phase: "before" | "live" | "after"): SimMoment => ({ kind: "round", round, phase });

test("my day: a team trip mid-round shows my match; the opponent and the course", () => {
  const mine = mineAt(R(3, "live"))!;
  assert.deepEqual([mine.kind, mine.phase, mine.round], ["match", "live", 3]);
  assert.ok(mine.them && mine.me && mine.course, "both sides and the course");
  assert.match(mine.main, /UP|DOWN|ALL SQUARE/);
});

test("my day: before the round it's my tee time; after it, WON / LOST / HALVED", () => {
  const before = mineAt(R(1, "before"))!;
  assert.deepEqual([before.phase, before.sub], ["before", "TEE TIME"]);
  assert.match(before.main, /^\d{1,2}:\d{2} (AM|PM)$/);
  assert.match(mineAt(R(1, "after"))!.main, /WON|LOST|HALVED/);
});

test("my day: an individual trip shows my name, thru and score to par", () => {
  const mine = mineAt(R(2, "live"), "indi")!;
  assert.deepEqual([mine.kind, mine.phase, mine.matchIndex, mine.them], ["individual", "live", null, null]);
  assert.match(mine.sub, /^THRU \d+$/);
  assert.match(mine.main, /^(E|[+−]\d+)$/);
});

test("my day: no round today (week before, day after) → null so Home shows its Mom content", () => {
  for (const kind of ["weekBefore", "dayBefore", "dayAfter", "weekAfter"] as const) assert.equal(mineAt({ kind }), null, kind);
});

test("Home view carries the golf box (owner 2026-12-16)", () => {
  const p = sampleTripPage({ ...sampleOptions, moment: { kind: "round", round: 3, phase: "live" } });
  const view = tripHomeView(p, "2027-04-23T10:00", []);
  assert.ok(["today", "next", "none"].includes(view.golf.state));
  assert.ok(Array.isArray(view.golf.sections));
  assert.ok(!JSON.stringify(view.golf).includes("·"));
});

// Owner 2026-12-31: only real play locks a round's Match Selection, never its date or being seated in a group.
test("Match Selection: the morning of a round (groups made, nobody started) is not 'played'; a started round is", () => {
  const roundsAt = (moment: SimMoment) => {
    const page = sampleTripPage({ ...sampleOptions, competition: "team", players: 8, moment });
    return { page, rounds: tripHomeView({ ...page }, "2027-04-23T10:00", []).drafts?.match?.rounds ?? [] };
  };
  const before = roundsAt(R(1, "before"));
  assert.ok(before.rounds.length > 0, "the sample trip has match selection rounds");
  assert.equal(before.rounds.find((r) => r.number === 1)?.played, false, "round 1 dated today, not started");
  assert.equal(roundsAt(R(1, "live")).rounds.find((r) => r.number === 1)?.played, true, "round 1 under way");
  assert.equal(roundsAt(R(3, "live")).rounds.find((r) => r.number === 1)?.played, true, "an earlier round stays played");
});
