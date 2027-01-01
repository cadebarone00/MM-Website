import { test } from "node:test";
import assert from "node:assert/strict";
import { boardContext, closeMatch, miniBoard, nextShots, passedShots, spoils, visibleShots, type SavedShotHole } from "./liveShots.ts";
import { PIN, TEE, at } from "./golfGps/shots/fixtures.ts";
import type { Shot } from "./golfGps/shots/model.ts";

const drive: Shot = { end: at(200, 0), lie: "fairway", club: "Driver" }, approach: Shot = { end: at(345, 0), lie: "green" }, putt: Shot = { end: PIN, lie: "green", holed: true };
const pars = Array(18).fill(4) as number[];
const saved = (profileId: string, ages: number[], shots = [drive, approach, putt], extra = {}): SavedShotHole => ({ profileId, ages, hole: { hole: 1, tee: TEE, pin: PIN, shots, ending: null, ...extra } });
const who = (id: string) => (id === "gone" ? null : { player: `p-${id}`, name: id });
const none = () => ({ place: null, matchMargin: null });

test("a shot waits 30 seconds, and nothing after a waiting shot shows", () => {
  const live = visibleShots([saved("a", [90, 29, 40])], "pete-dye", pars, who);
  assert.equal(live.holes[0].shots.length, 1);
  assert.equal(live.holding, true, "the putt that ends the hole is still waiting");
  assert.equal(visibleShots([saved("a", [90, 60, 30])], "pete-dye", pars, who).holding, false);
});
test("old shots are skipped, except the one that made birdie; typed-over holes and people not on the trip never show", () => {
  assert.deepEqual(visibleShots([saved("a", [900, 800, 700])], "x", pars, who).holes[0].fresh, [2], "3 on a par 4");
  assert.equal(visibleShots([saved("a", [900, 800, 700])], "x", Array(18).fill(3), who).holes.length, 0, "a par is not kept");
  assert.equal(visibleShots([saved("a", [60, 60, 60], undefined, { manual: true }), saved("gone", [60, 60, 60])], "x", pars, who).holes.length, 0);
});
test("nothing private leaves: no real ids, no times, only known shot fields", () => {
  const live = visibleShots([saved("secret-id", [77, 66], [{ ...drive, extra: "x" } as Shot, approach])], "x", pars, () => ({ player: "p1", name: "Cam" }));
  assert.ok(!JSON.stringify(live).includes("secret-id"));
  assert.deepEqual(Object.keys(live.holes[0]).sort(), ["fresh", "hole", "name", "order", "par", "pin", "player", "shots", "tee"]);
  assert.deepEqual(Object.keys(live.holes[0].shots[0]).sort(), ["club", "end", "lie"]);
});
test("biggest moments first, a whole hole at once plays whole, played shots don't repeat", () => {
  const live = visibleShots([saved("new", [31], [drive]), saved("birdie", [300, 200, 100])], "x", pars, who);
  const first = nextShots(live, new Set(), none);
  assert.deepEqual(first.map((p) => p.key), ["p-birdie:1:0", "p-birdie:1:1", "p-birdie:1:2"]);
  assert.equal(spoils(live, new Set()), true);
  const played = new Set(passedShots(live, first));
  assert.equal(spoils(live, played), false);
  assert.deepEqual(nextShots(live, played, none).map((p) => p.key), ["p-new:1:0"]);
  assert.deepEqual(nextShots(live, new Set([...played, "p-new:1:0"]), none), []);
});
test("a close match beats a newer shot", () => {
  const live = visibleShots([saved("newer", [31], [drive]), saved("close", [90], [drive])], "x", pars, who);
  assert.equal(nextShots(live, new Set(), (p) => ({ place: null, matchMargin: p === "p-close" ? 0 : 5 }), 1)[0].at.name, "close");
});

const tv = (names: string[]) => ({ eventName: "T", roundLabel: "Round 1", phase: "live" as const, place: null,
  individual: names.map((name, i) => ({ position: `${i === 1 ? "T" : ""}${i + 1}`, name, total: i, today: i, thru: "9" })),
  match: { teams: [{ name: "A", color: "#000", points: 0 }, { name: "B", color: "#fff", points: 0 }] as [{ name: string; color: string; points: number }, { name: string; color: string; points: number }], toWin: null,
    matches: [{ number: 1, left: "N0 / N1", right: "N2 / N3", middle: "Thru 9", score: "1 UP", leader: "left" as const }, { number: 2, left: "N4", right: "N5", middle: "F", score: "3&2", leader: "left" as const }] } });

test("the board gives a player's place and how close their match is", () => {
  const board = tv(Array.from({ length: 12 }, (_, i) => `N${i}`));
  assert.deepEqual(boardContext(board, "N1"), { place: 2, matchMargin: 1 });
  assert.deepEqual(boardContext(board, "N4"), { place: 5, matchMargin: null }, "a finished match isn't close any more");
  assert.deepEqual(boardContext(null, "N1"), { place: null, matchMargin: null });
});

test("the small leaderboard is the top 8, with the hitter last when they're lower down", () => {
  const board = tv(Array.from({ length: 12 }, (_, i) => `N${i}`));
  assert.deepEqual(miniBoard(board, "N3").map((r) => r.name), ["N0", "N1", "N2", "N3", "N4", "N5", "N6", "N7"]);
  assert.deepEqual(miniBoard(board, "N11").map((r) => r.name), ["N0", "N1", "N2", "N3", "N4", "N5", "N6", "N11"]);
});

test("a close match shows its scoreboard; a finished, one-sided or unstarted one doesn't", () => {
  const board = tv(["N0"]), first = board.match.matches[0];
  const withScore = (score: string, middle = "Thru 9") => ({ ...board, match: { ...board.match, matches: [{ ...first, score, middle }] } });
  assert.equal(closeMatch(board, "N3")?.number, 1, "1 up, for either side");
  assert.equal(closeMatch(withScore("AS"), "N0")?.number, 1);
  assert.equal(closeMatch(withScore("2 UP"), "N0"), null);
  assert.equal(closeMatch(withScore("", "8:40"), "N0"), null);
  assert.equal(closeMatch(board, "N4"), null, "over");
  assert.equal(closeMatch(board, "Nobody"), null);
});
