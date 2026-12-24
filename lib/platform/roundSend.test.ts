import { test } from "node:test";
import assert from "node:assert/strict";
import { SEND_MAX, parseRecipients, roundCardFrom, sentToast } from "./roundSend.ts";

const ME = "11111111-1111-1111-1111-111111111111";
const A = "22222222-2222-2222-2222-222222222222";
const B = "33333333-3333-3333-3333-333333333333";
const uuid = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const player = { id: ME, name: "Cade Barone", username: "cade", photoUrl: null };

test("recipients: dupes and me removed, 1 to 20 people, real ids only", () => {
  assert.deepEqual(parseRecipients([A, A, B, ME], ME), [A, B]);
  assert.equal(parseRecipients([], ME), null);
  assert.equal(parseRecipients([ME], ME), null);
  assert.equal(parseRecipients(["nope"], ME), null);
  assert.equal(parseRecipients("x", ME), null);
  assert.equal(parseRecipients(Array.from({ length: SEND_MAX }, (_, i) => uuid(i)), ME)?.length, 20);
  assert.equal(parseRecipients(Array.from({ length: SEND_MAX + 1 }, (_, i) => uuid(i)), ME), null);
});

test("card from a live round: played holes only", () => {
  const card = roundCardFrom({ key: "play:abc", player, saved: null,
    live: { course: "Pebble", status: "live", holes: [{ strokes: 4, par: 4 }, { strokes: 5, par: 4 }, { strokes: 3, par: 3 }, { strokes: null, par: 5 }] } });
  assert.deepEqual(card, { key: "play:abc", player, course: "Pebble", total: 12, toPar: 1, thru: 3, status: "live" });
});

test("card from a saved round: final, to par from its pars", () => {
  const holes = Array.from({ length: 18 }, () => ({ par: 4 }));
  const card = roundCardFrom({ key: "saved:r1", player, live: null, saved: { course_name: "Torrey", total: 76, holes } });
  assert.deepEqual(card, { key: "saved:r1", player, course: "Torrey", total: 76, toPar: 4, thru: 18, status: "final" });
});

test("card: unknown pars → no to par; live beats saved; nothing → null", () => {
  const live = roundCardFrom({ key: "k", player, saved: { course_name: "Old", total: 80, holes: [] },
    live: { course: "New", status: "final", holes: [{ strokes: 4, par: null }] } });
  assert.equal(live?.course, "New");
  assert.equal(live?.toPar, null);
  assert.equal(live?.status, "final");
  assert.equal(roundCardFrom({ key: "k", player, live: null, saved: null }), null);
});

test("sent toast wording", () => {
  assert.equal(sentToast(1, 0), "Sent");
  assert.equal(sentToast(3, 0), "Sent to 3");
  assert.equal(sentToast(2, 1), "Sent to 2. 1 couldn't see this round.");
  assert.equal(sentToast(0, 2), "They can't see this round.");
});
