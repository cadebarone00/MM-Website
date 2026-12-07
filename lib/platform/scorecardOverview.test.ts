import { test } from "node:test";
import assert from "node:assert/strict";
import { scorecardOverview } from "./scorecardOverview";

test("summary reports only entered scores in the selected nine, including a partial round", () => {
  const par = Array(18).fill(4);
  const strokes = Array<number | null>(18).fill(null);
  strokes[0] = 8; strokes[9] = 3; strokes[11] = 5;
  assert.deepEqual(scorecardOverview(strokes, par, [9, 18]), { thru: 2, toPar: 0, total: 8, holes: 9 });
  assert.deepEqual(scorecardOverview(Array(18).fill(null), par, [0, 18]), { thru: 0, toPar: null, total: null, holes: 18 });
});
