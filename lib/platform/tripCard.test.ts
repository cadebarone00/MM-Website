import assert from "node:assert/strict";
import test from "node:test";
import { cardForViewer, parseSavedCard, type SavedTripCard } from "./tripCard";

const card: SavedTripCard = {
  v: 1, teamNames: ["Maroon", "Gold"], team: [0.6, 0.05, 0.35],
  teams: { Ace: 0, Bo: 0, Cy: 1, Di: 1 },
  names: { pA: "Ace", pB: "Bo", pC: "Cy", pD: "Di", pX: "Xavier" },
  matches: [
    { round: 1, course: "Dunes", format: "Singles", left: ["Ace"], right: ["Cy"], chances: [1, 0, 0], done: true, leftPoints: 1, worth: 1 },
    { round: 1, course: "Dunes", format: "Singles", left: ["Bo"], right: ["Di"], chances: [0.55, 0.1, 0.35], done: false, leftPoints: 0.6, worth: 1 },
    { round: 2, course: "Pines", format: "Fourball", left: ["Ace", "Bo"], right: ["Cy", "Di"], chances: [0.5, 0.2, 0.3], done: false, leftPoints: 1.2, worth: 2 },
  ],
};

test("team odds from my side: mine first, team names flipped for the other team", () => {
  assert.deepEqual(cardForViewer(card, "pA").team, [0.6, 0.05, 0.35]);
  const gold = cardForViewer(card, "pC");
  assert.deepEqual(gold.team, [0.35, 0.05, 0.6]);
  assert.deepEqual(gold.teamNames, ["Gold", "Maroon"]);
  assert.equal(gold.myTeam, 1);
});

test("my next match skips finished ones and is read from my side", () => {
  const ace = cardForViewer(card, "pA").next!;
  assert.deepEqual([ace.round, ace.course, ace.mine, ace.theirs, ace.chances], [2, "Pines", ["Ace", "Bo"], ["Cy", "Di"], [0.5, 0.2, 0.3]]);
  const di = cardForViewer(card, "pD").next!;
  assert.deepEqual([di.round, di.mine, di.chances], [1, ["Di"], [0.35, 0.1, 0.55]]);
});

test("not on a team / not on the trip: team odds in plain order, no next match", () => {
  const x = cardForViewer(card, "pX");
  assert.equal(x.myTeam, null);
  assert.equal(x.next, null);
  assert.deepEqual(cardForViewer(card, "stranger").team, [0.6, 0.05, 0.35]);
});

test("saved cards are checked when read back", () => {
  assert.deepEqual(parseSavedCard(JSON.parse(JSON.stringify(card))), card);
  assert.equal(parseSavedCard(null), null);
  assert.equal(parseSavedCard({ ...card, v: 2 }), null);
  assert.equal(parseSavedCard({ ...card, team: [2, 0, 0] }), null);
  assert.equal(parseSavedCard({ ...card, matches: [{ round: 1, left: [], right: [], chances: [1] }] }), null);
});

test("points and record come from finished matches only, from my side; format follows my next match", () => {
  const ace = cardForViewer(card, "pA");
  assert.deepEqual(ace.points, [1, 0]);
  assert.deepEqual(ace.record, { won: 1, lost: 0, halved: 0 });
  assert.equal(ace.format, "Fourball");
  const di = cardForViewer(card, "pD");
  assert.deepEqual(di.points, [0, 1]);
  assert.deepEqual(di.record, { won: 0, lost: 1, halved: 0 });
  assert.equal(di.format, "Singles");
});

test("a decided match a rounding hair over 100% still reads back (owner 2026-12-21: the card said Teams not picked yet)", () => {
  const hair = { ...card, matches: card.matches.map((m, i) => (i === 0 ? { ...m, chances: [1.0000000000000002, 0, 0] as [number, number, number], done: true } : m)) };
  const back = parseSavedCard(JSON.parse(JSON.stringify(hair)));
  assert.ok(back && back !== "off");
  assert.deepEqual(back.matches[0].chances, [1, 0, 0]);
});

test("projected (owner 2026-12-21): Predict's average final points, mine first, to the half point, adding up", () => {
  assert.deepEqual(cardForViewer(card, "pA", [19.2, 14.3]).projected, [19, 14.5]);
  assert.deepEqual(cardForViewer(card, "pC", [19.2, 14.3]).projected, [14.5, 19], "the other team: flipped");
  assert.equal(cardForViewer(card, "pA").projected, undefined, "none saved yet");
});
