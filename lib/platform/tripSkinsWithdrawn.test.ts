import assert from "node:assert/strict";
import test from "node:test";
import { skinsCount, skinsWithoutWithdrawn } from "./tripSkins";

/**
 * Skins after a withdrawal (owner 2026-12-31). Found by the full-trip rehearsal: once a player withdrew, nobody could
 * win a skin for the rest of the trip, because a hole only counts once everyone in the game has a score.
 */
const row = (name: string, holes: (number | null)[]) => ({ golfer: { name }, holes: [...holes, ...Array(18 - holes.length).fill(null)] });
const board = (round: number, rows: ReturnType<typeof row>[], skins: unknown) => ({ round, leaderboard: rows, skins }) as never;
const everyone = ["Ace", "Bo", "Cy"];
const allRounds = [{ round: 1, players: null }, { round: 2, players: null }, { round: 3, players: null }];

test("before the fix: a player with no scores stops every skin (what the rehearsal saw)", () => {
  const rows = [row("Ace", [3, 4]), row("Bo", [4, 4]), row("Cy", [])];
  assert.deepEqual([...skinsCount(board(3, rows, allRounds))!], [["Ace", 0], ["Bo", 0], ["Cy", 0]]);
});

test("a withdrawn player is out of the skins game in the rounds after the one they withdrew in", () => {
  const skins = skinsWithoutWithdrawn(allRounds, [{ name: "Cy", round: 2 }], everyone);
  assert.deepEqual(skins.map((s) => [s.round, s.players, s.left ?? null]), [[1, null, null], [2, null, ["Cy"]], [3, ["Ace", "Bo"], null]]);
  // Round 3: Cy has no scores and is not waited for. Ace is alone at the low score on hole 1; hole 2 is tied.
  const rows = [row("Ace", [3, 4]), row("Bo", [4, 4]), row("Cy", [])];
  assert.deepEqual([...skinsCount(board(3, rows, skins))!], [["Ace", 1], ["Bo", 0]]);
});

test("in the round they withdrew in: they count on the holes they played, and are not waited for after that", () => {
  const skins = skinsWithoutWithdrawn(allRounds, [{ name: "Cy", round: 2 }], everyone);
  // Cy played holes 1 and 2, then withdrew. Hole 1: Cy alone at 2. Hole 2: Ace and Cy tie at 3. Hole 3: Bo alone at 3.
  const rows = [row("Ace", [4, 3, 5]), row("Bo", [5, 4, 3]), row("Cy", [2, 3])];
  assert.deepEqual([...skinsCount(board(2, rows, skins))!], [["Ace", 0], ["Bo", 1], ["Cy", 1]]);
  // A hole a player who is still in has not played yet is still waited for.
  const waiting = [row("Ace", [4, 3, 5]), row("Bo", [5, 4]), row("Cy", [2, 3])];
  assert.deepEqual([...skinsCount(board(2, waiting, skins))!], [["Ace", 0], ["Bo", 0], ["Cy", 1]]);
});

test("the organizer's own list of skins players is kept, minus anyone who withdrew; nothing changes with no withdrawals", () => {
  const picked = [{ round: 3, players: ["Ace", "Cy"] }];
  assert.deepEqual(skinsWithoutWithdrawn(picked, [{ name: "Cy", round: 1 }], everyone)[0].players, ["Ace"]);
  assert.equal(skinsWithoutWithdrawn(allRounds, undefined, everyone), allRounds);
  assert.equal(skinsWithoutWithdrawn(allRounds, [], everyone), allRounds);
});
