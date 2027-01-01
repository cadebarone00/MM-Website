import { test } from "node:test";
import assert from "node:assert/strict";
import { shadowDiffs } from "./shadow.ts";
import type { SettleFacts } from "./facts.ts";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const card = (over: number) => PAR.map((p) => p + over);
const facts = (cards: Record<string, (number | null)[]>, finished = true): SettleFacts => ({ rounds: [{ finished, par: PAR, cards }] });
const line = (id: string, n: number, chances: number[], done?: boolean) => ({ key: `roundScore:0:${id}:${n}`, outcomes: ["over", "under"], chances, ...(done ? { done } : {}) });
const low = (ids: string[], chances: number[], done?: boolean) => ({ key: "lowRoundToday:r0", outcomes: ids, ids, chances, ...(done ? { done } : {}) });

test("they agree: nothing to report", () => {
  const F = facts({ a: card(0), b: card(1) });
  assert.deepEqual(shadowDiffs([line("a", 71.5, [1, 0], true), line("b", 95.5, [0, 1], true), low(["a", "b"], [1, 0], true)], F), []);
});

test("a round still being played: neither has decided, nothing to report", () => {
  assert.deepEqual(shadowDiffs([line("a", 71.5, [0.8, 0.2])], facts({ a: card(0) }, false)), []);
});

test("a sit-out: today leaves the round open forever; the settler refunds his line and decides low round among those who played", () => {
  const F = facts({ b: card(1), c: card(2) }); // "a" sat out
  const diffs = shadowDiffs([line("a", 71.5, [0.6, 0.4]), line("b", 89.5, [0.5, 0.5]), low(["a", "b", "c"], [0.7, 0.2, 0.1])], F);
  assert.deepEqual(diffs, [
    { key: "roundScore:0:a:71.5", today: "open", settler: "refund" },
    { key: "roundScore:0:b:89.5", today: "open", settler: [1, 0] },
    { key: "lowRoundToday:r0", today: "open", settler: [0, 1, 0] },
  ]);
});

test("decided differently: both are listed with what each says", () => {
  const F = facts({ a: card(0), b: card(1) });
  assert.deepEqual(shadowDiffs([low(["a", "b"], [0, 1], true)], F), [{ key: "lowRoundToday:r0", today: [0, 1], settler: [1, 0] }]);
  // Today decided it but the settler says the round isn't finished (cards not submitted): also a difference.
  assert.deepEqual(shadowDiffs([low(["a", "b"], [1, 0], true)], facts({ a: card(0), b: card(1) }, false)), [{ key: "lowRoundToday:r0", today: [1, 0], settler: "open" }]);
});

test("pools the settler doesn't cover are never reported", () => {
  assert.deepEqual(shadowDiffs([{ key: "teamWinner", outcomes: ["x", "y"], chances: [1, 0], done: true }], facts({ a: card(0) })), []);
});

test("it never throws into the odds refresh", () => {
  assert.deepEqual(shadowDiffs([line("a", 71.5, [1, 0], true)], null as unknown as SettleFacts), []);
  assert.deepEqual(shadowDiffs(null as unknown as [], facts({})), []);
});
