import { test } from "node:test";
import assert from "node:assert/strict";
import type { TripHomeView } from "@/lib/platform/tripHome";
import { arrivalView, daysBetween, shouldShowArrival, splitYear, teeTimeText } from "./tripArrival.ts";

const rounds = [
  { number: 1, date: "2027-01-06", course: "PGA West Stadium" },
  { number: 2, date: "2027-01-07", course: "La Quinta Mountain" },
  { number: 3, date: "2027-01-08", course: "Desert Willow" },
  { number: 4, date: "2027-01-09", course: "PGA West Nicklaus" },
];
function sample(over: Partial<Record<string, unknown>> = {}): TripHomeView {
  return {
    tripName: "The Maroon Masters 2027", destination: "Palm Springs", dateRange: "Jan 6 to 9",
    viewerName: "Cade", rounds, draft: { startDate: "2027-01-06", endDate: "2027-01-09", round2Format: "Best Ball" },
    roster: { teams: [{ name: "Pine", players: [{ name: "Cade" }, { name: "Cam" }] }, { name: "Sand", players: [{ name: "Pete" }, { name: "Jack" }] }] },
    score: { kind: "team", left: { name: "Pine", points: 8.5 }, right: { name: "Sand", points: 6.5 }, toWin: 10.5, line: "" },
    golf: { state: "today", round: 2, course: "La Quinta Mountain", date: "2027-01-07", teeTime: "08:10", phase: "before",
      sections: [{ kind: "match", number: 3, matchIndex: 2, view: { status: "", leader: null, winPct: null, stats: null,
        left: { names: ["Cade", "Cam"], score: "" }, right: { names: ["Pete", "Jack"], score: "" } } }] },
    ...over,
  } as unknown as TripHomeView;
}

test("once a day: shown unless it was already shown today", () => {
  assert.equal(shouldShowArrival(null, "2027-01-07"), true);
  assert.equal(shouldShowArrival("2027-01-06", "2027-01-07"), true);
  assert.equal(shouldShowArrival("2027-01-07", "2027-01-07"), false);
});

test("helpers: tee time, day count, year split", () => {
  assert.equal(teeTimeText("08:10"), "8:10 AM");
  assert.equal(teeTimeText("13:40"), "1:40 PM");
  assert.equal(teeTimeText("00:05"), "12:05 AM");
  assert.equal(teeTimeText(null), null);
  assert.equal(teeTimeText("TBD"), null);
  assert.equal(daysBetween("2026-12-23", "2027-01-06"), 14);
  assert.deepEqual(splitYear("The Maroon Masters 2027"), ["The Maroon Masters", "2027"]);
  assert.deepEqual(splitYear("Bandon Boys"), ["Bandon Boys", null]);
});

test("before the trip: countdown, the first course and my team", () => {
  const v = arrivalView(sample({ score: null }), "2026-12-23");
  assert.equal(v.phase, "before");
  assert.deepEqual(v.countdown, { days: 14, label: "days to the first tee" });
  assert.equal(v.title, "The Maroon Masters");
  assert.equal(v.year, "2027");
  assert.deepEqual(v.rows, [["Round 1", "PGA West Stadium"], ["Your team", "Pine"]]);
  assert.equal(arrivalView(sample({ score: null }), "2027-01-05").countdown?.label, "day to the first tee");
});

test("a round day: round of total, course, tee time, team score and my match", () => {
  const v = arrivalView(sample(), "2027-01-07");
  assert.equal(v.phase, "day");
  assert.deepEqual(v.round, { label: "ROUND 2 OF 4", course: "La Quinta Mountain", teeTime: "8:10 AM" });
  assert.deepEqual(v.teams, { left: { name: "Pine", points: "8½" }, right: { name: "Sand", points: "6½" }, leader: "left" });
  assert.deepEqual(v.rows, [["Your match", "Match 3, Best Ball"], ["With", "Cam"], ["Against", "Pete and Jack"]]);
});

test("a round day with no match: my team instead; a tied score has no leader", () => {
  const v = arrivalView(sample({ golf: { state: "today", round: 1, course: "PGA West Stadium", date: "2027-01-06", teeTime: null, phase: "before", sections: [] },
    score: { kind: "team", left: { name: "Pine", points: 0 }, right: { name: "Sand", points: 0 }, toWin: 10.5, line: "" } }), "2027-01-06");
  assert.equal(v.round?.teeTime, null);
  assert.equal(v.teams?.leader, null);
  assert.deepEqual(v.rows, [["Your team", "Pine"]]);
});

test("after the last round: champions and the final score", () => {
  const v = arrivalView(sample({ score: { kind: "team", left: { name: "Pine", points: 10.5 }, right: { name: "Sand", points: 7.5 }, toWin: 10.5, line: "" } }), "2027-01-10");
  assert.equal(v.phase, "after");
  assert.equal(v.champion, "Pine");
  assert.equal(v.dates, "Final");
  assert.equal(v.teams?.left.points, "10½");
  const indi = arrivalView(sample({ score: { kind: "individual", leader: "Cade", total: "−4", thru: "F", line: "" } }), "2027-01-10");
  assert.equal(indi.champion, "Cade");
  assert.equal(indi.teams, null);
});
