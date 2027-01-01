import { test } from "node:test";
import assert from "node:assert/strict";
import { flowRound, settingsKeepFlow, tripFlow, type FlowDayFacts, type FlowFacts, type FlowPlayer, type FlowRoundFacts } from "./tripFlow.ts";

const player = (name: string, state: FlowPlayer["state"]): FlowPlayer => ({ id: name, name, state, thru: state === "live" ? 9 : null, score: state === "submitted" ? 76 : null });
const round = (number: number, over: Partial<FlowRoundFacts> = {}): FlowRoundFacts => ({ number, slotKey: `x-${number}`, course: `Course ${number}`, turnedOn: false, ended: false, players: [player("Cade", "notStarted"), player("Cam", "notStarted")], ...over });
const day = (key: string, rounds: FlowRoundFacts[], over: Partial<FlowDayFacts> = {}): FlowDayFacts => ({ key, date: `2027-01-0${Number(key) + 7}`, started: false, ended: false, rounds, ...over });
const allIn = [player("Cade", "submitted"), player("Cam", "submitted")];
const trip = (days: FlowDayFacts[], comp: Partial<FlowFacts["comp"]> = {}): FlowFacts => ({ comp: { has: true, started: false, ended: false, ...comp }, days });

test("before anything: only Start Trip Comp can be pressed, and every step below says so", () => {
  const flow = tripFlow(trip([day("0", [round(1), round(2)]), day("1", [round(3)])]));
  assert.deepEqual(flow.comp.start, { allowed: true, why: null });
  assert.deepEqual(flow.days[0].start, { allowed: false, why: "Start the Trip Comp first." });
  assert.deepEqual(flow.days[0].rounds[0].turnOn, { allowed: false, why: "Start the Trip Comp first." });
  assert.equal(flow.comp.end.allowed, false);
  assert.equal(flow.comp.end.why, null); // not started: End Trip Comp is not there yet
});

test("the ladder: comp, then Day 1, then its rounds; Day 2 waits for Day 1 to end", () => {
  const started = tripFlow(trip([day("0", [round(1), round(2)]), day("1", [round(3)])], { started: true }));
  assert.equal(started.comp.start.allowed, false);
  assert.equal(started.days[0].start.allowed, true);
  assert.deepEqual(started.days[1].start, { allowed: false, why: "End Day 1 first." });
  assert.deepEqual(started.days[0].rounds[0].turnOn, { allowed: false, why: "Start Day 1 first." });

  const dayOn = tripFlow(trip([day("0", [round(1), round(2)], { started: true }), day("1", [round(3)])], { started: true }));
  assert.equal(dayOn.days[0].rounds[0].turnOn.allowed, true);
  // Rounds are turned on in order: Round 2 waits for Round 1 to be ON (not for it to be finished).
  assert.deepEqual(dayOn.days[0].rounds[1].turnOn, { allowed: false, why: "Turn on Round 1 first." });
  assert.deepEqual(dayOn.days[1].rounds[0].turnOn, { allowed: false, why: "Start Day 2 first." });
});

test("rounds in the same day do not wait for each other", () => {
  const flow = tripFlow(trip([day("0", [round(1, { turnedOn: true, players: [player("Cade", "live"), player("Cam", "submitted")] }), round(2)], { started: true })], { started: true }));
  assert.equal(flow.days[0].rounds[1].turnOn.allowed, true);
});

test("a round ends only when every card is in, and the refusal names who is out", () => {
  const live = tripFlow(trip([day("0", [round(1, { turnedOn: true, players: [player("Cade", "submitted"), player("Cam", "live"), player("Pat", "notStarted")] })], { started: true })], { started: true }));
  assert.deepEqual(live.days[0].rounds[0].end, { allowed: false, why: "Still out: Cam and Pat. Every card has to be in before Round 1 can end." });
  const done = tripFlow(trip([day("0", [round(1, { turnedOn: true, players: allIn })], { started: true })], { started: true }));
  assert.equal(done.days[0].rounds[0].end.allowed, true);
  // Not turned on: there is nothing to end.
  assert.deepEqual(tripFlow(trip([day("0", [round(1)], { started: true })], { started: true })).days[0].rounds[0].end, { allowed: false, why: null });
  // Nobody seated: it cannot end.
  assert.equal(tripFlow(trip([day("0", [round(1, { turnedOn: true, players: [] })], { started: true })], { started: true })).days[0].rounds[0].end.why, "No one is in Round 1 yet.");
});

test("four players out are named two and a count", () => {
  const four = ["A", "B", "C", "D"].map((n) => player(n, "live"));
  const flow = tripFlow(trip([day("0", [round(1, { turnedOn: true, players: four })], { started: true })], { started: true }));
  assert.equal(flow.days[0].rounds[0].end.why, "Still out: A, B and 2 more. Every card has to be in before Round 1 can end.");
});

test("a day ends only when every one of its rounds is ended", () => {
  const oneLeft = tripFlow(trip([day("0", [round(1, { turnedOn: true, ended: true, players: allIn }), round(2, { turnedOn: true, players: allIn })], { started: true })], { started: true }));
  assert.deepEqual(oneLeft.days[0].end, { allowed: false, why: "End Round 2 first." });
  const neverPlayed = tripFlow(trip([day("0", [round(1, { turnedOn: true, ended: true, players: allIn }), round(2)], { started: true })], { started: true }));
  assert.equal(neverPlayed.days[0].end.why, "Round 2 has not been played. Turn it on, or take it off the Golf Schedule.");
  const all = tripFlow(trip([day("0", [round(1, { turnedOn: true, ended: true, players: allIn })], { started: true })], { started: true }));
  assert.equal(all.days[0].end.allowed, true);
});

test("forgot last night: end yesterday, then today can start", () => {
  const yesterdayDone = [round(1, { turnedOn: true, ended: true, players: allIn })];
  const morning = tripFlow(trip([day("0", yesterdayDone, { started: true }), day("1", [round(2)])], { started: true }));
  assert.equal(morning.days[0].end.allowed, true);
  assert.deepEqual(morning.days[1].start, { allowed: false, why: "End Day 1 first." });
  const after = tripFlow(trip([day("0", yesterdayDone, { started: true, ended: true }), day("1", [round(2)])], { started: true }));
  assert.equal(after.days[1].start.allowed, true);
});

test("a round cannot be turned on in an ended day", () => {
  const flow = tripFlow(trip([day("0", [round(1, { turnedOn: true, ended: true, players: allIn }), round(2)], { started: true, ended: true })], { started: true }));
  assert.deepEqual(flow.days[0].rounds[1].turnOn, { allowed: false, why: "Day 1 has ended. Reopen it first." });
});

test("End Trip Comp waits for every day; Reopen is there once it is ended", () => {
  const r = (n: number) => round(n, { turnedOn: true, ended: true, players: allIn });
  const open = tripFlow(trip([day("0", [r(1)], { started: true, ended: true }), day("1", [r(2)], { started: true })], { started: true }));
  assert.deepEqual(open.comp.end, { allowed: false, why: "End Day 2 first." });
  const notPlayed = tripFlow(trip([day("0", [r(1)], { started: true, ended: true }), day("1", [round(2)])], { started: true }));
  assert.equal(notPlayed.comp.end.why, "Day 2 has not been played. Start it, or take its rounds off the Golf Schedule.");
  const ready = tripFlow(trip([day("0", [r(1)], { started: true, ended: true }), day("1", [r(2)], { started: true, ended: true })], { started: true }));
  assert.equal(ready.comp.end.allowed, true);
  assert.equal(ready.comp.reopen.allowed, false);
  const ended = tripFlow(trip([day("0", [r(1)], { started: true, ended: true })], { started: true, ended: true }));
  assert.equal(ended.comp.end.allowed, false);
  assert.equal(ended.comp.reopen.allowed, true);
  // An ended comp holds everything under it until it is reopened.
  assert.equal(ended.days[0].reopen.why, "Reopen the Trip Comp first.");
  assert.equal(ended.days[0].rounds[0].reopen.why, "Reopen the Trip Comp first.");
});

test("a comp started by mistake can be undone only while nothing under it has begun", () => {
  assert.equal(tripFlow(trip([day("0", [round(1)])], { started: true })).comp.reopen.allowed, true);
  assert.equal(tripFlow(trip([day("0", [round(1)], { started: true })], { started: true })).comp.reopen.allowed, false);
});

test("going back is a ladder too: reopen the day, then the round", () => {
  const r = (n: number) => round(n, { turnedOn: true, ended: true, players: allIn });
  const flow = tripFlow(trip([day("0", [r(1)], { started: true, ended: true }), day("1", [r(2)], { started: true })], { started: true }));
  assert.equal(flow.days[0].reopen.why, "Day 2 has started.");
  assert.equal(flow.days[0].rounds[0].reopen.why, "Reopen Day 1 first.");
  assert.equal(flow.days[1].rounds[0].reopen.allowed, true); // its day is still open
  const last = tripFlow(trip([day("0", [r(1)], { started: true, ended: true })], { started: true }));
  assert.equal(last.days[0].reopen.allowed, true);
});

test("a trip with no competition has no comp buttons; its days ladder the same", () => {
  const flow = tripFlow(trip([day("0", [round(1)]), day("1", [round(2)])], { has: false }));
  assert.deepEqual([flow.comp.start, flow.comp.end, flow.comp.reopen].map((s) => s.allowed), [false, false, false]);
  assert.equal(flow.days[0].start.allowed, true);
  assert.equal(flow.days[1].start.why, "End Day 1 first.");
});

test("a day with no rounds is not a step, and days are numbered without it", () => {
  const flow = tripFlow(trip([day("0", [round(1)]), day("1", []), day("2", [round(2)])], { started: true }));
  assert.deepEqual(flow.days.map((d) => [d.key, d.number]), [["0", 1], ["2", 2]]);
  assert.equal(flowRound(flow, 2)?.day.number, 2);
  assert.equal(flowRound(flow, 9), null);
});

test("an ordinary settings save cannot move the flow's marks", () => {
  const saved = { compStarted: true, daysStarted: { 0: true }, daysEnded: {}, roundsFinal: { "0-0": true }, endedEarly: {}, teeTimes: { "0-0": ["08:00"] } };
  assert.equal(settingsKeepFlow(saved, { ...saved, teeTimes: { "0-0": ["09:00"] } }), true);
  assert.equal(settingsKeepFlow(saved, { ...saved, compEnded: true }), false);
  assert.equal(settingsKeepFlow(saved, { ...saved, compStarted: false }), false);
  assert.equal(settingsKeepFlow(saved, { ...saved, daysEnded: { 0: true } }), false);
  assert.equal(settingsKeepFlow(saved, { ...saved, daysStarted: { 1: true } }), false);
  assert.equal(settingsKeepFlow(saved, { ...saved, roundsFinal: { "0-0": true, "0-1": true } }), false);
  assert.equal(settingsKeepFlow(saved, { ...saved, roundsFinal: {} }), false);
  assert.equal(settingsKeepFlow(saved, { ...saved, endedEarly: { "0-0": true } }), false);
  // Removing an earlier round that day moves the ended round to a new slot: still one round marked.
  assert.equal(settingsKeepFlow({ ...saved, roundsFinal: { "0-1": true } }, { ...saved, roundsFinal: { "0-0": true } }), true);
  // A mark saved as false is the same as no mark.
  assert.equal(settingsKeepFlow(saved, { ...saved, daysEnded: { 0: false }, endedEarly: { "0-0": false } }), true);
});
