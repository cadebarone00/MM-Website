import { test } from "node:test";
import assert from "node:assert/strict";
import { playIdFromSavedKey, playSavedKeys } from "./roundPostKeys.ts";
const player = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const round = "33333333-3333-4333-8333-333333333333";
test("saved Play source keys resolve to the original live discussion for the correct player", () => {
 assert.equal(playIdFromSavedKey(`personal:${player}:${round}`, player), round);
 assert.equal(playIdFromSavedKey(`personal:${round}`, player), round);
 assert.equal(playIdFromSavedKey(`personal:${other}:${round}`, player), null);
 assert.equal(playIdFromSavedKey(`personal:${player}:2026-12-10T00:00:00Z`, player), null);
 assert.deepEqual(playSavedKeys(player, round), [`personal:${player}:${round}`, `personal:${round}`]);
});
