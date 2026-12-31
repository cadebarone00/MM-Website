import assert from "node:assert/strict";
import test from "node:test";
import { againstSummary, betAbout, copycatOf, plannedBetPushes } from "./predictBetPushes";

/** Price, payout and coins that set off none of the 2026-12-21 types (no Big, Bold or Underdog). */
const plain = { price: 0.5, payout: 1000, coinsBefore: 100_000 };

test("whale (owner 2026-12-08): 200+ coins on a bet about one player tells that player, in plain words", () => {
  assert.deepEqual(plannedBetPushes({ key: "roundScore:1:Cade:71.5", outcome: 1, spend: 500, bettor: "Cam", outcomes: ["Cade over 71.5", "Cade under 71.5"], ...plain }).whale,
    { to: "Cade", pick: "on you to shoot under 71.5" });
  // Owner 2026-12-24 (no doubles): 200+ against you is "Bets against you" only, never also a whale.
  const against = plannedBetPushes({ key: "roundScore:1:Cade:71.5", outcome: 0, spend: 500, bettor: "Cam", outcomes: ["Cade over 71.5", "Cade under 71.5"], ...plain });
  assert.equal(against.whale, undefined);
  assert.equal(against.against?.to, "Cade");
  assert.equal(plannedBetPushes({ key: "roundScore:1:Cade:71.5", outcome: 0, spend: 199, bettor: "Cam", ...plain }).whale, undefined, "under 200: no whale");
  assert.deepEqual(plannedBetPushes({ key: "roundScore:1:Cam:71.5", outcome: 1, spend: 500, bettor: "Cam", ...plain }), {}, "never about your own bet on yourself");
  assert.equal(betAbout("tripStats:putts:Cade:30.5", 1, ["Cade over 30.5 putts", "Cade under 30.5 putts"])?.pick, "on you to have under 30.5 putts");
  assert.equal(betAbout("topThree:Cade", 0)?.pick, "on you to finish top 3");
  assert.equal(betAbout("bottomThree:Cade", 0)?.pick, "on you to finish bottom 3");
  assert.deepEqual(betAbout("individualWinner", 2, ["Ace", "Bo", "Cade"]), { player: "Cade", pick: "on you to win the trip" });
  assert.deepEqual(betAbout("individualWinner|no:2", 1, undefined, ["Ace", "Bo", "Cade"]), { player: "Cade", pick: "on you not to win the trip" });
  assert.equal(betAbout("lowRoundToday@net:r1", 0, ["Cade", "Bo"])?.pick, "on you to shoot the low round");
  assert.equal(betAbout("roundBirdies:0:Cade:1.5", 0)?.pick, "on you to make over 1.5 birdies or better");
  assert.equal(betAbout("teamWinner", 0, ["Maroon", "Gold"]), null, "team bets aren't about one player");
});

test("Head To Head: on yourself = a challenge to the other player (any amount); (Tail retired 2026-12-21)", () => {
  assert.deepEqual(plannedBetPushes({ key: "headToHead:today:Cam:Cade:-1.5", outcome: 0, spend: 20, bettor: "Cam", ...plain }),
    { challenge: { to: "Cade", line: "Cam -1.5 today", pair: ["Cam", "Cade"], scope: "today" } });
  assert.deepEqual(plannedBetPushes({ key: "headToHead:trip:Ace:Cam:2.5", outcome: 1, spend: 50, bettor: "Cam", ...plain }).challenge?.line, "Cam -2.5 over the trip");
});

const base = { key: "roundScore:1:Pete:79.5", outcome: 0, bettor: "Cam", outcomes: ["Pete over 79.5", "Pete under 79.5"] };
test("Big Pick: 25% of starting coins AND 25% of the bettor's coins before the pick", () => {
  assert.ok(plannedBetPushes({ ...base, spend: 250, price: 0.5, payout: 500, coinsBefore: 1000 }).bigPick);
  assert.equal(plannedBetPushes({ ...base, spend: 249, price: 0.5, payout: 498, coinsBefore: 300 }).bigPick, undefined, "under 250");
  assert.equal(plannedBetPushes({ ...base, spend: 300, price: 0.5, payout: 600, coinsBefore: 4000 }).bigPick, undefined, "rich: needs 1,000");
  assert.deepEqual(plannedBetPushes({ ...base, spend: 1000, price: 0.5, payout: 2000, coinsBefore: 4000 }).bigPick, { skip: ["Pete"] });
});
test("Bold Pick: 50+ at 15% or less, beats Big", () => {
  const p = plannedBetPushes({ ...base, spend: 300, price: 0.08, payout: 3750, coinsBefore: 1000 });
  assert.deepEqual(p.boldPick, { payout: 3750, skip: ["Pete"] }, "not to the player it's against (he can't join it)"); assert.equal(p.bigPick, undefined);
  assert.deepEqual(plannedBetPushes({ ...base, outcome: 1, spend: 300, price: 0.08, payout: 3750, coinsBefore: 1000 }).boldPick, { payout: 3750, skip: [] }, "a pick on him: he can join");
  assert.equal(plannedBetPushes({ ...base, spend: 49, price: 0.08, payout: 612, coinsBefore: 1000 }).boldPick, undefined);
  assert.equal(plannedBetPushes({ ...base, spend: 100, price: 0.16, payout: 625, coinsBefore: 1000 }).boldPick, undefined);
});
test("Against: 50+ on a player's worse side, words for the summary", () => {
  assert.deepEqual(plannedBetPushes({ ...base, spend: 50, price: 0.4, payout: 125, coinsBefore: 1000 }).against, { to: "Pete", words: "to shoot over 79.5" });
  assert.equal(plannedBetPushes({ ...base, outcome: 1, spend: 50, price: 0.6, payout: 83, coinsBefore: 1000 }).against, undefined, "on him, not against");
  assert.deepEqual(plannedBetPushes({ key: "headToHead:today:Ace:Bo:0.5", outcome: 0, bettor: "Cam", spend: 60, price: 0.5, payout: 120, coinsBefore: 1000 }).against, { to: "Bo", words: "Ace to beat you" });
});
test("Underdog: 50+ on a player at 20% or less, not with a whale", () => {
  assert.equal(plannedBetPushes({ ...base, outcome: 1, spend: 100, price: 0.18, payout: 555, coinsBefore: 1000 }).underdog?.to, "Pete");
  assert.equal(plannedBetPushes({ ...base, outcome: 1, spend: 200, price: 0.18, payout: 1111, coinsBefore: 1000 }).underdog, undefined, "whale instead");
});
test("againstSummary: one pick names the bettor; several list up to 3 then +N more", () => {
  assert.deepEqual(againstSummary([{ bettor: "Cade", words: "to shoot over 78.5", coins: 150 }]), { title: "Cade bet against you", body: "150 coins on you to shoot over 78.5" });
  assert.equal(againstSummary(Array.from({ length: 5 }, (_, i) => ({ bettor: "X", words: `w${i}`, coins: 50 }))).body, "w0, w1, w2 +2 more");
  assert.equal(againstSummary(Array.from({ length: 5 }, () => ({ bettor: "X", words: "w", coins: 50 }))).title, "5 picks against you");
});
test("copycatOf: the first bettor once 3 others follow within the hour", () => {
  const t = 1_000_000;
  assert.deepEqual(copycatOf([{ profileId: "a", at: t }, { profileId: "b", at: t + 1 }, { profileId: "c", at: t + 2 }, { profileId: "d", at: t + 3 }], t + 3), { profileId: "a", at: t });
  assert.equal(copycatOf([{ profileId: "a", at: t }, { profileId: "b", at: t + 1 }, { profileId: "b", at: t + 2 }, { profileId: "c", at: t + 3 }], t + 3), null, "b twice counts once");
  assert.equal(copycatOf([{ profileId: "a", at: t }, { profileId: "b", at: t + 1 }, { profileId: "c", at: t + 2 }, { profileId: "d", at: t + 3_600_001 }], t + 3_600_001), null, "late");
  // Review fix: an old copied pick doesn't send days later when someone else bets on it.
  assert.equal(copycatOf([{ profileId: "a", at: t }, { profileId: "b", at: t + 1 }, { profileId: "c", at: t + 2 }, { profileId: "d", at: t + 3 }, { profileId: "e", at: t + 864_000_000 }], t + 864_000_000), null, "stale");
});

test("againstSummary: a No pick reads 'on you not to …' (review fix)", () => {
  const against = plannedBetPushes({ key: "individualWinner|no:2", outcome: 1, bettor: "Ace", spend: 150, baseOutcomes: ["Ace", "Bo", "Cade"], price: 0.5, payout: 300, coinsBefore: 100_000 }).against;
  assert.deepEqual(against, { to: "Cade", words: "not to win the trip" });
  assert.equal(againstSummary([{ bettor: "Ace", words: against!.words, coins: 150 }]).body, "150 coins on you not to win the trip");
});
