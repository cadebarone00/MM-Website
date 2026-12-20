import assert from "node:assert/strict";
import test from "node:test";
import type { TripSetupSnapshot } from "../platform/savedTripSetup.ts";
import { createSaver, FOCUS_REREAD_FLOOR_MS, rereadDue, rereadWait, type SendReply } from "./tripSetupSaver.ts";

type Call = { url: string; init?: RequestInit };
type Reply = SendReply;

const basis = { startDate: "2027-05-01", endDate: "2027-05-03", rounds: [] } as unknown as TripSetupSnapshot["basis"];
const snap = (values: Record<string, unknown>, revision: number): TripSetupSnapshot => ({ values, revision, basis, available: true });

function setup(replies: Array<Reply | Error | (() => Promise<Reply>)>, opts: { local?: boolean; values?: Record<string, unknown>; revision?: number } = {}) {
  const calls: Call[] = [];
  let changes = 0;
  const queue = [...replies];
  const send = async (url: string, init?: RequestInit): Promise<SendReply> => {
    calls.push({ url, init });
    const next = queue.shift();
    if (!next) throw new Error("no reply queued");
    if (next instanceof Error) throw next;
    return typeof next === "function" ? next() : next;
  };
  const saver = createSaver({ tripId: "t1", snapshot: snap(opts.values ?? { a: 1 }, opts.revision ?? 5), send, local: opts.local, onChange: () => { changes++; } });
  return { saver, calls, changes: () => changes };
}
const sent = (call: Call) => JSON.parse(String(call.init?.body));

test("a save sends latest + patch with the current revision, then keeps the new revision", async () => {
  const { saver, calls } = setup([{ status: 200, body: { ok: true, revision: 6 } }]);
  const outcome = await saver.save((latest) => ({ ...latest, b: 2 }));
  assert.deepEqual(outcome, { kind: "saved", revision: 6 });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "/api/golf-trips/t1/setup");
  assert.equal(calls[0].init?.method, "PUT");
  const body = sent(calls[0]);
  assert.deepEqual(body.values, { a: 1, b: 2 });
  assert.equal(body.revision, 5);
  assert.equal(typeof body.writeId, "string");
  assert.deepEqual(saver.values(), { a: 1, b: 2 });
  assert.equal(saver.revision(), 6);
  assert.equal(saver.busy(), false);
});

test("two saves at once: the second is refused as busy and send is called once", async () => {
  let release: (r: Reply) => void = () => {};
  const { saver, calls } = setup([() => new Promise<Reply>((resolve) => { release = resolve; })]);
  const first = saver.save(() => ({ b: 2 }));
  assert.equal(saver.busy(), true);
  assert.deepEqual(await saver.save(() => ({ c: 3 })), { kind: "busy" });
  release({ status: 200, body: { ok: true, revision: 6 } });
  assert.equal((await first).kind, "saved");
  assert.equal(calls.length, 1);
  assert.equal(saver.busy(), false);
});

test("a conflict stops the saver: later saves send nothing", async () => {
  const { saver, calls } = setup([{ status: 409, body: { error: "Out of date", code: "conflict" } }]);
  const outcome = await saver.save(() => ({ b: 2 }));
  assert.equal(outcome.kind, "conflict");
  assert.equal(saver.stopped(), true);
  const again = await saver.save(() => ({ c: 3 }));
  assert.equal(again.kind, "conflict");
  assert.equal(calls.length, 1);
  assert.deepEqual(saver.values(), { a: 1 });
  assert.equal(saver.revision(), 5);
});

test("a locked or refused reply keeps the old values and revision and can save again", async () => {
  const { saver, calls } = setup([
    { status: 409, body: { error: "Round started", code: "locked" } },
    { status: 403, body: { error: "Not allowed", code: "forbidden" } },
    { status: 200, body: { ok: true, revision: 6 } },
  ]);
  const locked = await saver.save(() => ({ b: 2 }));
  assert.equal(locked.kind, "locked");
  assert.deepEqual(saver.values(), { a: 1 });
  assert.equal(saver.revision(), 5);
  assert.equal(saver.stopped(), false);
  const refused = await saver.save(() => ({ b: 2 }));
  assert.equal(refused.kind, "refused");
  assert.equal(saver.stopped(), false);
  const ok = await saver.save(() => ({ b: 2 }));
  assert.equal(ok.kind, "saved");
  assert.equal(sent(calls[2]).revision, 5);
  assert.equal(saver.revision(), 6);
});

test("a 401 reports signed-out with 'Sign in again to save.' and keeps the old values", async () => {
  const { saver } = setup([{ status: 401, body: null }]);
  const outcome = await saver.save(() => ({ b: 2 }));
  assert.deepEqual(outcome, { kind: "signed-out", message: "Sign in again to save." });
  assert.deepEqual(saver.values(), { a: 1 });
  assert.equal(saver.revision(), 5);
  assert.equal(saver.stopped(), false);
});

test("a thrown send reports failed", async () => {
  const { saver } = setup([new Error("network down")]);
  const outcome = await saver.save(() => ({ b: 2 }));
  assert.equal(outcome.kind, "failed");
  assert.equal(saver.busy(), false);
  assert.deepEqual(saver.values(), { a: 1 });
  assert.equal(saver.revision(), 5);
});

test("build returning null sends nothing and reports nothing", async () => {
  const { saver, calls } = setup([]);
  assert.deepEqual(await saver.save(() => null), { kind: "nothing" });
  assert.equal(calls.length, 0);
  assert.equal(saver.busy(), false);
});

test("local mode never calls send and applies the patch", async () => {
  const { saver, calls } = setup([], { local: true });
  const outcome = await saver.save((latest) => ({ ...latest, b: 2 }));
  assert.deepEqual(outcome, { kind: "saved", revision: 6 });
  assert.equal(calls.length, 0);
  assert.deepEqual(saver.values(), { a: 1, b: 2 });
  assert.equal(saver.revision(), 6);
  assert.equal(await saver.refresh(), false);
  assert.equal(calls.length, 0);
});

test("refresh replaces values and revision, and is skipped while a save is running", async () => {
  const fresh = snap({ a: 9 }, 8);
  const { saver, calls } = setup([{ status: 200, body: fresh }]);
  assert.equal(await saver.refresh(), true);
  assert.equal(calls[0].url, "/api/golf-trips/t1/setup");
  assert.equal((calls[0].init as RequestInit).cache, "no-store");
  assert.deepEqual(saver.values(), { a: 9 });
  assert.equal(saver.revision(), 8);

  // Identical reply: nothing changed.
  const same = setup([{ status: 200, body: snap({ a: 1 }, 5) }]);
  assert.equal(await same.saver.refresh(), false);

  // Skipped while saving.
  let release: (r: Reply) => void = () => {};
  const busy = setup([() => new Promise<Reply>((resolve) => { release = resolve; })]);
  const running = busy.saver.save(() => ({ b: 2 }));
  assert.equal(await busy.saver.refresh(), false);
  assert.equal(busy.calls.length, 1);
  release({ status: 200, body: { ok: true, revision: 6 } });
  await running;
});

test("a Set in the values survives the round trip (setupEncode / setupDecode)", async () => {
  // The initial snapshot crossed the server to client boundary as JSON, so it holds { $set } objects.
  const { saver, calls } = setup([{ status: 200, body: { ok: true, revision: 6 } }], { values: { days: { $set: [1, 2] } } });
  assert.ok(saver.values().days instanceof Set);
  assert.deepEqual([...(saver.values().days as Set<number>)], [1, 2]);
  await saver.save((latest) => ({ ...latest, extra: new Set(["x"]) }));
  const body = sent(calls[0]);
  assert.deepEqual(body.values.days, { $set: [1, 2] });
  assert.deepEqual(body.values.extra, { $set: ["x"] });
  assert.ok(saver.values().extra instanceof Set);
});

test("adopt takes a snapshot only when its revision is higher, and updates basis", async () => {
  const { saver, changes } = setup([]);
  assert.equal(saver.adopt(snap({ a: 2 }, 5)), false);
  assert.equal(saver.adopt(snap({ a: 2 }, 4)), false);
  assert.deepEqual(saver.values(), { a: 1 });
  const newBasis = { startDate: "2027-06-01", endDate: "2027-06-02", rounds: [] } as unknown as TripSetupSnapshot["basis"];
  const before = changes();
  assert.equal(saver.adopt({ values: { a: { $set: [3] } }, revision: 6, basis: newBasis, available: true }), true);
  assert.equal(saver.revision(), 6);
  assert.ok(saver.values().a instanceof Set);
  assert.equal(saver.basis(), newBasis);
  assert.equal(changes(), before + 1);
});

test("a refresh that was pending while a save completed does not overwrite the saved values or revision", async () => {
  let releaseRead: (r: Reply) => void = () => {};
  const { saver, calls } = setup([
    () => new Promise<Reply>((resolve) => { releaseRead = resolve; }),
    { status: 200, body: { ok: true, revision: 6 } },
    { status: 200, body: { ok: true, revision: 7 } },
  ]);
  const reading = saver.refresh();
  assert.equal((await saver.save(() => ({ b: 2 }))).kind, "saved");
  releaseRead({ status: 200, body: snap({ a: 1 }, 5) });
  assert.equal(await reading, false);
  assert.deepEqual(saver.values(), { a: 1, b: 2 });
  assert.equal(saver.revision(), 6);
  assert.equal((await saver.save(() => ({ c: 3 }))).kind, "saved");
  assert.equal(sent(calls[2]).revision, 6);
  assert.equal(saver.stopped(), false);
});

test("a refresh reply with a lower revision or no basis is ignored", async () => {
  const { saver } = setup([
    { status: 200, body: snap({ a: 0 }, 4) },
    { status: 200, body: { values: { a: 9 }, revision: 9 } },
  ]);
  assert.equal(await saver.refresh(), false);
  assert.equal(await saver.refresh(), false);
  assert.deepEqual(saver.values(), { a: 1 });
  assert.equal(saver.revision(), 5);
});

test("adopt is refused while a save is running, so the saved values are not lost", async () => {
  let release: (r: Reply) => void = () => {};
  const { saver } = setup([() => new Promise<Reply>((resolve) => { release = resolve; })]);
  const running = saver.save(() => ({ b: 2 }));
  assert.equal(saver.adopt(snap({ z: 1 }, 9)), false);
  release({ status: 200, body: { ok: true, revision: 6 } });
  await running;
  assert.deepEqual(saver.values(), { a: 1, b: 2 });
  assert.equal(saver.revision(), 6);
});

test("re-reads: the minute timer always may; a window focus only 15 seconds or more after the last re-read", () => {
  const last = 1_000_000;
  assert.equal(rereadDue("timer", last + 1_000, last), true);
  assert.equal(rereadDue("focus", last + 1_000, last), false);
  assert.equal(rereadDue("focus", last + 14_999, last), false);
  assert.equal(rereadDue("focus", last + 15_000, last), true);
  // Never re-read yet.
  assert.equal(rereadDue("focus", last, Number.NEGATIVE_INFINITY), true);
});

test("re-read wait: how long until a re-read is allowed again, 0 when it is allowed now", () => {
  const last = 1_000_000;
  // A focus 1 second after the last re-read waits out the other 14 seconds of the floor.
  assert.equal(rereadWait(last + 1_000, last), 14_000);
  assert.equal(rereadWait(last + 14_999, last), 1);
  assert.equal(rereadWait(last + 15_000, last), 0);
  assert.equal(rereadWait(last + 60_000, last), 0);
  assert.equal(rereadWait(last, Number.NEGATIVE_INFINITY), 0);
  // The floor can be given.
  assert.equal(rereadWait(last + 1_000, last, 5_000), 4_000);
  assert.equal(rereadWait(last + 1_000, last), FOCUS_REREAD_FLOOR_MS - 1_000);
});
