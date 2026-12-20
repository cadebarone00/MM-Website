import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadOfficialModel, officialModel } from "./officialModel";

const DYE = "8d216375-78d5-4c7a-aaa2-a70a947c7834";
test("the real list makes Pete Dye a scenery course and anything else a kit course", () => {
  const list = JSON.parse(readFileSync("public/course-3d/courses.json", "utf8"));
  assert.deepEqual(officialModel(list, DYE), { kind: "scenery", folder: "pete-dye" });
  assert.deepEqual(officialModel(list, "00000000-0000-0000-0000-000000000000"), { kind: "kit" });
  assert.deepEqual(officialModel(list, `maroon:${DYE}`), { kind: "scenery", folder: "pete-dye" });
});
test("an unusable list is null, never kit", () => {
  for (const bad of [null, undefined, "x", 3, []]) assert.equal(officialModel(bad, DYE), null);
});
test("a folder with odd characters is not trusted: the list is unusable for that course", () => {
  assert.equal(officialModel({ [DYE]: "../secret" }, DYE), null);
  assert.equal(officialModel({ [DYE]: 7 }, DYE), null);
  assert.deepEqual(officialModel({ toString: "x" }, "toString"), { kind: "scenery", folder: "x" }); // own keys only
  assert.deepEqual(officialModel({}, "toString"), { kind: "kit" });
});
test("loading: a failed fetch, a 404 and bad JSON are all null", async () => {
  const reply = (ok: boolean, body: string) => (async () => ({ ok, json: async () => JSON.parse(body) })) as unknown as typeof fetch;
  assert.equal(await loadOfficialModel(DYE, (async () => { throw new Error("offline"); }) as unknown as typeof fetch), null);
  assert.equal(await loadOfficialModel(DYE, reply(false, "{}")), null);
  assert.equal(await loadOfficialModel(DYE, reply(true, "not json")), null);
  assert.deepEqual(await loadOfficialModel(DYE, reply(true, `{"${DYE}":"pete-dye"}`)), { kind: "scenery", folder: "pete-dye" });
});
