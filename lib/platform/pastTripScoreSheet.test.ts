import { test } from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { emptyDraft, type TripDraft } from "./pastTripModel.ts";
import { readPastedScores, scoreTemplateHtml, scoreTemplateText, sheetRounds, templateGrid } from "./pastTripScoreRounds.ts";
import { readScoreSheet, scoreTemplate } from "./pastTripScoreSheet.ts";

function draft(): TripDraft {
  const d = emptyDraft();
  d.remember = "holes"; // stats rows only show when hole by hole was remembered (owner 2026-12-12)
  Object.assign(d, { kind: "individual", name: "Trip", place: "NC", startDate: "2025-06-06", endDate: "2025-06-07", method: "Lowest gross total" });
  d.players = [{ id: "a", name: "Ann", handicap: null, team: null }, { id: "b", name: "Ben", handicap: null, team: null }];
  d.rounds = [
    { number: 1, date: null, course: "Pinehurst The Cradle", format: "Stroke Play", par: 27, holes: 9, holePars: [...Array(9).fill(3), ...Array(9).fill(null)] },
    { number: 2, date: null, course: "No. 2", format: "Stroke Play", par: 72, holePars: Array(18).fill(4), stats: false },
  ];
  return d;
}

test("template grid (owner 2026-12-09): rounds side by side; each player's stats right under their scores", () => {
  const grid = templateGrid(sheetRounds(draft()));
  assert.equal(grid[0][0], "Individual Scores");
  assert.equal(grid[1][2], "Round 1 - Stroke Play at Pinehurst The Cradle");
  assert.equal(grid[1][13], "Round 2 - Stroke Play at No. 2", "round 2 starts after round 1's 9 holes, Total and a gap");
  assert.deepEqual([grid[2][0], grid[2][2], grid[2][11], grid[2][13]], ["Hole", 1, "Tot", 1]);
  assert.deepEqual([grid[3][0], grid[3][2], grid[3][11]], ["Par", 3, 27]);
  assert.deepEqual(grid.slice(4).map((r) => r[0]), ["", "Ann", "Putts", "Fairways (Y/N)", "Greens (Y/N)", "", "Ben", "Putts", "Fairways (Y/N)", "Greens (Y/N)"]);
});

test("copy and paste: filled in and copied back, scores and stats land on the right rounds", () => {
  const rounds = sheetRounds(draft());
  const grid = scoreTemplateText(rounds).split("\n").map((l) => l.split("\t"));
  const fill = (row: number, from: number, values: string[]) => values.forEach((v, k) => { grid[row][from + k] = v; });
  fill(5, 2, Array(9).fill("3")); fill(5, 13, Array(18).fill("5"));   // Ann: round 1 all 3s, round 2 all 5s
  fill(6, 2, Array(9).fill("2"));                                      // Ann's round 1 putts
  fill(8, 2, ["Y", "N"]);                                              // Ann's round 1 greens
  grid[10][11] = "31";                                                  // Ben: round 1 total only
  const read = readPastedScores(grid.map((r) => r.join("\t")).join("\n"), rounds);
  assert.deepEqual(read.problems, []);
  const ann1 = read.players.find((p) => p.player === "a" && p.round === 1)!, ann2 = read.players.find((p) => p.player === "a" && p.round === 2)!;
  assert.deepEqual(ann1.holes!.slice(0, 9), Array(9).fill(3));
  assert.deepEqual(ann1.putts!.slice(0, 2), [2, 2]);
  assert.deepEqual(ann1.green!.slice(0, 3), ["center", "right", null]);
  assert.equal(ann2.holes!.reduce((a, b) => a! + b!, 0), 90);
  assert.equal(read.players.find((p) => p.player === "b" && p.round === 1)!.total, 31);
  assert.match(readPastedScores("", rounds).problems[0], /Nothing to read/);
});

test("the Excel file is the same grid and reads back", () => {
  const rounds = sheetRounds(draft());
  const book = XLSX.read(scoreTemplate(rounds), { type: "array" });
  const rows = XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[book.SheetNames[0]], { header: 1, defval: null });
  rows[5] = ["Ann", null, ...Array(9).fill(4)];
  const filled = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(filled, XLSX.utils.aoa_to_sheet(rows), "Scores");
  const read = readScoreSheet(XLSX.write(filled, { type: "array", bookType: "xlsx" }) as Uint8Array, rounds);
  assert.deepEqual(read.players.find((p) => p.player === "a")!.holes!.slice(0, 9), Array(9).fill(4));
});

test("styled copy (owner 2026-12-09): one-ball team rounds grouped under the individual ones; a bordered Balata table", () => {
  const d = draft();
  d.kind = "team"; d.remember = "holes"; d.teamNames = ["Pines", "Palms"];
  d.players = [{ id: "a", name: "Ann", handicap: null, team: 0 }, { id: "b", name: "Ben", handicap: null, team: 0 }, { id: "c", name: "Cy", handicap: null, team: 1 }, { id: "e", name: "Di", handicap: null, team: 1 }];
  d.rounds = [{ ...d.rounds[1], number: 1, format: "Fourball" }, { ...d.rounds[1], number: 2, format: "Alternate Shot" }];
  d.matches = [{ id: "m1", round: 1, sides: [["a", "b"], ["c", "e"]], winner: null }, { id: "m2", round: 2, sides: [["a", "b"], ["c", "e"]], winner: null }];
  const rounds = sheetRounds(d), grid = templateGrid(rounds);
  const labels = grid.map((r) => r[0]);
  assert.ok(labels.indexOf("Team Rounds") > labels.indexOf("Ann"), "team rounds below");
  assert.ok(labels.includes("Ann & Ben") && labels.includes("Cy & Di"));
  const html = scoreTemplateHtml(rounds);
  assert.match(html, /border:1px solid #b9c4bc/);
  assert.match(html, /background:#ffffff;color:#0d3023/);
  // Pairs' holes typed under the team round read back as that side's holes.
  const at = labels.indexOf("Ann & Ben"), titleRow = grid.findIndex((r, i) => i > labels.indexOf("Team Rounds") && r.some((v) => String(v).startsWith("Round 2")));
  const start = grid[titleRow].findIndex((v) => String(v).startsWith("Round 2"));
  const text = grid.map((r, i) => i === at ? r.map((v, c) => c >= start && c < start + 18 ? "4" : v) : r).map((r) => r.join("\t")).join("\n");
  const read = readPastedScores(text, rounds);
  assert.deepEqual(read.problems, []);
  assert.deepEqual(read.sides[0], { match: "m2", side: 0, holes: Array(18).fill(4) });
});

test("copy template (owner 2026-12-14): plain round titles, and no character a sheet can misread as \"Â\"", async () => {
  const { scoreTemplateHtml } = await import("./pastTripScoreRounds.ts");
  const html = scoreTemplateHtml([{ number: 1, title: "Round 1 - Fourball at Mid Pines", holes: 9, par: [4, 4, 3, 5, 4, 4, 3, 4, 5], stats: false, rows: [{ key: "a", name: "José O’Neil" }] }]);
  assert.ok(html.startsWith('<meta charset="utf-8">'));
  assert.ok(html.includes("Round 1 - Fourball at Mid Pines"));
  assert.ok(![...html].some((c) => c.codePointAt(0)! > 127), "every non-ASCII character is written as an HTML number");
  assert.ok(html.includes("Jos&#233; O&#8217;Neil"));
});

test("Tot adds itself up (owner 2026-12-14): a formula per player per round, blank until a hole is typed", () => {
  const grid = templateGrid(sheetRounds(draft()));
  // Ann is sheet row 6 (pasted at A1); round 1's holes are C..K, round 2's are N..AE.
  assert.equal(grid[5][11], '=IF(COUNT(C6:K6)=0,"",SUM(C6:K6))');
  assert.equal(grid[5][13 + 18], '=IF(COUNT(N6:AE6)=0,"",SUM(N6:AE6))');
  assert.match(scoreTemplateHtml(sheetRounds(draft())), /=IF\(COUNT\(C6:K6\)=0,&quot;&quot;|=IF\(COUNT\(C6:K6\)=0,""/);
});

test("1 / 0 for fairways and greens (owner 2026-12-14), and blank totals: holes still read, stats land", () => {
  const d = draft(); (d.rounds[1] as { stats?: boolean }).stats = true;
  const rounds = sheetRounds(d);
  const grid = scoreTemplateText(rounds).split("\n").map((l) => l.split("\t"));
  const fill = (row: number, from: number, values: string[]) => values.forEach((v, k) => { grid[row][from + k] = v; });
  fill(5, 13, Array(18).fill("4")); grid[5][31] = "";       // Ann round 2, Tot left blank
  fill(7, 13, ["1", "0", "1"]); fill(8, 13, ["0", "1"]);    // fairways and greens as 1 / 0
  const read = readPastedScores(grid.map((r) => r.join("\t")).join("\n"), rounds);
  assert.deepEqual(read.problems, []);
  const ann = read.players.find((p) => p.player === "a" && p.round === 2)!;
  assert.equal(ann.holes!.reduce((a, b) => a! + b!, 0), 72);
  assert.deepEqual(ann.fairway!.slice(0, 4), ["center", "right", "center", null]);
  assert.deepEqual(ann.green!.slice(0, 3), ["right", "center", null]);
});

test("stats pasted into a round with Stats off are still read (owner 2026-12-14: pasting turns that round's stats on)", () => {
  const d = draft(); (d.rounds[1] as { stats?: boolean }).stats = true;
  const rounds = sheetRounds(d);
  const grid = scoreTemplateText(rounds).split("\n").map((l) => l.split("\t"));
  grid[5][13] = "4"; grid[6][13] = "2";
  const off = rounds.map((r) => r.number === 2 ? { ...r, stats: false } : r);
  const ann = readPastedScores(grid.map((r) => r.join("\t")).join("\n"), off).players.find((p) => p.player === "a" && p.round === 2)!;
  assert.equal(ann.putts?.[0], 2);
});

test("who won the matches (owner 2026-12-17): match rounds ask totals on the same card; the picked winner is the result", async () => {
  const { draftMatchResult } = await import("./pastTripModel.ts");
  const d = emptyDraft();
  Object.assign(d, { kind: "team", remember: "matches", teamWinBy: "points", name: "Trip", place: "NC", startDate: "2025-06-06", endDate: "2025-06-07" });
  d.players = [{ id: "a", name: "Ann", handicap: null, team: 0 }, { id: "b", name: "Ben", handicap: null, team: 1 }, { id: "c", name: "Cal", handicap: null, team: 0 }, { id: "e", name: "Eve", handicap: null, team: 1 }];
  d.rounds = [
    { number: 1, date: null, course: "No. 2", format: "Singles", par: 72, holePars: Array(18).fill(4) },
    { number: 2, date: null, course: "No. 4", format: "Scramble", par: 72, holePars: Array(18).fill(4), points: "nassau" },
  ];
  d.matches = [
    { id: "m1", round: 1, sides: [["a"], ["b"]], winner: 0 },
    { id: "m2", round: 2, sides: [["a", "c"], ["b", "e"]], winner: 1, nassau: [0, 1, 1] },
  ];
  const rounds = sheetRounds(d);
  assert.deepEqual(rounds.map((r) => r.number), [1], "own-ball match round gets a card; the shared-ball Scramble doesn't");
  assert.deepEqual(rounds[0].rows.map((r) => r.name), ["Ann", "Ben"]);
  assert.equal(rounds[0].stats, false);
  assert.deepEqual(draftMatchResult(d, d.matches[0]), { winner: 0 });
  assert.deepEqual(draftMatchResult(d, d.matches[1]), { winner: 1, nassau: [0, 1, 1] });
  assert.equal(draftMatchResult(d, { ...d.matches[0], winner: null }), null);
});
