import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreQc, type ChecklistItem, type QcInput } from "./qcScore.ts";

// QC: the quality of our app, out of 100, from a fixed points list (design 6.1):
// Apple must-haves 35, launch checklist 25, crashes and errors 20, dates met 10, release notes accurate 10.

const item = (slug: string, grp: "apple" | "launch", done: boolean, dueDate: string | null = "2026-12-27"): ChecklistItem =>
  ({ slug, grp, label: `Item ${slug}`, dueDate, done });

const allDone: QcInput = {
  today: "2026-12-22",
  checklist: [item("a1", "apple", true), item("a2", "apple", true), item("l1", "launch", true)],
  errors24h: 0,
  releaseLines: { total: 4, confirmed: 4 },
};
const group = (input: QcInput, key: string) => scoreQc(input).groups.find((g) => g.key === key)!;

test("everything done, no errors, every release line confirmed = 100 with nothing to fix", () => {
  const result = scoreQc(allDone);
  assert.equal(result.score, 100);
  assert.equal(result.max, 100);
  for (const g of result.groups) assert.equal(g.points, g.max);
  assert.deepEqual(result.toHundred, []);
});

test("6 of 8 Apple must-haves done = 26 of 35 points", () => {
  const apple = Array.from({ length: 8 }, (_, i) => item(`a${i}`, "apple", i < 6));
  assert.equal(group({ ...allDone, checklist: apple }, "apple").points, 26);
});

test("no error count yet = 0 points, labeled needs a number", () => {
  const g = group({ ...allDone, errors24h: null }, "errors");
  assert.equal(g.points, 0);
  assert.equal(g.needsNumber, true);
  assert.match(g.lost[0], /needs a number/);
});

test("errors: 6 in a day = 10 points, 26 = 0 points", () => {
  assert.equal(group({ ...allDone, errors24h: 6 }, "errors").points, 10);
  assert.equal(group({ ...allDone, errors24h: 26 }, "errors").points, 0);
});

test("two overdue unfinished items lose 4 date points; an item due today is not overdue", () => {
  const checklist = [item("a1", "apple", false, "2026-12-20"), item("l1", "launch", false, "2026-12-27"), item("l2", "launch", false, "2026-12-28")];
  assert.equal(group({ ...allDone, today: "2026-12-28", checklist }, "dates").points, 6);
});

test("release notes: no build yet = full 10; 1 of 4 confirmed = 3", () => {
  assert.equal(group({ ...allDone, releaseLines: null }, "releases").points, 10);
  assert.equal(group({ ...allDone, releaseLines: { total: 4, confirmed: 1 } }, "releases").points, 3);
});

test("the written reasons read like a person wrote them: no long dashes or dot separators", () => {
  const result = scoreQc({ today: "2026-12-28", checklist: [item("a1", "apple", false, "2026-12-20")], errors24h: null, releaseLines: { total: 2, confirmed: 0 } });
  const words = [...result.groups.flatMap((g) => g.lost), ...result.toHundred];
  assert.ok(words.length > 0);
  for (const sentence of words) assert.doesNotMatch(sentence, /[—·]/);
  assert.ok(result.toHundred.length <= 5);
});
