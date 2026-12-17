import assert from "node:assert/strict";
import { test } from "node:test";
import { firstName, hexColor, isFullStory, matchWinner, scoreWinner, stickerBackground, type StickerData, type StickerTeam } from "./storySticker.ts";

test("hexColor makes Instagram's #RRGGBB", () => {
  assert.equal(hexColor("#7a1f2b", "#000000"), "#7A1F2B");
  assert.equal(hexColor("abc", "#000000"), "#AABBCC");
  assert.equal(hexColor("#dcc495A6", "#000000"), "#DCC495");
  assert.equal(hexColor("rgba(1,2,3,0.5)", "#123456"), "#123456");
  assert.equal(hexColor(null, "#123456"), "#123456");
  assert.equal(hexColor("", "#123456"), "#123456");
});

test("stickerBackground: team colors for matches, the page color for rounds", () => {
  const teams: [StickerTeam, StickerTeam] = [{ name: "A", color: "#dcc495", base: "#7a1f2b" }, { name: "B", color: "#e89a9a", base: "#f3ece0" }];
  const match: StickerData = { kind: "match", eyebrow: "MATCH 1", course: null, teams, players: [["A1"], ["B1"]], result: "4&2", winner: 0 };
  assert.deepEqual(stickerBackground(match, "#123c2d"), ["#7A1F2B", "#F3ECE0"]);
  const round: StickerData = { kind: "round", eyebrow: null, course: "Pebble", date: "Sat, Nov 28", format: null, total: 72, toPar: "E", match: null, holes: [] };
  assert.deepEqual(stickerBackground(round, "#123c2d"), ["#123C2D", "#123C2D"]);
  const badTeams: StickerData = { ...match, teams: [{ name: "A", color: "#dcc495", base: "gold" }, teams[1]] };
  assert.deepEqual(stickerBackground(badTeams, "#123c2d"), ["#123C2D", "#F3ECE0"]);
});

test("matchWinner: halved and no leader = nobody", () => {
  assert.equal(matchWinner("left", "4&2"), 0);
  assert.equal(matchWinner("right", "1 UP"), 1);
  assert.equal(matchWinner(null, "AS"), null);
  assert.equal(matchWinner("left", "AS"), null);
});

test("scoreWinner reads half points and ties", () => {
  assert.deepEqual(scoreWinner(["12½", "9½"]), 0);
  assert.deepEqual(scoreWinner(["8", "10.5"]), 1);
  assert.deepEqual(scoreWinner(["10", "10"]), null);
  assert.deepEqual(scoreWinner(["—", "3"]), null);
});

test("firstName", () => {
  assert.equal(firstName("Cade Barone"), "Cade");
  assert.equal(firstName("  Cam  "), "Cam");
});

test("rounds are a full story, matches and standings are stickers", () => {
  const teams: [StickerTeam, StickerTeam] = [{ name: "A", color: "#dcc495", base: "#7a1f2b" }, { name: "B", color: "#e89a9a", base: "#f3ece0" }];
  assert.equal(isFullStory({ kind: "round", eyebrow: null, course: "C", date: "", format: null, total: 70, toPar: "-2", match: null, holes: [] }), true);
  assert.equal(isFullStory({ kind: "standings", eyebrow: "E", teams, scores: ["1", "0"], winner: 0 }), false);
});
