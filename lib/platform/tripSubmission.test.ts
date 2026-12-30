import { test } from "node:test";
import assert from "node:assert/strict";
import { cardVersion, submissionCheck, submitRefusal, submitResultFromJson, submitBodyFrom } from "./tripSubmission.ts";
import type { HoleScoreEntry, TripRoundScoring } from "./tripScoring.ts";

const ME = "11111111-1111-4111-8111-111111111111", ATT = "22222222-2222-4222-8222-222222222222", G = "33333333-3333-4333-8333-333333333333";
const own = (hole: number, strokes: number | null, extra: Partial<HoleScoreEntry> = {}): HoleScoreEntry => ({ scoredProfileId: ME, enteredByProfileId: ME, hole, strokes, putts: 2, fairway: "center", green: "center", penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: "t", version: 1, ...extra });
const att = (hole: number, strokes: number | null, version = 1): HoleScoreEntry => ({ scoredProfileId: ME, enteredByProfileId: ATT, hole, strokes, putts: null, fairway: null, green: null, penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: "t", version });
const holes = Array.from({ length: 18 }, (_, i) => i + 1);
const scoring = (entries: HoleScoreEntry[], submittedAt: string | null = null): TripRoundScoring => ({ roundId: "r", roundNumber: 1, entries,
  groups: [{ id: G, groupNumber: 1, lockedAt: "x", players: [
    { profileId: ME, displayName: "Cade", playOrder: 1, side: null, attesterProfileId: ATT, submittedAt },
    { profileId: ATT, displayName: "Jake", playOrder: 2, side: null, attesterProfileId: ME, submittedAt: null }] }] });
const full = () => [...holes.map((h) => own(h, 4)), ...holes.map((h) => att(h, 4))];

test("a complete card matching the attester on all 18 can be submitted", () => {
  assert.deepEqual(submissionCheck(scoring(full()), ME, ME), { ok: true });
});

test("only the golfer submits their own card", () => {
  assert.deepEqual(submissionCheck(scoring(full()), ATT, ME), { ok: false, reason: "not-yours" });
  assert.deepEqual(submissionCheck(scoring(full()), "stranger", ME), { ok: false, reason: "not-yours" });
});

test("putts cannot exceed strokes on submission", () => {
  const entries = full().map(e => e.enteredByProfileId === ME && e.hole === 1 ? { ...e, putts: 5 } : e);
  assert.deepEqual(submissionCheck(scoring(entries), ME, ME), { ok: false, reason: "inconsistent", holes: [1] });
});

test("incomplete: a missing score or stat on any hole names the holes", () => {
  const entries = full()
    .filter((e) => !(e.enteredByProfileId === ME && e.hole === 18))
    .map((e) => e.enteredByProfileId === ME && e.hole === 7 ? { ...e, putts: null } : e);
  assert.deepEqual(submissionCheck(scoring(entries), ME, ME), { ok: false, reason: "incomplete", holes: [7, 18] });
});

test("mismatched: my strokes vs my attester's, or a hole the attester hasn't entered", () => {
  const entries = full().map((e) => e.enteredByProfileId === ATT && e.hole === 5 ? { ...e, strokes: 5 } : e).filter((e) => !(e.enteredByProfileId === ATT && e.hole === 9));
  assert.deepEqual(submissionCheck(scoring(entries), ME, ME), { ok: false, reason: "mismatch", holes: [5, 9] });
});

test("Step 6: a reopened card says when the attester hasn't re-attested a corrected hole, separately from a real mismatch", () => {
  // Approval cleared the attester's hole 3 and 7; hole 7 has been re-attested, hole 3 hasn't.
  const entries = [...holes.map((h) => own(h, 4)), ...holes.map((h) => att(h, h === 3 ? null : 4))];
  assert.deepEqual(submissionCheck(scoring(entries), ME, ME, [3, 7]), { ok: false, reason: "unattested", holes: [3] });
  // Re-attested with a different number: that's a real mismatch, with the existing message.
  const differs = [...holes.map((h) => own(h, 4)), ...holes.map((h) => att(h, h === 3 ? 5 : 4))];
  assert.deepEqual(submissionCheck(scoring(differs), ME, ME, [3, 7]), { ok: false, reason: "mismatch", holes: [3] });
  // Outside a correction an empty attester hole stays a mismatch, as before.
  assert.deepEqual(submissionCheck(scoring(entries), ME, ME), { ok: false, reason: "mismatch", holes: [3] });
  assert.match(submitRefusal({ status: "rejected", reason: "unattested", holes: [3], scoring: null }), /hasn't re-attested hole 3 for this correction/);
  assert.match(submitRefusal({ status: "rejected", reason: "mismatch", holes: [3], scoring: null }), /doesn't match yours on hole 3/);
  assert.equal(submitResultFromJson({ status: "rejected", reason: "unattested", holes: [3, 7], scoring: null })?.status, "rejected", "the server's new reason is accepted");
});

test("already submitted is not an error to re-check (the server answers it idempotently)", () => {
  assert.deepEqual(submissionCheck(scoring(full(), "2027-04-11T20:00:00Z"), ME, ME), { ok: true, alreadySubmitted: true });
});

test("the card version moves whenever my row or my attester's row for me changes, and nothing else", () => {
  const base = cardVersion(scoring(full()), ME);
  assert.equal(base, 36);
  assert.equal(cardVersion(scoring(full().map((e) => e.enteredByProfileId === ATT && e.hole === 3 ? { ...e, version: 2 } : e)), ME), 37);
  const other: HoleScoreEntry = { ...att(1, 4), scoredProfileId: ATT, enteredByProfileId: ME, version: 9 };
  assert.equal(cardVersion(scoring([...full(), other]), ME), 36, "my entries for my attestee aren't on my card");
});

test("the submit body carries who the phone thinks is signed in and the version it verified", () => {
  assert.deepEqual(submitBodyFrom(G, ME, 36), { groupId: G, golferProfileId: ME, expectedProfileId: ME, cardVersion: 36 });
});

test("the server's submit answer is checked", () => {
  assert.deepEqual(submitResultFromJson({ status: "submitted", submittedAt: "2027-04-11T20:00:00Z", scoring: null }), { status: "submitted", submittedAt: "2027-04-11T20:00:00Z", scoring: null });
  assert.deepEqual(submitResultFromJson({ status: "rejected", reason: "stale", holes: [], scoring: null }), { status: "rejected", reason: "stale", holes: [], scoring: null });
  assert.equal(submitResultFromJson({ status: "maybe" }), null);
  assert.equal(submitResultFromJson({ status: "rejected", reason: "because" }), null);
});

test("a par 3 needs no fairway when the round's pars are confirmed; without pars every hole asks for one", () => {
  const pars = Array.from({ length: 18 }, (_, i) => (i === 2 ? 3 : 4));
  const entries = [...holes.map((h) => own(h, 4, h === 3 || h === 5 ? { fairway: null } : {})), ...holes.map((h) => att(h, 4))];
  const withPars = { ...scoring(entries), pars: { pars } } as TripRoundScoring;
  assert.deepEqual(submissionCheck(withPars, ME, ME), { ok: false, reason: "incomplete", holes: [5] });
  assert.deepEqual(submissionCheck(scoring(entries), ME, ME), { ok: false, reason: "incomplete", holes: [3, 5] });
});

test("card check: my score must match my attester's before submit", async () => {
  const { tripCardCheck } = await import("./tripScoring.ts");
  const blank = () => Array<number | null>(18).fill(null);
  const seat = { submitted: false, attestedForMe: Array(18).fill(4), attesteeOwn: blank() } as never;
  const card = { holes: Array(18).fill(4), opponentHoles: [5, ...Array(17).fill(null)] };
  const ok = { connected: true, pending: false, conflict: false, complete: true };
  const solo = tripCardCheck({ ...(seat as object), attestedForMe: blank() } as never, card, ok, false);
  assert.deepEqual([solo.ready, solo.status], [true, "Ready"]);
  assert.equal(tripCardCheck(seat, card, { ...ok, pending: true }, false).ready, false);
  // No attestee in my seat (nobody for me to keep): only my own row counts.
  const all = tripCardCheck(seat, card, ok);
  assert.deepEqual([all.ready, all.status, all.theirs.waiting, all.attest], [true, "Verified", [1], null]);
  const off = tripCardCheck({ ...(seat as object), attestedForMe: [5, ...Array(17).fill(4)] } as never, card, ok);
  assert.deepEqual([off.ready, off.mine.mismatch, off.status], [false, [1], "Synced"]);
  assert.equal(tripCardCheck(seat, card, { ...ok, pending: true }).status, "Saved locally · Pending sync");
  assert.equal(tripCardCheck(seat, card, { ...ok, connected: false }).ready, false);
  assert.equal(tripCardCheck(seat, card, { ...ok, conflict: true }).status, "Conflict");
  assert.equal(tripCardCheck({ ...(seat as object), submitted: true } as never, card, ok).status, "Submitted");
});


test("attestation disabled needs only a complete own card and its versions", () => {
  const entries = full().filter(e => e.enteredByProfileId === ME);
  const independent = { ...scoring(entries), attestationRequired: false };
  assert.deepEqual(submissionCheck(independent, ME, ME), { ok: true });
  assert.equal(cardVersion(independent, ME), entries.reduce((sum, entry) => sum + entry.version, 0));
  assert.equal(submissionCheck({ ...independent, entries: entries.slice(1) }, ME, ME).ok, false);
  assert.equal(submissionCheck({ ...independent, attestationRequired: true }, ME, ME).ok, false);
});

test("card check, both green (owner 2026-12-30): the card I keep for my player must match theirs too", async () => {
  const { tripCardCheck } = await import("./tripScoring.ts");
  const fours = () => Array<number | null>(18).fill(4);
  const seat = (part: object = {}) => ({ submitted: false, attesteeId: "p2", attestedForMe: fours(), attesteeOwn: fours(), ...part }) as never;
  const card = (opponent = fours()) => ({ holes: fours(), opponentHoles: opponent });
  const ok = { connected: true, pending: false, conflict: false, complete: true };

  const good = tripCardCheck(seat(), card(), ok);
  assert.deepEqual([good.ready, good.status, good.own.done, good.attest?.done], [true, "Verified", true, true]);

  // My row matches, but I have my player at 5 on hole 6 and they have 4: I can't submit.
  const wrong = tripCardCheck(seat(), card(fours().map((s, h) => (h === 5 ? 5 : s))), ok);
  assert.deepEqual([wrong.ready, wrong.own.done, wrong.attest?.mismatch, wrong.status], [false, true, [6], "Synced"]);

  // My player hasn't entered hole 18 yet: grey, and I wait.
  const waiting = tripCardCheck(seat({ attesteeOwn: fours().map((s, h) => (h === 17 ? null : s)) }), card(), ok);
  assert.deepEqual([waiting.ready, waiting.attest?.open], [false, [18]]);

  // My player withdrew: their row is not required, even when it disagrees.
  const out = tripCardCheck(seat(), card(fours().map(() => 9)), ok, true, { attesteeOut: true });
  assert.deepEqual([out.ready, out.attest], [true, null]);

  // A hole of mine still waiting to send is grey even when the last known numbers match.
  const pending = tripCardCheck(seat(), card(), { ...ok, pending: true }, true, { pendingOwn: [3], pendingAttest: [7] });
  assert.deepEqual([pending.ready, pending.own.holes[2], pending.own.holes[3], pending.attest?.holes[6]], [false, "open", "agreed", "open"]);

  // Offline: nothing is green.
  const offline = tripCardCheck(seat(), card(), { ...ok, connected: false });
  assert.deepEqual([offline.ready, offline.own.done, offline.attest?.done], [false, false, false]);

  // Attesting off: no attest row, never red, green = saved.
  const solo = tripCardCheck(seat({ attestedForMe: Array(18).fill(9) }), card(), ok, false);
  assert.deepEqual([solo.ready, solo.attest, solo.own.done, solo.own.mismatch], [true, null, true, []]);
});

test("both green on the server: an attest-mismatch refusal is read and put in words", async () => {
  const { submitResultFromJson, submitRefusal } = await import("./tripSubmission.ts");
  const result = submitResultFromJson({ status: "rejected", reason: "attest-mismatch", holes: [6, 14], scoring: null });
  assert.deepEqual(result, { status: "rejected", reason: "attest-mismatch", holes: [6, 14], scoring: null });
  assert.match(submitRefusal(result as never), /kept for your player don't match their card on hole 6, 14/);
  // A reason this build doesn't know is never read as a success.
  assert.equal(submitResultFromJson({ status: "rejected", reason: "something-new", holes: [] }), null);
});

test("putts must be lower than the score to submit: equal is refused too (owner 2026-12-30)", () => {
  const equal = full().map((e) => (e.hole === 3 && e.enteredByProfileId === ME ? { ...e, strokes: 2, putts: 2 } : e.hole === 3 ? { ...e, strokes: 2 } : e));
  assert.deepEqual(submissionCheck(scoring(equal), ME, ME), { ok: false, reason: "inconsistent", holes: [3] });
  const ace = full().map((e) => (e.hole === 3 && e.enteredByProfileId === ME ? { ...e, strokes: 1, putts: 0 } : e.hole === 3 ? { ...e, strokes: 1 } : e));
  assert.deepEqual(submissionCheck(scoring(ace), ME, ME), { ok: true });
});

test("a round with stats switched off needs only the scores (owner 2026-12-30: it could never be submitted before)", () => {
  const bare = full().map((e) => (e.enteredByProfileId === ME ? { ...e, putts: null, fairway: null, green: null } : e));
  assert.deepEqual(submissionCheck(scoring(bare), ME, ME, [], false), { ok: true });
  assert.equal(submissionCheck(scoring(bare), ME, ME).ok, false, "with stats on, the same card is incomplete");
  assert.deepEqual(submissionCheck(scoring(bare.filter((e) => !(e.hole === 9 && e.enteredByProfileId === ME))), ME, ME, [], false), { ok: false, reason: "incomplete", holes: [9] });
});
