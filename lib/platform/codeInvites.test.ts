import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanInviteCode, codeInviteEmail, emailsFrom, isInviteCode, joinPath } from "./codeInvites.ts";
import { tripJoinValue, tripJoinValueFromText } from "./golfTripJoinLinks.ts";

test("each kind's code opens its own Join page", () => {
  assert.equal(joinPath("round", "K7Q4MZ"), "/rounds/join?code=K7Q4MZ");
  assert.equal(joinPath("trip", "K7Q4MZ"), "/golf-trips/join/K7Q4MZ");
  assert.equal(joinPath("tourney", "K7Q4MZ"), "/tournaments/code/join?code=K7Q4MZ");
  assert.equal(joinPath("league", "K7Q4MZ"), "/leagues/join?code=K7Q4MZ");
  assert.equal(cleanInviteCode(" k7q-4mz "), "K7Q4MZ");
  assert.ok(isInviteCode("K7Q4MZ"));
  for (const bad of ["K7Q4M", "K7Q4MZZ", "O7Q4MZ", "k7q4mz", "", null]) assert.ok(!isInviteCode(bad), String(bad));
});

test("email addresses: commas, spaces or new lines between them; duplicates and non-emails dropped; up to 50", () => {
  assert.deepEqual(emailsFrom("A@x.com, b@y.org\nc@z.io;  a@x.com  not-an-email @nope"), ["a@x.com", "b@y.org", "c@z.io"]);
  assert.equal(emailsFrom(Array.from({ length: 60 }, (_, i) => `p${i}@x.com`).join(",")).length, 50);
  assert.deepEqual(emailsFrom(""), []);
});

test("the email: who invited you, the code in big letters, a Join button to this kind's page; names are escaped", () => {
  const email = codeInviteEmail("league", { name: "Thursday <League>", code: "LG7K2Q", sender: "Cam" }, "https://themaroon.site");
  assert.equal(email.subject, "Cam invited you to Thursday <League> on Balata");
  assert.match(email.html, /LG7-K2Q/);
  assert.match(email.html, /https:\/\/themaroon\.site\/leagues\/join\?code=LG7K2Q/);
  assert.match(email.html, /Thursday &lt;League&gt;/);
  assert.ok(!email.html.includes("<League>"));
  assert.match(email.text, /Your code: LG7-K2Q/);
  assert.match(email.text, /go to Leagues and enter the code/);
  assert.match(codeInviteEmail("round", { name: "Pebble", code: "K7Q4MZ", sender: null }, "https://x.site").subject, /^Someone invited you/);
});

test("the trip's join page takes only the Trip link (<TRIPID>-<key>); old codes and 30-minute links are refused", () => {
  const key = "a".repeat(32);
  assert.equal(tripJoinValue(`a1b2c3d4-${key}`), `A1B2C3D4-${key}`);
  assert.equal(tripJoinValueFromText(`https://www.balata.app/golf-trips/join/A1B2C3D4-${key}/`), `A1B2C3D4-${key}`);
  assert.equal(tripJoinValueFromText(`  A1B2C3D4-${key}  `), `A1B2C3D4-${key}`);
  for (const bad of ["", null, undefined, "short", "K7Q4MZ", "k7q-4mz", key, `ZZZZZZZZ-${key}`, "A1B2C3D4-short"]) assert.equal(tripJoinValue(bad), null, String(bad));
});
