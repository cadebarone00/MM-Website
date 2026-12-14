import assert from "node:assert/strict";
import test from "node:test";
import { golfDayNumber } from "./savedTripSetup";
import { roundScoringFrom } from "./teamPoints";
import { competitionRoundFormats, dateRangeLabel, flightsSlide, homeSlides, validDay } from "./tripHome";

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
  assert.equal(withNext.title, "AA1234 · RDU → DFW");
  assert.equal(withNext.status, "NEXT");
  assert.equal(withNext.opens, "flights");
  const none = flightsSlide({ next: null, arrivalCount: 1, returnCount: 0 } as never);
  assert.equal(none.title, "Flights");
  assert.equal(none.when, "No upcoming flights");
  assert.equal(flightsSlide(undefined).when, "Add your flights");
});

test("Big Board slides: no itinerary = Flights; nothing ahead = one Itinerary slide; plans in time order with NEXT first", () => {
  assert.equal(homeSlides(undefined, "2026-04-22T08:00", undefined, undefined)[0].key, "flights");
  const past = [{ id: "a", kind: "dinner", title: "Dinner", startsAt: "2026-04-20T19:00" }];
  const nothing = homeSlides(past as never, "2026-04-22T08:00", undefined, undefined);
  assert.deepEqual(nothing.map((s) => [s.key, s.when]), [["nothing", "Nothing else coming up"]]);
  const plans = [{ id: "b", kind: "dinner", title: "Dinner", startsAt: "2026-04-22T19:00" }, { id: "c", kind: "teeTime", title: "Round 2", startsAt: "2026-04-23T08:00" }];
  const slides = homeSlides(plans as never, "2026-04-22T08:00", undefined, undefined);
  assert.deepEqual(slides.map((s) => s.key), ["b", "c"]);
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
