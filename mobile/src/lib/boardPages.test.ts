import { test } from "node:test";
import assert from "node:assert/strict";
import { boardHeader, boardPages, holidayFor, matchLeader, scoreMark, type BoardData } from "./boardPages.ts";

const trip = { kind: "trip" as const, event: "Cabo Trip", roundLabel: "Round 2" };
const match = { us: ["Cade"], them: ["Jake"], up: 1 };
const friends = [{ name: "Jake M.", score: "−1", thru: "thru 9" }];
const leaderboard = { team: false, rows: [{ place: "1", name: "Jake", score: "−4", me: false }] };
const idle = { lastRound: { course: "Balata GC", score: "84 (+12)", when: "2 days ago" }, upNext: { name: "Cabo Trip", when: "Starts Jan 14" }, stats: { avg: "84.6", hcp: "11.2", rounds: "23" } };

test("no round: live friends, last round, up next, stats — or welcome for a brand-new player", () => {
  assert.deepEqual(boardPages({ round: null, liveNow: friends, idle }), ["live", "last", "upnext", "stats"]);
  assert.deepEqual(boardPages({ round: null, idle: { ...idle, lastRound: null } }), ["upnext", "stats"]);
  assert.deepEqual(boardPages({ round: null, idle: { lastRound: null, upNext: null, stats: null } }), ["welcome"]);
  assert.deepEqual(boardPages({ round: null }), ["welcome"]);
});

test("over Christmas the holiday screen replaces Your stats (never a round page)", () => {
  assert.deepEqual(boardPages({ round: null, liveNow: friends, idle, holiday: "christmas" }), ["live", "last", "upnext", "christmas"]);
  assert.deepEqual(boardPages({ round: null, idle: { lastRound: null, upNext: null, stats: null }, holiday: "christmas" }), ["welcome"]);
  assert.equal(holidayFor(new Date(2026, 11, 1)), "christmas");
  assert.equal(holidayFor(new Date(2026, 11, 26)), "christmas");
  assert.equal(holidayFor(new Date(2026, 11, 27)), null);
  assert.equal(holidayFor(new Date(2026, 10, 30)), null);
});

test("mid-round: my round, then match, leaderboard, live now — only what applies", () => {
  const playing: BoardData["round"] = { ...trip, point: "playing", toPar: -1, thru: 4, hole: 5, match, place: null };
  assert.deepEqual(boardPages({ round: playing, leaderboard, liveNow: friends }), ["round", "match", "leaderboard", "live"]);
  assert.deepEqual(boardPages({ round: { ...playing, match: null } }), ["round"]);
});

test("Play rounds never show an event leaderboard", () => {
  assert.deepEqual(boardPages({ round: { kind: "play", event: "Balata GC", roundLabel: null, point: "playing", toPar: 0, thru: 3, hole: 4, match: null, place: null }, leaderboard }), ["round"]);
});

test("before tee off, waiting to attest, final", () => {
  assert.deepEqual(boardPages({ round: { ...trip, point: "before", teeTime: "9:40 AM", match: null }, leaderboard }), ["teeoff", "leaderboard"]);
  assert.deepEqual(boardPages({ round: { ...trip, point: "attest", waitingOn: 2, match }, liveNow: friends }), ["attest", "match", "live"]);
  assert.deepEqual(boardPages({ round: { ...trip, point: "final", toPar: -3, strokes: 69, match: null, result: null, place: null }, leaderboard }), ["final", "leaderboard"]);
});

test("header: BALATA when idle, LIVE while playing, FINAL when done", () => {
  assert.deepEqual(boardHeader({ round: null }), { title: "BALATA", status: null });
  assert.deepEqual(boardHeader({ round: { ...trip, point: "playing", toPar: 0, thru: 1, hole: 2, match: null, place: null } }), { title: "CABO TRIP · ROUND 2", status: "live" });
  assert.equal(boardHeader({ round: { ...trip, point: "final", toPar: 0, strokes: 72, match: null, result: null, place: null } }).status, "final");
  assert.equal(boardHeader({ round: { ...trip, point: "before", teeTime: null, match: null } }).status, null);
});

test("score marks and match leader", () => {
  assert.deepEqual([2, 3, 4, 5, 6, 7].map(s => scoreMark(s, 4)), ["eagle", "birdie", "par", "bogey", "double", "double"]);
  assert.equal(matchLeader(2), "us");
  assert.equal(matchLeader(-1), "them");
  assert.equal(matchLeader(0), null);
});

test("no round: the Daily Leaderboard comes after Live now and before Coming Up; nobody played = no page (owner 2026-12-13)", () => {
  const idle = { lastRound: null, upNext: { name: "Trip", when: "Starts in 3 days" }, stats: { avg: "84", hcp: "11", rounds: "3" } };
  const row = { place: "1", name: "Collin Ross", total: 76, toPar: "+4", me: false };
  assert.deepEqual(boardPages({ round: null, liveNow: [{ name: "Ty", score: "E", thru: "5" }], daily: [row], idle }), ["live", "daily", "upnext", "stats"]);
  assert.deepEqual(boardPages({ round: null, daily: [], idle }), ["upnext", "stats"]);
});
