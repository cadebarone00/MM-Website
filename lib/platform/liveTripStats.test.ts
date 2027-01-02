import { test } from "node:test";
import assert from "node:assert/strict";
import { liveTripStats, tripStarted } from "./liveTripStats";
import type { TripRoundScoring } from "./tripScoring";

const entries = (id: string, strokes: number[], by = id) => strokes.map((s, i) => ({ scoredProfileId: id, enteredByProfileId: by, hole: i + 1, strokes: s,
  putts: 2, fairway: "center" as const, green: null, penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: "", version: 1 }));
// Everyone with an entry has submitted their card, unless named in `open`.
const round = (n: number, list: ReturnType<typeof entries>, open: string[] = []): TripRoundScoring => ({ roundId: `r${n}`, roundNumber: n, entries: list,
  groups: [{ id: "g", groupNumber: 1, lockedAt: null, players: [...new Set(list.map((e) => e.scoredProfileId))].map((profileId, i) => ({ profileId, displayName: profileId, playOrder: i, side: null, attesterProfileId: null, submittedAt: open.includes(profileId) ? null : "2027-01-06T20:00:00Z" })) }],
  pars: { pars: Array(18).fill(4), source: "library", courseRef: null, courseName: "Pines" } as never });

test("live trip stats: submitted own rounds give average and low; attester-only entries and half rounds give no average", () => {
  const members = [{ profileId: "a", name: "Ann" }, { profileId: "b", name: "Ben" }];
  const view = liveTripStats("t", [
    round(1, [...entries("a", Array(18).fill(5)), ...entries("b", Array(9).fill(4))]),
    round(2, [...entries("a", Array(18).fill(4)), ...entries("b", Array(18).fill(4), "a")]),
  ], members);
  const ann = view.players.find((p) => p.name === "Ann")!, ben = view.players.find((p) => p.name === "Ben")!;
  assert.equal(ann.rounds, 2);
  assert.equal(ann.scoringAvg, 81);
  assert.equal(ann.puttsAvg, 36);
  assert.equal(Math.min(...view.rounds.filter((r) => r.profileId === "a").map((r) => r.total)), 72);
  assert.equal(ben.rounds, 1);          // his submitted nine holes count as a card (hole stats), never as an 18
  assert.equal(ben.scoringAvg, null);
});

test("live trip stats: a full card nobody submitted does not count yet (owner 2026-12-30); a shared-ball round has no player cards", () => {
  const members = [{ profileId: "a", name: "Ann" }];
  assert.equal(liveTripStats("t", [round(1, entries("a", Array(18).fill(4)), ["a"])], members).players[0].rounds, 0);
  assert.equal(liveTripStats("t", [round(1, entries("a", Array(18).fill(4)))], members, () => false).players[0].rounds, 0);
  assert.equal(liveTripStats("t", [round(1, entries("a", Array(18).fill(4)))], members).players[0].scoringAvg, 72);
});

test("live trip stats: a re-sent round replaces the old copy", () => {
  const view = liveTripStats("t", [round(1, entries("a", Array(18).fill(5))), round(1, entries("a", Array(18).fill(4)))], [{ profileId: "a", name: "Ann" }]);
  assert.equal(view.rounds.length, 1);
  assert.equal(view.players[0].scoringAvg, 72);
});

test("the trip has started once a group presses Start or a score is in", () => {
  const group = (startedAt: string | null) => ({ id: "g", groupNumber: 1, lockedAt: null, players: [], startedAt });
  assert.equal(tripStarted([]), false);
  assert.equal(tripStarted([{ ...round(1, []), groups: [group(null)] }]), false);
  assert.equal(tripStarted([{ ...round(1, []), groups: [group("2026-12-20T09:00")] }]), true);
  assert.equal(tripStarted([round(1, entries("a", [4]))]), true);
});

// Live trip Stats (owner 2027-01-02): a second, live set beside the submitted one.
test("live rounds add unsubmitted cards with live: true", () => {
  const members = [{ profileId: "a", name: "Ann" }, { profileId: "b", name: "Ben" }];
  const view = liveTripStats("t", [round(1, [...entries("a", Array(18).fill(4)), ...entries("b", Array(7).fill(4))], ["b"])], members);
  assert.deepEqual(view.rounds.map((r) => r.profileId), ["a"]);
  const live = view.live.rounds;
  assert.equal(live.find((r) => r.profileId === "a")!.live, undefined);
  const ben = live.find((r) => r.profileId === "b")!;
  assert.equal(ben.live, true);
  assert.equal(ben.holes.length, 7);
});

test("liveTripStats keeps the submitted set unchanged", () => {
  const members = [{ profileId: "a", name: "Ann" }, { profileId: "b", name: "Ben" }];
  const view = liveTripStats("t", [round(1, [...entries("a", Array(18).fill(4)), ...entries("b", Array(18).fill(3))], ["b"])], members);
  assert.equal(view.players.find((p) => p.name === "Ben")!.rounds, 0);
  assert.equal(view.rounds.some((r) => r.profileId === "b"), false);
  assert.equal(view.live.players.find((p) => p.name === "Ben")!.scoringAvg, 54);
});

test("live rounds skip a round with no pars", () => {
  const members = [{ profileId: "b", name: "Ben" }];
  const noPars = { ...round(1, entries("b", Array(5).fill(4)), ["b"]), pars: { pars: [], source: "library", courseRef: null, courseName: "Pines" } as never };
  assert.equal(liveTripStats("t", [noPars], members).live.players[0].rounds, 0);
});

test("live rounds carry the group's start hole (shotgun)", () => {
  const r = round(1, entries("a", Array(18).fill(4)), ["a"]);
  r.groups[0] = { ...r.groups[0], startHole: 10 } as never;
  assert.equal(liveTripStats("t", [r], [{ profileId: "a", name: "Ann" }]).live.rounds[0].startHole, 10);
});
