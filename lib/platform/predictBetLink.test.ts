import assert from "node:assert/strict";
import test from "node:test";
import { decodeBetKey, encodeBetKey, predictBetLink } from "./predictBetLink";
import { safeAppLink } from "../notifications/format";

test("bet keys survive the notification link (names with spaces, accents, |no:, @net)", () => {
  for (const key of ["roundScore:1:Cam Latto:72.5", "individualWinner@net|no:2", "headToHead:today:José:Bo:-1.5", "a", "ab", "abc"]) {
    const code = encodeBetKey(key);
    assert.match(code, /^[A-Za-z0-9_-]+$/);
    assert.equal(decodeBetKey(code), key);
  }
  const link = predictBetLink("11111111-2222-3333-4444-555555555555", "roundScore:1:Cam Latto:72.5", 0);
  assert.equal(safeAppLink(link), link, "allowed in a notification");
  assert.equal(decodeBetKey("bad!"), null);
});
