import { test } from "node:test";
import assert from "node:assert/strict";
import { joinPlayersFromJson, sortJoinPlayers } from "./joinPlayers.ts";

test("Who's in: organizer first, then A to Z", () => {
  const list = sortJoinPlayers([
    { id: "1", name: "Will", photo: null, organizer: false, username: null },
    { id: "2", name: "Cam", photo: null, organizer: true, username: null },
    { id: "3", name: "Ben", photo: null, organizer: false, username: null },
  ]);
  assert.deepEqual(list.map((p) => p.name), ["Cam", "Ben", "Will"]);
});

test("Who's in reads only proper players; an old server (no list) = empty", () => {
  assert.deepEqual(joinPlayersFromJson(undefined), []);
  assert.deepEqual(joinPlayersFromJson({}), []);
  assert.deepEqual(joinPlayersFromJson([null, { id: "", name: "X" }, { id: "a", name: "  " }, { id: "b", name: " Cam ", photo: "", organizer: "yes" }, { id: "c", name: "Ben", photo: "https://x/y.jpg", organizer: true, username: "ben" }]), [
    { id: "b", name: "Cam", photo: null, organizer: false, username: null },
    { id: "c", name: "Ben", photo: "https://x/y.jpg", organizer: true, username: "ben" },
  ]);
});
