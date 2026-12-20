import assert from "node:assert/strict";
import { test } from "node:test";
import { canSaveDraft, courseOrTeeChanged, dayChoices, draftDirty, nextTeeTime, openingDraft, rebaseOpening, roundChangedElsewhere, roundOpening, roundSaveInput, savedTee, type RoundDraft } from "./tripRoundDraft.ts";
import type { SetupBasis } from "../platform/savedTripSetup.ts";
import { defaultRoundComp } from "../platform/roundCompetition.ts";
import { roundSaveDefaults } from "../platform/tripRoundSave.ts";
import { removeRoundSlot } from "../platform/tripRoundSlots.ts";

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

// ---- This round changed on another device (C1) ----
const white = { ...values, roundTees: { "0-0": { tee: "White", perHole: false, holeTees: {} } }, teeTimes: { "0-0": ["08:00"] }, roundStartHoles: { "0-0": 1 } };

test("changed elsewhere: the app saved another tee and tee time on the open round", () => {
  // The page loaded at revision 5 (White, 08:00); the app saved Blue, 09:30 (revision 6); the desktop re-read.
  const opening = openingDraft(white, threeDays, "0-0")!;
  const app = { ...white, roundTees: { "0-0": { tee: "Blue", perHole: false, holeTees: {} } }, teeTimes: { "0-0": ["09:30"] } };
  assert.equal(roundChangedElsewhere(app, threeDays, "0-0", opening), true);
});

test("changed elsewhere: the app removed the open round and the next one slid into its key", () => {
  const two = { ...values, roundsPerDay: { 0: 2, 1: 0, 2: 0 },
    pickedCourses: { "0-0": { ...pebble, settings: { tees: "White" } }, "0-1": { ref: "ref-spy", name: "Spyglass Hill", place: "Pebble Beach, CA", par: 72, settings: { tees: "Blue" } } },
    roundTees: {}, teeTimes: { "0-0": ["08:00"], "0-1": ["13:00"] }, roundStartHoles: {} };
  const opening = openingDraft(two, threeDays, "0-0")!;
  const afterRemove = { ...two, ...removeRoundSlot(two, threeDays, "0-0") };
  assert.equal(openingDraft(afterRemove, threeDays, "0-0")?.course?.name, "Spyglass Hill", "0-1 is now 0-0");
  assert.equal(roundChangedElsewhere(afterRemove, threeDays, "0-0", opening), true);
  // The only round of a day removed: the key names no round at all.
  const alone = { ...values, ...removeRoundSlot(values, threeDays, "0-0") };
  assert.equal(openingDraft(alone, threeDays, "0-0"), null);
  assert.equal(roundChangedElsewhere(alone, threeDays, "0-0", openingDraft(values, threeDays, "0-0")!), true);
});

test("not changed elsewhere: nothing changed, or only the trip's other settings did", () => {
  const opening = openingDraft(white, threeDays, "0-0")!;
  assert.equal(roundChangedElsewhere(white, threeDays, "0-0", opening), false);
  assert.equal(roundChangedElsewhere({ ...white, skinsOn: true, unlockedRounds: { "0-0": true } }, threeDays, "0-0", opening), false);
});

test("not changed elsewhere: a different round changed", () => {
  const opening = openingDraft(white, threeDays, "0-0")!;
  const other = { ...white, pickedCourses: { ...white.pickedCourses, "1-0": { name: "Muni" } }, teeTimes: { ...white.teeTimes, "1-0": ["10:00"] }, roundStartHoles: { ...white.roundStartHoles, "1-1": 10 } };
  assert.equal(roundChangedElsewhere(other, threeDays, "0-0", opening), false);
});

// ---- Two identical rounds on a day, and rounds added or removed around the open one (H2) ----
const twin = { ref: "ref-spy", name: "Spyglass Hill", place: "Pebble Beach, CA", par: 72, settings: { tees: "Blue" } };
const twins = { roundsPerDay: { 0: 2, 1: 1, 2: 0 }, pickedCourses: { "0-0": twin, "0-1": twin, "1-0": { ...pebble } }, roundTees: {},
  teeTimes: { "0-0": ["08:00"], "0-1": ["08:00"], "1-0": ["09:00"] }, roundStartHoles: {} };

test("the opening remembers how many rounds its day had; a new round has no count", () => {
  assert.equal(roundOpening(twins, threeDays, "0-0")?.dayRounds, 2);
  assert.equal(roundOpening(twins, threeDays, "1-0")?.dayRounds, 1);
  assert.equal(roundOpening(twins, threeDays, null)?.dayRounds, undefined);
  assert.equal(roundOpening(twins, threeDays, "2-0"), null);
});

test("changed elsewhere: two identical rounds on a day and the first is removed (the twin slides into its key)", () => {
  const opening = roundOpening(twins, threeDays, "0-0")!;
  const afterRemove = { ...twins, ...removeRoundSlot(twins, threeDays, "0-0") };
  // The round now under 0-0 reads exactly as the open one did: only the day's count tells them apart.
  assert.deepEqual(openingDraft(afterRemove, threeDays, "0-0"), openingDraft(twins, threeDays, "0-0"));
  assert.equal(roundChangedElsewhere(afterRemove, threeDays, "0-0", opening), true);
  // Re-seeding takes the new count, so the surviving round then reads as unchanged.
  assert.equal(roundChangedElsewhere(afterRemove, threeDays, "0-0", roundOpening(afterRemove, threeDays, "0-0")!), false);
});

test("changed elsewhere: a round was added on the open round's day", () => {
  const opening = roundOpening(twins, threeDays, "1-0")!;
  const added = { ...twins, roundsPerDay: { 0: 2, 1: 2, 2: 0 } };
  assert.equal(roundChangedElsewhere(added, threeDays, "1-0", opening), true);
});

test("not changed elsewhere: a round was added or removed on a different day", () => {
  const opening = roundOpening(twins, threeDays, "1-0")!;
  assert.equal(roundChangedElsewhere({ ...twins, roundsPerDay: { 0: 2, 1: 1, 2: 1 } }, threeDays, "1-0", opening), false, "added on day 2");
  assert.equal(roundChangedElsewhere({ ...twins, ...removeRoundSlot(twins, threeDays, "0-1") }, threeDays, "1-0", opening), false, "removed on day 0");
});

test("after a save from this page: an unsaved round keeps going from its day's new round count", () => {
  const opening = roundOpening(twins, threeDays, "1-0")!;
  // A new round was just saved onto the same day: this round is untouched, only the day's count grew.
  const added = { ...twins, roundsPerDay: { 0: 2, 1: 2, 2: 0 } };
  const rebased = rebaseOpening(added, threeDays, "1-0", opening)!;
  assert.equal(rebased.dayRounds, 2);
  assert.equal(roundChangedElsewhere(added, threeDays, "1-0", rebased), false, "its Save goes through");
  assert.equal(roundChangedElsewhere(added, threeDays, "1-0", opening), true, "without the rebase it would be refused");
});

test("after a save from this page: no rebase when the round itself changed or is gone", () => {
  const opening = roundOpening(twins, threeDays, "1-0")!;
  const otherTee = { ...twins, roundTees: { "1-0": { tee: "Red", perHole: false, holeTees: {} } } };
  assert.equal(rebaseOpening(otherTee, threeDays, "1-0", opening), null, "its tee changed");
  assert.equal(rebaseOpening({ ...twins, ...removeRoundSlot(twins, threeDays, "1-0") }, threeDays, "1-0", opening), null, "it was removed");
});

test("a new round has nothing to compare", () => {
  const opening = openingDraft(values, threeDays, null)!;
  assert.equal(roundChangedElsewhere({ ...values, roundsPerDay: { 0: 2, 1: 2, 2: 0 } }, threeDays, null, opening), false);
});

// ---- Player count for a new round's format (I2), like the app's Golf Schedule → Add round ----
test("a new round's format counts the trip's player amount, else the joined players", () => {
  const draft: RoundDraft = { day: 1, course: pebble, tee: "Blue", teeTimes: [], startHole: 1 };
  const planned = roundSaveInput({ playerTotal: 12 }, draft, null, 5, undefined)!;
  assert.equal(planned.players, 12);
  assert.deepEqual(planned.comp, defaultRoundComp(12));
  const joined = roundSaveInput({}, draft, null, 5, undefined)!;
  assert.equal(joined.players, 5);
  assert.deepEqual(joined.comp, defaultRoundComp(5));
});

// ---- Save waits for the tee lookup of the draft's course (I4) ----
test("save waits until the draft's course tees have loaded or failed", () => {
  const draft: RoundDraft = { day: 0, course: pebble, tee: "Blue", teeTimes: [], startHole: 1 };
  const ok = { dirty: true, locked: false, frozen: false };
  assert.equal(canSaveDraft(draft, { ref: "ref-pebble", status: "ready" }, ok), true);
  assert.equal(canSaveDraft(draft, { ref: "ref-pebble", status: "failed" }, ok), true, "failed still saves (with a notice)");
  assert.equal(canSaveDraft(draft, { ref: "ref-pebble", status: "loading" }, ok), false);
  assert.equal(canSaveDraft(draft, null, ok), false, "no lookup yet");
  assert.equal(canSaveDraft(draft, { ref: "ref-other", status: "ready" }, ok), false, "the lookup is for another course");
  // A hand-typed course has nothing to look up.
  assert.equal(canSaveDraft({ ...draft, course: { ...pebble, ref: null } }, null, ok), true);
  assert.equal(canSaveDraft({ ...draft, course: null }, null, ok), false);
  assert.equal(canSaveDraft(draft, { ref: "ref-pebble", status: "ready" }, { ...ok, dirty: false }), false);
  assert.equal(canSaveDraft(draft, { ref: "ref-pebble", status: "ready" }, { ...ok, locked: true }), false);
  assert.equal(canSaveDraft(draft, { ref: "ref-pebble", status: "ready" }, { ...ok, frozen: true }), false);
});

// ---- An existing round keeps its side games when saved from the desktop (S1) ----
test("an existing round's long drive and closest to the pin come back as stored", () => {
  const stored = { ...values, longestDriveOn: true, closestPinOn: false, driveRounds: { "0-0": false }, pinRounds: { "0-0": true } };
  const defaults = roundSaveDefaults(stored, "0-0", 8);
  assert.equal(defaults.drive, false);
  assert.equal(defaults.pin, true);
  const input = roundSaveInput(stored, openingDraft(stored, threeDays, "0-0")!, "0-0", 8, undefined)!;
  assert.equal(input.drive, false);
  assert.equal(input.pin, true);
});

test("a new tee time: 10 minutes after the last one, else 8:00", () => {
  assert.equal(nextTeeTime([]), "08:00");
  assert.equal(nextTeeTime(["08:00", "08:50"]), "09:00");
  assert.equal(nextTeeTime(["23:55"]), "00:05");
});
