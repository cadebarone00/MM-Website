import assert from "node:assert/strict";
import test from "node:test";
import { savedTripGamesFromJson, tripGameActionFromBody, tripGameFromSaved } from "./tripGamesRows.ts";

const A = "11111111-1111-4111-8111-111111111111", B = "22222222-2222-4222-8222-222222222222", G = "33333333-3333-4333-8333-333333333333";

test("saved games are read safely and become the Games tab's games (picks by hole, players by name)", () => {
  const rows = savedTripGamesFromJson([
    { id: G, roundNumber: 2, gameType: "wolf", net: true, birdiesDouble: false, teams: null, started: true, mine: false,
      players: [{ profileId: A, displayName: "Cam" }, { profileId: B, displayName: "Cade" }], picks: { "1": { wolfPartner: 1 }, "40": {} }, pars: null },
    { id: "x", roundNumber: 1, gameType: "poker", players: [] },
  ]);
  assert.equal(rows?.length, 1, "unknown game dropped");
  const game = tripGameFromSaved(rows![0]);
  assert.deepEqual(game.players, ["Cam", "Cade"]);
  assert.deepEqual(game.inputs[0], { wolfPartner: 1 });
  assert.equal(game.inputs.length, 18);
  assert.equal(game.mine, false);
  assert.equal(savedTripGamesFromJson({}), null);
});

test("requests are checked before reaching the database", () => {
  assert.equal(tripGameActionFromBody({ action: "create", round: 1, requestId: G, game: { gameType: "skins", players: [A, B] } }).ok, true);
  assert.equal(tripGameActionFromBody({ action: "create", round: 1, requestId: G, game: { gameType: "skins", players: ["not-an-id", B] } }).ok, false);
  assert.equal(tripGameActionFromBody({ action: "create", round: 1, requestId: G, game: { gameType: "skins", players: [A] } }).ok, false);
  assert.equal(tripGameActionFromBody({ action: "pick", gameId: G, hole: 19, pick: {} }).ok, false);
  assert.equal(tripGameActionFromBody({ action: "pick", gameId: G, hole: 3, pick: null }).ok, true);
  assert.equal(tripGameActionFromBody({ action: "update", gameId: G, patch: { teams: [0, 1, 2] } }).ok, false);
  assert.equal(tripGameActionFromBody({ action: "delete", gameId: "nope" }).ok, false);
});

test("trip games keep Play's whole setup (owner 2026-12-02): config read safely, sent with create / Edit", async () => {
  const { gameConfigFromJson } = await import("./tripGamesRows.ts");
  assert.deepEqual(gameConfigFromJson({ stake: 5, vegasTeams: "hole", sixesPairs: [2, 1, 3], nassauStakes: [5, 5, "x"], wolfLast: "bad", evil: true, allowance: 500 }),
    { stake: 5, vegasTeams: "hole", sixesPairs: [2, 1, 3] });
  assert.equal(gameConfigFromJson(null), null);
  const [row] = savedTripGamesFromJson([{ id: G, roundNumber: 1, gameType: "skins", net: false, birdiesDouble: false, teams: null, started: true, mine: true,
    players: [{ profileId: A, displayName: "Cam" }, { profileId: B, displayName: "Cade" }], picks: {}, pars: null, config: { stake: 10, carryovers: false } }])!;
  assert.deepEqual(tripGameFromSaved(row).config, { stake: 10, carryovers: false, id: "skins", net: false, birdiesDouble: false });
  const [old] = savedTripGamesFromJson([{ id: G, roundNumber: 1, gameType: "snake", net: false, birdiesDouble: false, teams: null, started: true, mine: true,
    players: [{ profileId: A, displayName: "Cam" }, { profileId: B, displayName: "Cade" }], picks: {}, pars: null }])!;
  assert.equal(tripGameFromSaved(old).config.snakeTrack, "stats", "older Snake games still count 3-putts from putts");
  const create = tripGameActionFromBody({ action: "create", round: 1, requestId: G, game: { gameType: "wolf", net: true, players: [A, B, A.replace("1111-4", "1112-4"), B.replace("2222-4", "2223-4")], config: { stake: 2, wolfLast: "losing", net: true } } });
  assert.ok(create.ok && create.value.action === "create" && create.value.game.config?.stake === 2 && create.value.game.config.wolfLast === "losing" && create.value.game.config.net === true);
  const edit = tripGameActionFromBody({ action: "update", gameId: G, patch: { config: { stake: 3 }, players: [B, A] } });
  assert.ok(edit.ok && edit.value.action === "update" && edit.value.patch.config?.stake === 3 && edit.value.patch.players?.join() === [B, A].join());
  assert.equal(tripGameActionFromBody({ action: "update", gameId: G, patch: { config: "nope" } }).ok, false);
});

test("saved config keeps checked side games and drops bad ones", async () => {
  const { gameConfigFromJson } = await import("./tripGamesRows");
  assert.deepEqual(gameConfigFromJson({ sideGames: { greenies: { value: 5 }, longestDrive: { value: 10, holes: [] }, closestPin: { value: -1, holes: [3] } } })?.sideGames,
    { greenies: { value: 5 }, longestDrive: { value: 10, holes: [] } });
  assert.equal(gameConfigFromJson({ sideGames: { closestPin: { value: 2, holes: [19] } } })?.sideGames, undefined);
});
