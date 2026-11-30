import { test } from "node:test";
import assert from "node:assert/strict";
import { roundGameView, type BoardPerson } from "./roundBoard.ts";
import type { PersonalRoundSetup } from "./personalRound.ts";

test("a Next hole game change: earlier holes keep the old game's $, later holes use the new game", () => {
  const par = Array(18).fill(4);
  const setup = { holes: "18", course: { par, tees: [] }, tee: null,
    game: { id: "skins", net: false, birdiesDouble: false, stake: 10 },
    gameSegments: [{ game: { id: "skins", net: false, birdiesDouble: false, stake: 1 }, from: 0, to: 2 }] } as unknown as PersonalRoundSetup;
  // A wins hole 1 ($1 skins), B wins hole 3 ($10 skins). Two players.
  const a = [3, 4, 4, ...Array(15).fill(null)], b = [4, 4, 3, ...Array(15).fill(null)];
  const people: BoardPerson[] = [{ key: "a", name: "A", handicap: null, strokes: a }, { key: "b", name: "B", handicap: null, strokes: b }];
  const view = roundGameView(setup, people, []);
  assert.equal(view.holeMoney?.[0][0], 1, "hole 1 at the old $1");
  assert.equal(view.holeMoney?.[1][2], 10, "hole 3 at the new $10");
  assert.deepEqual(view.extraMoney, [1, -1], "the old game's $ adds in");
});

test("team board: one row per team with its low score; team formats have no individual board", () => {
  const par = Array(18).fill(4);
  const people: BoardPerson[] = ["Cam", "Jake", "Sam", "Rob"].map((name, i) => ({ key: name, name, handicap: null, strokes: [3 + (i % 2), ...Array(17).fill(null)] }));
  const scramble = { holes: "18", course: { par, tees: [] }, tee: null, game: { id: "scramble", net: false, birdiesDouble: false, teams: [0, 0, 1, 1], teamNames: ["Maroon", ""] } } as unknown as PersonalRoundSetup;
  const view = roundGameView(scramble, people, []);
  assert.equal(view.teamOnly, true);
  assert.deepEqual(view.teamRows?.map((r) => [r.name, r.strokes[0]]), [["Maroon", 3], ["Sam & Rob", 3]]);
  const bestball = { ...scramble, game: { ...scramble.game!, id: "bestball" } } as PersonalRoundSetup;
  assert.equal(roundGameView(bestball, people, []).teamOnly, false, "best ball keeps an individual board too");
});

test("round money by player: game $ for players, guests left out", async () => {
  const { roundMoneyByPlayer } = await import("./roundBoard.ts");
  const par = Array(18).fill(4);
  const strokes = (who: string, first: number) => [{ profileId: who, hole: 1, strokes: first }];
  const round = {
    host: "cam", setup: { holes: "18", course: { par, tees: [] }, tee: null, game: { id: "skins", net: false, birdiesDouble: false, stake: 5 }, guests: [{ id: "g0", name: "Rob", handicap: null }] },
    players: [{ profileId: "cam", name: "Cam L", position: 0, status: "joined" }, { profileId: "jake", name: "Jake", position: 1, status: "joined" }],
    holes: [...strokes("cam", 3), ...strokes("jake", 4)], guestHoles: [{ guestId: "g0", hole: 1, strokes: 4 }], picks: [],
  } as unknown as Parameters<typeof roundMoneyByPlayer>[0];
  const out = roundMoneyByPlayer(round);
  assert.equal(out?.game, "Skins");
  assert.deepEqual(out?.money, [{ profileId: "cam", money: 10 }, { profileId: "jake", money: -5 }]);
  const free = { ...round, setup: { ...round.setup, game: { id: "skins", net: false, birdiesDouble: false } } } as typeof round;
  assert.equal(roundMoneyByPlayer(free), null, "no money, nothing saved");
});
