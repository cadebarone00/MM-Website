import { test } from "node:test";
import { strict as assert } from "node:assert";
import { aroundWorldResult } from "./aroundWorld.ts";
test("Around the World awards medals and Balata 100 at the correct scores", () => {
  assert.equal(aroundWorldResult(5)?.medal, "No medal");
  assert.equal(aroundWorldResult(6)?.medal, "Bronze");
  assert.equal(aroundWorldResult(7)?.medal, "Bronze");
  assert.equal(aroundWorldResult(8)?.medal, "Silver");
  assert.equal(aroundWorldResult(9)?.medal, "Gold");
  assert.equal(aroundWorldResult(9)?.mastered, false);
  assert.equal(aroundWorldResult(10)?.medal, "Balata 100");
  assert.equal(aroundWorldResult(10)?.mastered, true);
  for (const invalid of [-1, 11, 1.5, NaN]) assert.equal(aroundWorldResult(invalid), null);
});
