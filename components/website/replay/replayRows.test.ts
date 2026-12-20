import assert from "node:assert/strict";
import test from "node:test";
import { at, holeOf, PIN, TEE } from "@/lib/platform/golfGps/shots/fixtures";
import { scoreText, shotRows } from "./replayRows";

test("each shot reads as club, yards, what it finished on, apex and shape", () => {
  const hole = holeOf([
    { end: at(250, 0), lie: "fairway", club: "Driver", apexFeet: 92, curve: -0.4 },
    { end: at(200, 30), lie: "water", penalty: 1, drop: at(205, 10), dropLie: "rough" },
    { end: at(345, 0), lie: "green" },
    { end: PIN, lie: "green", holed: true },
  ]);
  const rows = shotRows(hole);
  assert.deepEqual(rows[0], { index: 0, club: "Driver", yards: "250 yds", finish: "Fairway", apex: "92 ft", shape: "Starts left", penalty: null, lost: false });
  assert.equal(rows[1].finish, "Water");
  assert.equal(rows[1].penalty, "+1");
  assert.equal(rows[1].club, "No club");
  assert.match(rows[1].apex, /^\d+ ft$/); // no details saved: a guessed height
  assert.equal(rows[1].shape, "Straight");
  assert.equal(rows[2].yards, "140 yds"); // from the drop spot, not the water
  assert.equal(rows[3].finish, "Holed");
  assert.equal(rows[3].apex, "Rolled");
  assert.equal(scoreText({ ...hole, ending: "holed" }), "Score 5");
});

test("a lost ball is listed but has no spot; a picked-up hole shows the typed score", () => {
  const hole = { ...holeOf([{ end: null, lie: null, penalty: 1, replay: true }, { end: at(240, 0), lie: "rough" }]), ending: "picked_up" as const, typedStrokes: 7 };
  const rows = shotRows(hole);
  assert.deepEqual(rows[0], { index: 0, club: "No club", yards: "", finish: "Lost ball", apex: "", shape: "", penalty: "+1", lost: true });
  assert.equal(rows[1].yards, "240 yds"); // replayed from the tee
  assert.equal(rows[1].finish, "Rough");
  assert.equal(scoreText(hole), "Score 7");
  assert.ok(TEE);
});
