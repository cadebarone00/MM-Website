import assert from "node:assert/strict";
import { test } from "node:test";
import { courseOrTeeChanged, dayChoices, draftDirty, nextTeeTime, openingDraft, roundSaveInput, savedTee, type RoundDraft } from "./tripRoundDraft.ts";
import type { SetupBasis } from "../platform/savedTripSetup.ts";

const threeDays: SetupBasis = { startDate: "2027-04-22", endDate: "2027-04-24", rounds: [] };
const pebble = { ref: "ref-pebble", name: "Pebble Beach Golf Links", place: "Pebble Beach, CA", par: 72 };
const values = {
  roundsPerDay: { 0: 1, 1: 2, 2: 0 },
  pickedCourses: { "0-0": { ...pebble, settings: { tees: "White" } } },
  roundTees: { "0-0": { tee: "Blue", perHole: false, holeTees: {}, rating: 72.1, slope: 130 } },
  teeTimes: { "0-0": ["08:00", "08:10"] },
  roundStartHoles: { "0-0": 10 },
};

test("an existing round opens with its saved day, course, tee, tee times and start hole", () => {
  assert.deepEqual(openingDraft(values, threeDays, "0-0"), { day: 0, course: pebble, tee: "Blue", teeTimes: ["08:00", "08:10"], startHole: 10 });
});

test("a round with no course picked opens with no course; an unknown round opens nothing", () => {
  assert.deepEqual(openingDraft(values, threeDays, "1-0"), { day: 1, course: null, tee: null, teeTimes: [], startHole: 1 });
  assert.equal(openingDraft(values, threeDays, "2-0"), null);
});

test("a new round opens on the first day with room, with nothing picked", () => {
  assert.deepEqual(openingDraft(values, threeDays, null), { day: 0, course: null, tee: null, teeTimes: [], startHole: 1 });
  // Day 0 full too: the next day with room.
  assert.equal(openingDraft({ ...values, roundsPerDay: { 0: 2, 1: 2, 2: 1 } }, threeDays, null)?.day, 2);
  // Every day full: nothing to add.
  assert.equal(openingDraft({ ...values, roundsPerDay: { 0: 2, 1: 2, 2: 2 } }, threeDays, null), null);
});

test("a new round is dirty only once it has a course", () => {
  const opening = openingDraft(values, threeDays, null)!;
  assert.equal(draftDirty(opening, opening, null), false);
  assert.equal(draftDirty(opening, { ...opening, startHole: 10, teeTimes: ["08:00"] }, null), false);
  assert.equal(draftDirty(opening, { ...opening, course: pebble }, null), true);
});

test("an unchanged existing round is not dirty; changing tee, day, a tee time or the start hole makes it dirty", () => {
  const opening = openingDraft(values, threeDays, "0-0")!;
  assert.equal(draftDirty(opening, { ...opening, teeTimes: [...opening.teeTimes], course: { ...pebble } }, "0-0"), false);
  assert.equal(draftDirty(opening, { ...opening, tee: "White" }, "0-0"), true);
  assert.equal(draftDirty(opening, { ...opening, day: 2 }, "0-0"), true);
  assert.equal(draftDirty(opening, { ...opening, teeTimes: ["08:00", "08:20"] }, "0-0"), true);
  assert.equal(draftDirty(opening, { ...opening, teeTimes: ["08:00"] }, "0-0"), true);
  assert.equal(draftDirty(opening, { ...opening, startHole: 1 }, "0-0"), true);
  assert.equal(draftDirty(opening, { ...opening, course: { ...pebble, ref: "ref-other", name: "Spyglass Hill" } }, "0-0"), true);
});

test("course or tee changed: always for a new round, else only when the course ref or tee differs", () => {
  const opening = openingDraft(values, threeDays, "0-0")!;
  assert.equal(courseOrTeeChanged(opening, { ...opening, course: pebble }, null), true);
  assert.equal(courseOrTeeChanged(opening, { ...opening, startHole: 1, teeTimes: [], day: 2 }, "0-0"), false);
  assert.equal(courseOrTeeChanged(opening, { ...opening, tee: "White" }, "0-0"), true);
  assert.equal(courseOrTeeChanged(opening, { ...opening, course: { ...pebble, ref: "ref-other" } }, "0-0"), true);
});

test("the built save input carries the draft's values, and key null for a new round", () => {
  const draft: RoundDraft = { day: 1, course: pebble, tee: "Blue", teeTimes: ["09:00", "09:10"], startHole: 10 };
  const input = roundSaveInput({}, draft, null, 8, { rating: 71.2, slope: 128 })!;
  assert.equal(input.key, null);
  assert.equal(input.day, 1);
  assert.deepEqual(input.course, pebble);
  assert.equal(input.tee, "Blue");
  assert.deepEqual(input.teeTimes, ["09:00", "09:10"]);
  assert.equal(input.startHole, 10);
  assert.deepEqual(input.teeFacts, { rating: 71.2, slope: 128 });
  assert.equal(input.players, 8);
  assert.equal(input.competitive, false);
  // A new round gets the app's starting game settings.
  assert.equal(input.inComp, true);
  assert.equal(input.skins, false);
  // No course yet: nothing to save.
  assert.equal(roundSaveInput({}, { ...draft, course: null }, null, 8, undefined), null);
});

test("an existing round's game settings and the trip's competition come from the latest values", () => {
  const draft = openingDraft(values, threeDays, "0-0")!;
  const latest = { ...values, localCompetitionType: { individual: null, team: "Ryder Cup" }, compRounds: { "0-0": false }, skinsOn: true, skinsRounds: { "0-0": true } };
  const input = roundSaveInput(latest, draft, "0-0", 8, undefined)!;
  assert.equal(input.key, "0-0");
  assert.equal(input.competitive, true);
  assert.equal(input.inComp, false);
  assert.equal(input.skins, true);
  assert.equal(roundSaveInput({ localCompetitionType: { individual: "Stroke Play", team: null } }, draft, "0-0", 8, undefined)!.competitive, true);
});

test("the saved tee of a round: its round tee, else the picked course's tee", () => {
  assert.equal(savedTee(values, "0-0"), "Blue");
  assert.equal(savedTee({ pickedCourses: { "0-0": { settings: { tees: "White" } } } }, "0-0"), "White");
  assert.equal(savedTee({}, "0-0"), null);
});

test("days to pick: the round's own day plus the days with room", () => {
  assert.deepEqual(dayChoices(values, threeDays, 1).map((d) => d.index), [0, 1, 2]);
  assert.deepEqual(dayChoices({ ...values, roundsPerDay: { 0: 1, 1: 2, 2: 2 } }, threeDays, 1).map((d) => d.index), [0, 1]);
  assert.deepEqual(dayChoices({ ...values, roundsPerDay: { 0: 2, 1: 2, 2: 2 } }, threeDays, null), []);
  assert.equal(dayChoices(values, threeDays, null)[0].date, "2027-04-22");
});

test("a new tee time: 10 minutes after the last one, else 8:00", () => {
  assert.equal(nextTeeTime([]), "08:00");
  assert.equal(nextTeeTime(["08:00", "08:50"]), "09:00");
  assert.equal(nextTeeTime(["23:55"]), "00:05");
});
