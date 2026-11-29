import { test } from "node:test";
import assert from "node:assert/strict";
import { serializedWrites } from "./serializedWrites.ts";

test("device writes run in order even when the first write is slow", async () => {
  let release!: () => void;
  const first = new Promise<void>(resolve => { release = resolve; });
  const saved: number[] = [];
  const write = serializedWrites(async (value: number) => { if (value === 1) await first; saved.push(value); });
  const a = write(1), b = write(2);
  await Promise.resolve();
  assert.deepEqual(saved, []);
  release(); await Promise.all([a, b]);
  assert.deepEqual(saved, [1, 2]);
});

test("failed writes are surfaced and do not prevent a later retry", async () => {
  const saved: number[] = [];
  const write = serializedWrites(async (value: number) => { if (value === 1) throw new Error("storage failed"); saved.push(value); });
  await assert.rejects(write(1), /storage failed/);
  await write(2);
  assert.deepEqual(saved, [2]);
});
