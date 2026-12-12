import { test } from "node:test";
import { strict as assert } from "node:assert";
import { chooseBoardEvent, showBoardEventBanner, type BoardEvent } from "../../../lib/platform/boardEvent.ts";

const event = (name: string, start: string, end: string, ended = false): BoardEvent => ({ kind: "trip", id: name, name, start, end, ended });
test("board event favors live, then upcoming, then a recent final", () => {
  const entries = [event("Past", "2026-12-01", "2026-12-07", true), event("Next", "2026-12-12", "2026-12-13"), event("Live", "2026-12-08", "2026-12-10")];
  assert.equal(chooseBoardEvent(entries, "2026-12-09")?.name, "Live");
  assert.equal(chooseBoardEvent(entries.slice(0, 2), "2026-12-09")?.name, "Next");
  assert.equal(chooseBoardEvent(entries.slice(0, 1), "2026-12-09")?.phase, "recent");
  assert.equal(chooseBoardEvent(entries.slice(0, 1), "2026-12-22"), null);
});

test("upcoming banners start two calendar days before the event", () => {
  const upcoming = { ...event("Next", "2027-01-01", "2027-01-03"), phase: "upcoming" as const };
  assert.equal(showBoardEventBanner(upcoming, "2026-12-29"), false);
  assert.equal(showBoardEventBanner(upcoming, "2026-12-30"), true);
  assert.equal(showBoardEventBanner(upcoming, "2026-12-31"), true);
  assert.equal(showBoardEventBanner({ ...upcoming, phase: "live" }, "2027-01-01"), true);
  assert.equal(showBoardEventBanner({ ...upcoming, phase: "recent" }, "2027-01-04"), true);
  assert.equal(showBoardEventBanner(null, "2026-12-30"), false);
});

test("invalid calendar dates and reversed ranges never outrank real events", () => {
  const events = [event("Impossible", "2026-02-30", "2026-03-01"), event("Reversed", "2026-12-20", "2026-12-01"), event("Real", "2026-12-11", "2026-12-12")];
  assert.equal(chooseBoardEvent(events, "2026-12-09")?.name, "Real");
  assert.equal(chooseBoardEvent(events, "2026-02-30"), null);
});
