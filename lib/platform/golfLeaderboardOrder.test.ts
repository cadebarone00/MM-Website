import assert from "node:assert/strict";
import test from "node:test";
import { lastName, preTripOrder, rankLeaderboard } from "./golfLeaderboardOrder";
import type { GolfLeaderboardEntry } from "./golfTripPreviewFixture";

const row = (name: string, total: string, extra: Partial<GolfLeaderboardEntry> = {}): GolfLeaderboardEntry => ({
  position: "?", total, thru: "F", today: total, netTotal: extra.netTotal ?? total, netToday: total, holes: [],
  golfer: { name, hcp: 0, thru: "F", score: total, teeTime: "", course: "" }, ...extra,
});
const order = (rows: GolfLeaderboardEntry[]) => rows.map((r) => `${r.position} ${r.golfer.name}`);

test("best score first, worst last, with T for ties (and ties A–Z by last name)", () => {
  const ranked = rankLeaderboard([row("Cam Latto", "+4"), row("Nate Wojciechowski", "-2"), row("Drew Weisser", "E"), row("Collin Ross", "-2"), row("Hugo Moebel", "+12")]);
  assert.deepEqual(order(ranked), ["T1 Collin Ross", "T1 Nate Wojciechowski", "3 Drew Weisser", "4 Cam Latto", "5 Hugo Moebel"]);
});

test("pre-tournament (nobody has a score): alphabetical by last name, no places", () => {
  const ranked = rankLeaderboard([row("Nate Wojciechowski", "—"), row("Cam Latto", "—"), row("Pete Peabody", "—"), row("Cade Barone", "—")]);
  assert.deepEqual(order(ranked), ["— Cade Barone", "— Cam Latto", "— Pete Peabody", "— Nate Wojciechowski"]);
});

test("players without a score yet go to the bottom (A–Z), never counted as even par", () => {
  const ranked = rankLeaderboard([row("Zed Adams", "—"), row("Amy Young", "+1"), row("Bo Brown", "")]);
  assert.deepEqual(order(ranked), ["1 Amy Young", "— Zed Adams", "— Bo Brown"]);
});

test("net uses the net totals; Stableford ranks the most points first", () => {
  const net = rankLeaderboard([row("A Low", "-3", { netTotal: "+1" }), row("B High", "+5", { netTotal: "-4" })], { net: true });
  assert.deepEqual(order(net), ["1 B High", "2 A Low"]);
  const points = rankLeaderboard([row("A One", "", { pointsTotal: 30 }), row("B Two", "", { pointsTotal: 36 }), row("C Three", "", { pointsTotal: 30 })], { stableford: true });
  assert.deepEqual(order(points), ["1 B Two", "T2 A One", "T2 C Three"]);
});

test("last names: last word of the first golfer, numbers sort naturally", () => {
  assert.equal(lastName("Nate Wojciechowski"), "Wojciechowski");
  assert.equal(lastName("A. Organizer"), "Organizer");
  assert.equal(lastName("Cam Latto & Drew Weisser"), "Latto");
  const guests = rankLeaderboard([row("Guest Golfer 10", "—"), row("Guest Golfer 2", "—")]);
  assert.deepEqual(order(guests), ["— Guest Golfer 2", "— Guest Golfer 10"]);
});

test("no competition: ranked by the day's score, not the trip total", () => {
  const day = (name: string, total: string, today: string) => ({ ...row(name, total), today });
  const ranked = rankLeaderboard([day("Cam Latto", "-6", "+4"), day("Drew Weisser", "+9", "-1"), day("Hugo Moebel", "E", "E")], { today: true });
  assert.deepEqual(ranked.map(({ golfer, position }) => `${position} ${golfer.name}`), ["1 Drew Weisser", "2 Hugo Moebel", "3 Cam Latto"]);
});

test("Not in Contention rows always go last with no place, even with the best score", () => {
  const ranked = rankLeaderboard([row("Ace Out", "-9", { inContention: false }), row("Cam Latto", "+4"), row("Nate Wojciechowski", "-2")]);
  assert.deepEqual(order(ranked), ["1 Nate Wojciechowski", "2 Cam Latto", " Ace Out"]);
});

test("DNF (imported trips, owner 2026-12-14): below everyone who finished, ordered by what they posted, POS reads DNF", () => {
  const rows = [row("Al Low", "-9", { inContention: false, dnf: true }), row("Bo Mid", "+2"), row("Cy Top", "-1"), row("Di Out", "+4", { inContention: false, dnf: true })];
  assert.deepEqual(order(rankLeaderboard(rows)), ["1 Cy Top", "2 Bo Mid", "DNF Al Low", "DNF Di Out"]);
});

test("before the first score: best chance to win on top, ties and no odds by last name; no odds at all = A to Z", () => {
  const rows = [row("Cam Latto", "—"), row("Nate Wojciechowski", "—"), row("Drew Weisser", "—"), row("Collin Ross", "—")];
  const names = (list: GolfLeaderboardEntry[]) => list.map((r) => r.golfer.name);
  assert.deepEqual(names(preTripOrder(rows, new Map([["Cam Latto", 0.2], ["Nate Wojciechowski", 0.5], ["Drew Weisser", 0.2]]))),
    ["Nate Wojciechowski", "Cam Latto", "Drew Weisser", "Collin Ross"]);
  assert.deepEqual(names(preTripOrder(rows, new Map())), ["Cam Latto", "Collin Ross", "Drew Weisser", "Nate Wojciechowski"]);
  assert.deepEqual(names(rows), ["Cam Latto", "Nate Wojciechowski", "Drew Weisser", "Collin Ross"], "the given list is left alone");
});
