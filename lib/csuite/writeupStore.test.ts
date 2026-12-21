import { test } from "node:test";
import assert from "node:assert/strict";
import { storeWriteupWith, type StoreOps } from "./writeupStore.ts";
import type { Writeup } from "./writeup.ts";

// Final review #4: a write-up is saved together with its drafts, or not at all, so the writer can retry.

const writeup: Writeup = {
  date: "2026-12-22", opening: "Morning.", topFive: [], sections: [],
  drafts: [{ agent: "cfo", kind: "note", title: "Cancel add-on", body: "Cancel the unused add-on." }], writerMinutes: 3,
};

function fakeOps(overrides: Partial<StoreOps> = {}) {
  const calls: string[] = [];
  const ops: StoreOps = {
    insertWriteup: async () => { calls.push("writeup"); return "ok"; },
    insertDrafts: async (rows) => { calls.push(`drafts:${rows.length}`); return rows.map((_, i) => `id${i}`); },
    insertEvents: async (rows) => { calls.push(`events:${rows.length}`); return true; },
    deleteWriteup: async () => { calls.push("delete"); },
    emailAlreadySent: async () => false,
    ...overrides,
  };
  return { ops, calls };
}

test("happy path: write-up, then all drafts in one go, then their history", async () => {
  const { ops, calls } = fakeOps();
  assert.deepEqual(await storeWriteupWith(ops, writeup), { status: "stored", emailAlreadySent: false });
  assert.deepEqual(calls, ["writeup", "drafts:1", "events:1"]);
});

test("if the drafts can't be saved, the write-up is removed and the writer is told to retry", async () => {
  const { ops, calls } = fakeOps({ insertDrafts: async () => null });
  assert.deepEqual(await storeWriteupWith(ops, writeup), { status: "failed" });
  assert.ok(calls.includes("delete"));
});

test("a second write-up the same day is refused and nothing else happens", async () => {
  const { ops, calls } = fakeOps({ insertWriteup: async () => "duplicate" });
  assert.deepEqual(await storeWriteupWith(ops, writeup), { status: "already_received" });
  assert.deepEqual(calls, []);
});
