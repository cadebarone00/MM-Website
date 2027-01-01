import assert from "node:assert/strict";
import { test } from "node:test";
import { handleShotMapGet, parseRoundKey, shotMap, WATCH_WAIT_MS, type ShotMapDeps } from "./shotMapApi.ts";

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const ME = id(1), PAL = id(2), TRIP = id(3), ROUND = id(4), MATE = id(5);
const tee = { lat: 33.75, lng: -116.42 }, pin = { lat: 33.753, lng: -116.42 };
const holed = (hole: number, more: object = {}) => ({ hole, tee, pin, ending: "holed", shots: [{ end: { lat: 33.752, lng: -116.42 }, lie: "fairway", club: "Driver" }, { end: pin, lie: "green", holed: true }], ...more });
const row = (hole: number, shots: unknown, updatedAt = "2026-12-31T10:00:00Z") => ({ hole, shots, updatedAt });
const deps = (over: Partial<ShotMapDeps> = {}): ShotMapDeps => ({
  viewerId: async () => PAL, onTrip: async () => false, mayWatch: async () => false,
  round: async (key) => ({ scope: key.kind, roundId: ROUND, folder: "pete-dye" }), rows: async () => [row(1, holed(1))],
  players: async () => [{ id: PAL, name: "Pal", group: false }, { id: ME, name: "Me", group: true }, { id: MATE, name: "Mate", group: true }], ...over });
const holesOf = (reply: { body: unknown }) => (reply.body as { data: { holes: { hole: number }[] } | null }).data?.holes.map((h) => h.hole) ?? null;

test("who sees shots = who may open the scorecard", async () => {
  const trip = `trip:${TRIP}:2`, play = `play:${ROUND}`;
  assert.deepEqual(holesOf(await handleShotMapGet(deps({ viewerId: async () => ME }), ME, play)), [1], "my own");
  assert.equal(holesOf(await handleShotMapGet(deps(), ME, play)), null, "a stranger, or a Private round");
  assert.deepEqual(holesOf(await handleShotMapGet(deps({ mayWatch: async () => true }), ME, play)), [1], "a friend");
  assert.deepEqual(holesOf(await handleShotMapGet(deps({ onTrip: async () => true }), ME, trip)), [1], "someone on the trip");
  assert.equal(holesOf(await handleShotMapGet(deps({ onTrip: async () => true }), ME, play)), null, "being on a trip opens no Play round");
  assert.equal((await handleShotMapGet(deps({ viewerId: async () => null }), ME, play)).status, 401);
});

test("everyone on the round: the player first, then their group; only cards I may open; no ids", async () => {
  const names = async (over: Partial<ShotMapDeps>, key: string) => ((await handleShotMapGet(deps(over), ME, key, true)).body as { data: { trip: boolean; players: { name: string; group: boolean }[] } | null }).data;
  const trip = await names({ onTrip: async () => true }, `trip:${TRIP}:2`);
  assert.deepEqual([trip?.trip, trip?.players.map((p) => [p.name, p.group])], [true, [["Me", true], ["Mate", true], ["Pal", false]]]);
  assert.ok(![ME, MATE, PAL].some((i) => JSON.stringify(trip).includes(i)));
  const read: string[] = [];
  const play = await names({ viewerId: async () => ME, mayWatch: async (_v, who) => who === PAL, rows: async (_r, who) => { read.push(who); return [row(1, holed(1))]; } }, `play:${ROUND}`);
  assert.deepEqual(play?.players.map((p) => p.name), ["Me", "Pal"], "Mate's round is Private");
  assert.ok(!read.includes(MATE));
  assert.equal(await names({}, `play:${ROUND}`), null, "not mine to see: nobody");
});

test("someone not allowed never causes the shots to be read", async () => {
  await handleShotMapGet(deps({ rows: async () => { throw new Error("read"); } }), ME, `play:${ROUND}`);
  assert.equal((await handleShotMapGet(deps({ viewerId: async () => ME, rows: async () => { throw new Error("down"); } }), ME, `play:${ROUND}`)).status, 500);
});

test("no 3D course, an odd key or an odd player: nothing", async () => {
  const mine = { viewerId: async () => ME };
  assert.equal(holesOf(await handleShotMapGet(deps({ ...mine, round: async () => ({ scope: "play", roundId: ROUND, folder: null }) }), ME, `play:${ROUND}`)), null);
  for (const key of ["", "saved:1", `league:${ROUND}`, `play:${ROUND}x`]) assert.equal(holesOf(await handleShotMapGet(deps(mine), ME, key)), null, key);
  assert.deepEqual(parseRoundKey(`trip:${TRIP}:12`), { kind: "trip", id: TRIP, round: 12 });
});

test("only finished holes, in order, without anything extra; a typed-over score is marked", () => {
  const map = shotMap("pete-dye", [row(5, holed(5, { manual: true })), row(2, holed(2)), row(3, holed(3, { ending: null })), row(4, "junk"), row(6, holed(7))]);
  assert.deepEqual(map.holes.map((h) => [h.hole, h.edited ?? false]), [[2, false], [5, true]]);
  assert.deepEqual(Object.keys(map.holes[0]).sort(), ["ending", "hole", "pin", "shots", "tee"]);
});

test("Balata Live gets a hole only after the TV is done keeping it back", () => {
  const now = Date.parse("2026-12-31T10:10:00Z"), ago = (ms: number) => new Date(now - ms).toISOString();
  const map = shotMap("pete-dye", [row(1, holed(1), ago(WATCH_WAIT_MS + 1000)), row(2, holed(2), ago(WATCH_WAIT_MS - 1000)), row(3, holed(3), "?")], now - WATCH_WAIT_MS);
  assert.deepEqual(map.holes.map((h) => h.hole), [1]);
});
