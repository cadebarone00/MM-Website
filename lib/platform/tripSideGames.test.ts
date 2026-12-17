import assert from "node:assert/strict";
import test from "node:test";
import { sideDistancesFromJson, sideGamesOn, sideHoles, sideSaveFromBody, sideTally, sideWinners, type SideDistance } from "./tripSideGames";

const d = (round: number, hole: number, kind: "drive" | "pin", name: string, distance: number): SideDistance => ({ round, hole, kind, profileId: `id-${name}`, name, distance });

test("holes: par 5s for the drive, par 3s for the pin; settings say which are on", () => {
  const par = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
  assert.deepEqual(sideHoles("drive", par), [2, 8, 13, 18]);
  assert.deepEqual(sideHoles("pin", par), [3, 7, 12, 16]);
  assert.deepEqual(sideGamesOn({ longestDriveOn: true }), ["drive"]);
  assert.deepEqual(sideGamesOn({ longestDriveOn: true, closestPinOn: true }), ["drive", "pin"]);
  assert.deepEqual(sideGamesOn(null), []);
});

test("longest drive wins the drive, shortest wins the pin, a tie shares, tally counts both", () => {
  const all = [d(1, 2, "drive", "Cam", 280), d(1, 2, "drive", "Drew", 301), d(1, 3, "pin", "Cam", 12), d(1, 3, "pin", "Drew", 4.5),
    d(1, 7, "pin", "Cam", 8), d(1, 7, "pin", "Drew", 8), d(2, 2, "drive", "Cam", 310)];
  assert.deepEqual(sideWinners(all, 1, 2, "drive").map((w) => w.name), ["Drew"]);
  assert.deepEqual(sideWinners(all, 1, 3, "pin").map((w) => w.name), ["Drew"]);
  assert.deepEqual(sideWinners(all, 1, 7, "pin").map((w) => w.name), ["Cam", "Drew"]);
  assert.deepEqual(sideWinners(all, 1, 16, "pin"), []);
  assert.deepEqual(sideTally(all, "pin").map((t) => [t.name, t.wins]), [["Drew", 2], ["Cam", 1]]);
  assert.deepEqual(sideTally(all, "drive").map((t) => [t.name, t.wins]), [["Cam", 1], ["Drew", 1]]);
});

test("server list and save requests are checked", () => {
  assert.deepEqual(sideDistancesFromJson([{ round: 1, hole: 3, kind: "pin", profileId: "p", name: "Cam", distance: "4.5" }]), [{ round: 1, hole: 3, kind: "pin", profileId: "p", name: "Cam", distance: 4.5 }]);
  assert.equal(sideDistancesFromJson([{ round: 1, hole: 3, kind: "nope", profileId: "p", distance: 1 }]), null);
  const id = "11111111-2222-3333-4444-555555555555";
  assert.deepEqual(sideSaveFromBody({ round: 1, hole: 3, kind: "pin", playerId: id, distance: 4.56 }), { ok: true, value: { round: 1, hole: 3, kind: "pin", playerId: id, distance: 4.6 } });
  assert.equal(sideSaveFromBody({ round: 1, hole: 3, kind: "pin", playerId: id, distance: null }).ok, true);
  assert.equal(sideSaveFromBody({ round: 1, hole: 19, kind: "pin", playerId: id, distance: 4 }).ok, false);
  assert.equal(sideSaveFromBody({ round: 1, hole: 3, kind: "pin", playerId: id, distance: 0 }).ok, false);
  assert.equal(sideSaveFromBody({ round: 1, hole: 3, kind: "pin", playerId: "x", distance: 4 }).ok, false);
});

test("per round: a round's own switch wins; rounds not saved since follow the old trip-wide setting", () => {
  const values = { longestDriveOn: true, driveRounds: { a: false }, pinRounds: { b: true } };
  assert.deepEqual(sideGamesOn(values, "a"), []);
  assert.deepEqual(sideGamesOn(values, "b"), ["drive", "pin"]);
  assert.deepEqual(sideGamesOn(values, "c"), ["drive"]);
  assert.deepEqual(sideGamesOn({ pinRounds: { b: true } }), ["pin"]);
  assert.deepEqual(sideGamesOn({ pinRounds: { b: false } }), []);
});
