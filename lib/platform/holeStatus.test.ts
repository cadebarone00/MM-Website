import { test } from "node:test";
import assert from "node:assert/strict";
import { attestStatus, chipStatus, rowStatus, rowStatusLine, savedStatus, type HoleStatus } from "./holeStatus.ts";

const all = (status: HoleStatus): HoleStatus[] => Array(18).fill(status);

test("attestStatus: green only when sent and both phones agree", () => {
  assert.equal(attestStatus(4, 4, true), "agreed");
  assert.equal(attestStatus(4, 5, true), "mismatch");
  assert.equal(attestStatus(4, null, true), "open"); // the other phone isn't in yet
  assert.equal(attestStatus(null, 4, true), "open"); // I haven't entered it
  assert.equal(attestStatus(4, 4, false), "open"); // mine isn't sent yet
  assert.equal(attestStatus(4, 5, false), "open");
});

test("savedStatus: no attesting, never red", () => {
  assert.equal(savedStatus(4, true), "agreed");
  assert.equal(savedStatus(4, false), "open");
  assert.equal(savedStatus(null, true), "open");
});

test("rowStatus only judges holes in range", () => {
  const s = all("open");
  for (let h = 0; h < 9; h++) s[h] = "agreed";
  assert.equal(rowStatus(s, [0, 9]).done, true);
  assert.equal(rowStatus(s, [0, 18]).done, false);
  assert.deepEqual(rowStatus(s, [0, 18]).open.slice(0, 2), [10, 11]);
  // The back nine of a front-nine round never shows a colour, whatever was passed in.
  assert.equal(rowStatus(all("mismatch"), [0, 9]).holes[12], "open");
  assert.deepEqual(rowStatus(all("mismatch"), [9, 18]).mismatch[0], 10);
});

test("rowStatusLine", () => {
  assert.deepEqual(rowStatusLine(rowStatus(all("agreed"), [0, 18])), { text: "Verified", tone: "good" });
  const bad = all("agreed"); bad[5] = "mismatch"; bad[13] = "mismatch";
  assert.deepEqual(rowStatusLine(rowStatus(bad, [0, 18])), { text: "Holes 6 and 14 don't match", tone: "bad" });
  const one = all("agreed"); one[5] = "mismatch"; one[2] = "open";
  assert.deepEqual(rowStatusLine(rowStatus(one, [0, 18])), { text: "Hole 6 doesn't match", tone: "bad" });
  const waiting = all("agreed"); waiting[2] = "open"; waiting[3] = "open";
  assert.deepEqual(rowStatusLine(rowStatus(waiting, [0, 18])), { text: "Not finished: holes 3 and 4", tone: "quiet" });
});

test("chipStatus: red beats green, one open row means no colour", () => {
  const good = rowStatus(all("agreed"), [0, 18]);
  const bad = all("agreed"); bad[5] = "mismatch";
  const open = all("agreed"); open[5] = "open";
  assert.equal(chipStatus([], 5), null);
  assert.equal(chipStatus([good, good], 5), "agreed");
  assert.equal(chipStatus([good, rowStatus(bad, [0, 18])], 5), "mismatch");
  assert.equal(chipStatus([good, rowStatus(open, [0, 18])], 5), null);
  assert.equal(chipStatus([rowStatus(open, [0, 18]), rowStatus(bad, [0, 18])], 5), "mismatch");
});
