import assert from "node:assert/strict";
import test from "node:test";
import { matchCard } from "./matchCenter";
import { canReplay, replayFrame, replayLimit } from "./matchReplay";
import type { GolfMatchPreview } from "./golfTripPreviewFixture";

function card(a: (number | null)[], b: (number | null)[], holes = 18) {
  const golfer = (name: string) => ({ name, hcp: 5, thru: "", score: "", teeTime: "", course: "" });
  const pairing = { left: golfer("Alice"), right: golfer("Bob"), gross: null, net: null };
  const preview = { par: Array(holes).fill(4), leaderboard: [a, b].map((scores, i) => ({ golfer: golfer(i ? "Bob" : "Alice"), holes: scores })) } as GolfMatchPreview;
  return matchCard(preview, pairing, false);
}
const names: [string, string] = ["Pines", "Dunes"];

test("replay follows lead changes and halves without changing the scorecard", () => {
  const c = card([3, 5, 5, 4], [4, 4, 4, 4]);
  const before = JSON.stringify(c);
  assert.equal(replayFrame(c, 1, names).status, "Pines 1 UP");
  assert.equal(replayFrame(c, 2, names).status, "All square");
  assert.equal(replayFrame(c, 3, names).status, "Dunes 1 UP");
  assert.equal(replayFrame(c, null, names).point?.winner, "halved");
  assert.equal(JSON.stringify(c), before);
});

test("early finish clamps the cursor even when scores exist on later holes", () => {
  const c = card(Array(18).fill(3), Array(18).fill(4));
  assert.equal(replayLimit(c), 10);
  assert.equal(replayFrame(c, 18, names).status, "Pines wins 10&8");
  assert.equal(replayFrame(c, -1, names).status, "Before play");
});

test("a score gap never becomes an inferred result", () => {
  const c = card([4, null, 3], [4, 4, 4]);
  assert.equal(replayLimit(c), 1);
  assert.equal(replayFrame(c, 3, names).hole, 1);
  assert.equal(replayLimit(card([], [])), 0);
});

test("nine-hole ties finish at nine; cursor is safe after corrections", () => {
  const c = card(Array(9).fill(4), Array(9).fill(4), 9);
  assert.equal(replayFrame(c, null, names).status, "Match halved");
  assert.equal(replayFrame(c, NaN, names).hole, 9);
  assert.equal(replayFrame(card([4], [4]), 9, names).hole, 1);
});

test("Fourball waits for all partners, and unsupported or conflicting results do not replay", () => {
  const c = card([3, 4], [4, 4]);
  c.left.push({ ...c.left[0], name: "Partner A", holes: [4, null] });
  c.right.push({ ...c.right[0], name: "Partner B", holes: [5, 4] });
  assert.equal(canReplay(c, "Fourball"), true);
  assert.equal(replayLimit(c), 1);
  assert.equal(canReplay(c, "Foursome"), false);
  assert.equal(canReplay(c, "Singles"), false);
  assert.equal(canReplay(c, "Fourball", "4&3"), false);
  const done = card(Array(18).fill(3), Array(18).fill(4));
  assert.equal(canReplay(done, "Singles", "10 & 8"), true);
  assert.equal(canReplay(done, "Singles", "2 UP"), false);
});
