import assert from "node:assert/strict";
import { test } from "node:test";
import { boxesOf, familiesOf, familyWith } from "./predictFamilies.ts";

const g = (...bets: string[]) => bets.map((bet) => ({ bet }));
const labels = (bets: string[], lines?: string) => familiesOf(g(...bets), lines).map((f) => [f.title, f.options.map((o) => o.label)]);

test("Birdies & Doubles and Stats hold the props that belong together", () => {
  assert.deepEqual(labels(["birdies", "doubles", "greensLeader", "fairwaysLeader", "puttsLeader", "tripStats", "frontNine"]),
    [["Birdies & Doubles", ["Birdies Or Better", "Doubles"]], ["Stats", ["Greens", "Putts", "Fairways", "3-Putts"]]]);
});

test("an option without bets is left out; a card with none isn't shown", () => {
  assert.deepEqual(labels(["birdies", "puttsLeader"]), [["Birdies & Doubles", ["Birdies Or Better"]], ["Stats", ["Putts"]]]);
  assert.deepEqual(labels(["frontNine"]), []);
  assert.deepEqual(labels(["roundDoubles"]), [["Birdies & Doubles", ["Doubles"]]], "the player lines stand in");
  assert.deepEqual(labels(["tripStats"], "Totals"), [["Stats", ["Totals"]]]);
});

test("each shared card shows once, in its first bet's place, on the picked option", () => {
  const groups = g("birdies", "doubles", "greensLeader", "puttsLeader", "frontNine"), families = familiesOf(groups);
  const shown = (picked: Record<string, string>) => boxesOf(groups, families, picked).map((b) => [b.family?.id ?? null, b.group.bet]);
  assert.deepEqual(shown({}), [["birdiesDoubles", "birdies"], ["stats", "greensLeader"], [null, "frontNine"]]);
  assert.deepEqual(shown({ birdiesDoubles: "doubles", stats: "gone" }), [["birdiesDoubles", "doubles"], ["stats", "greensLeader"], [null, "frontNine"]], "a pick that's gone falls back to the first");
  assert.equal(familyWith(families, "puttsLeader")?.id, "stats");
  assert.equal(familyWith(families, "frontNine"), undefined);
});
