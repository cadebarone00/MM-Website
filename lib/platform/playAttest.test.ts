import assert from "node:assert/strict";
import test from "node:test";
import { attestCheck, attestPartner, attestRows, attestProblem, holesWords, validAttestPairs } from "./playAttest.ts";
import type { PersonalRoundSetup } from "./personalRound.ts";
import type { SharedRound } from "./sharedRoundTypes.ts";

/** Attesting in Play (owner 2026-12-07): pairs attest each other, cards must match both ways, no guests. */
const PAR = [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4];
const setup = (part: Partial<PersonalRoundSetup> = {}): PersonalRoundSetup => ({
  course: { ref: "c", name: "Course", place: "", par: PAR, tees: [] }, tee: null, holes: "front", stats: false,
  countForHandicap: true, datePlayed: "2026-12-07", scoring: "everyone", attestPairs: [["me", "cam"]], ...part,
});
const nine = (scores: number[]) => scores.map((strokes, i) => ({ hole: i + 1, strokes }));
const round = (part: { mine?: number[]; cams?: number[]; camCopyOfMe?: number[]; myCopyOfCam?: number[]; setup?: Partial<PersonalRoundSetup> } = {}): Pick<SharedRound, "setup" | "holes" | "attestHoles"> => {
  const mine = part.mine ?? [4, 5, 3, 5, 4, 4, 3, 6, 4], cams = part.cams ?? [5, 4, 4, 5, 4, 5, 3, 5, 4];
  return {
    setup: setup(part.setup),
    holes: [...nine(mine).map((h) => ({ ...h, profileId: "me" })), ...nine(cams).map((h) => ({ ...h, profileId: "cam" }))],
    attestHoles: [
      ...nine(part.camCopyOfMe ?? mine).map((h) => ({ ...h, attesterId: "cam", playerId: "me" })),
      ...nine(part.myCopyOfCam ?? cams).map((h) => ({ ...h, attesterId: "me", playerId: "cam" })),
    ],
  };
};
const card = (scores: number[]) => [...scores, ...Array(9).fill(null)];

test("pairs: two app players in the round, one pair each, never yourself", () => {
  assert.deepEqual(validAttestPairs(undefined, ["me"]), []);
  assert.deepEqual(validAttestPairs([["me", "cam"], ["jack", "will"]], ["me", "cam", "jack", "will"]), [["me", "cam"], ["jack", "will"]]);
  assert.throws(() => validAttestPairs([["me", "me"]], ["me"]), /two different people/);
  assert.throws(() => validAttestPairs([["me", "guest-1"]], ["me", "cam"]), /with the app/);
  assert.throws(() => validAttestPairs([["me", "cam"], ["cam", "jack"]], ["me", "cam", "jack"]), /one partner/);
  assert.throws(() => validAttestPairs([["me"]], ["me"]), /readable/);
  assert.throws(() => validAttestPairs("me,cam", ["me", "cam"]), /readable/);
});

test("my partner from either side of the pair; none when I'm not in one", () => {
  const s = setup({ attestPairs: [["me", "cam"], ["jack", "will"]] });
  assert.equal(attestPartner(s, "me"), "cam");
  assert.equal(attestPartner(s, "cam"), "me");
  assert.equal(attestPartner(s, "will"), "jack");
  assert.equal(attestPartner(s, "zoe"), null);
  assert.equal(attestPartner(setup({ attestPairs: undefined }), "me"), null);
});

test("every hole matching both ways = nothing missing, nothing mismatched", () => {
  const r = round();
  assert.deepEqual(attestCheck(r, "me", card([4, 5, 3, 5, 4, 4, 3, 6, 4])), { partner: "cam", missing: [], mismatched: [] });
  assert.equal(attestProblem(attestCheck(r, "me", card([4, 5, 3, 5, 4, 4, 3, 6, 4])), "Cam"), null);
  assert.equal(attestCheck(r, "zoe", card([])), null, "not in a pair: no check");
});

test("a mismatch either way is caught: my score vs Cam's copy, and Cam's score vs my copy", () => {
  const theirCopyOff = round({ camCopyOfMe: [4, 5, 3, 5, 4, 4, 3, 5, 4] }); // Cam has me at 5 on 8, I wrote 6
  assert.deepEqual(attestCheck(theirCopyOff, "me", card([4, 5, 3, 5, 4, 4, 3, 6, 4]))!.mismatched, [8]);
  const myCopyOff = round({ myCopyOfCam: [5, 4, 4, 4, 4, 5, 3, 5, 4] }); // I have Cam at 4 on 4, he wrote 5
  assert.deepEqual(attestCheck(myCopyOff, "me", card([4, 5, 3, 5, 4, 4, 3, 6, 4]))!.mismatched, [4]);
  // Cam sees the same holes from his side.
  assert.deepEqual(attestCheck(myCopyOff, "cam", card([5, 4, 4, 5, 4, 5, 3, 5, 4]))!.mismatched, [4]);
  assert.equal(attestProblem(attestCheck(myCopyOff, "me", card([4, 5, 3, 5, 4, 4, 3, 6, 4])), "Cam"), "Your card and Cam's don't match on hole 4.");
});

test("a hole either of us hasn't entered is missing (not a mismatch)", () => {
  const r = round();
  r.attestHoles = r.attestHoles!.filter((a) => !(a.attesterId === "me" && a.hole === 9));
  const check = attestCheck(r, "me", card([4, 5, 3, 5, 4, 4, 3, 6, 4]))!;
  assert.deepEqual(check.missing, [9]);
  assert.deepEqual(check.mismatched, []);
  assert.equal(attestProblem(check, "Cam"), "You and Cam both need every score in (hole 9).");
});

test("only the holes played count (back nine)", () => {
  const r = round({ setup: { holes: "back" } });
  // Nothing entered on 10–18 yet: all nine missing, front nine ignored.
  assert.deepEqual(attestCheck(r, "me", Array(18).fill(null))!.missing, [10, 11, 12, 13, 14, 15, 16, 17, 18]);
});

test("hole lists read naturally", () => {
  assert.equal(holesWords([4]), "hole 4");
  assert.equal(holesWords([4, 7]), "holes 4 and 7");
  assert.equal(holesWords([2, 4, 7]), "holes 2, 4 and 7");
});

test("attestRows: my row and the row I keep, hole by hole (owner 2026-12-30)", () => {
  const mine = [4, 5, 3, 5, 4, 4, 3, 6, 4];
  const good = attestRows(round(), "me", card(mine))!;
  assert.deepEqual([good.partner, good.own.done, good.attest.done], ["cam", true, true]);
  // A front-nine round: the back nine is never judged or coloured.
  assert.equal(good.own.holes[12], "open");
  assert.deepEqual(good.own.open, []);

  // My copy of Cam is wrong on hole 4: my own row is still green, the row I keep is red there.
  const wrong = attestRows(round({ myCopyOfCam: [5, 4, 4, 6, 4, 5, 3, 5, 4] }), "me", card(mine))!;
  assert.deepEqual([wrong.own.done, wrong.attest.mismatch, wrong.attest.done], [true, [4], false]);

  // Cam has me at a different score on hole 2.
  const off = attestRows(round({ camCopyOfMe: [4, 6, 3, 5, 4, 4, 3, 6, 4] }), "me", card(mine))!;
  assert.deepEqual([off.own.mismatch, off.attest.done], [[2], true]);

  // A hole of mine that hasn't reached the server is grey even when the numbers match.
  const unsent = attestRows(round(), "me", card(mine), { own: [3], attest: [5] })!;
  assert.deepEqual([unsent.own.holes[2], unsent.own.done, unsent.attest.holes[4]], ["open", false, "open"]);

  assert.equal(attestRows(round(), "zoe", card([])), null);
});
