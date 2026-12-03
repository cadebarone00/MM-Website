import { test } from "node:test";
import assert from "node:assert/strict";
import { applySelection, selectionStateFromJson, type SelectionRound, type SelectionViewer } from "./matchSelection.ts";
import { selectionRoundWithSavedLayout } from "./matchSelectionSetup.ts";

const round: SelectionRound = { key: "0-0", number: 1, course: "Course", format: "Singles", matches: 2, perSide: 1, type: "Response", rankMinutes: 10, putForwardMinutes: 10, responseMinutes: 10 };
const viewer: SelectionViewer = { profileId: "a", isOrganizer: true, team: 0, captainOf: null };

test("started selection preserves its layout after tee time or format changes", () => {
  const started = applySelection(round, [["a", "b"], ["c", "d"]], null, viewer, { action: "start" }, Date.now()).state!;
  const restored = selectionStateFromJson(JSON.parse(JSON.stringify(started)))!;
  const changed = { ...round, matches: 3, perSide: 2, format: "Fourball" };
  assert.deepEqual(selectionRoundWithSavedLayout(changed, restored, null), round);
});

test("legacy saved selections keep their previous size and all recorded spots", () => {
  const state = { startedAt: "2026-12-02T00:00:00Z", deadline: null, locked: [null, null] as [null, null], completedAt: null,
    spots: [{ match: 3, team: 0 as const, slot: 0, profileId: "a", placedBy: null, placedAt: "" , submitted: false }] };
  assert.equal(selectionRoundWithSavedLayout({ ...round, matches: 1 }, state, round).matches, 4);
});
