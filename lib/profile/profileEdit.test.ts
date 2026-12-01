import { test } from "node:test";
import assert from "node:assert/strict";
import { profileEditFromBody, profileHref, profileSetupFromBody, usernameProblem } from "./profileEdit";

test("finish setup needs a name and a username in the right shape", () => {
  assert.deepEqual(profileSetupFromBody({ displayName: " Sam ", username: " samfresh ", playerSlug: "x" }), { ok: true, input: { displayName: "Sam", username: "samfresh" } });
  for (const [body, field] of [[null, "body"], [{ username: "samfresh" }, "displayName"], [{ displayName: "Sam", username: "s" }, "username"], [{ displayName: "Sam", username: "sam fresh" }, "username"]] as const) {
    const r = profileSetupFromBody(body);
    assert.equal(!r.ok && r.field, field, JSON.stringify(body));
  }
});

test("edit takes only name / username / bio, each optional; anything else is ignored", () => {
  assert.deepEqual(profileEditFromBody({ bio: "  Hi  ", id: "x", playerSlug: "y", memberSince: "z" }), { ok: true, input: { bio: "Hi" } });
  assert.deepEqual(profileEditFromBody({ displayName: "Cade", username: "cade.b" }), { ok: true, input: { displayName: "Cade", username: "cade.b" } });
  for (const [body, field] of [[{}, "body"], [{ id: "x" }, "body"], [{ displayName: "" }, "displayName"], [{ username: "a b" }, "username"], [{ bio: "x".repeat(113) }, "bio"], [{ bio: "a\nb\nc\nd\ne" }, "bio"], [{ bio: 5 }, "bio"]] as const) {
    const r = profileEditFromBody(body);
    assert.equal(!r.ok && r.field, field, JSON.stringify(body));
  }
});

test("usernames and profile links", () => {
  assert.equal(usernameProblem("cade_b.2"), null);
  assert.match(usernameProblem(".cade") ?? "", /3–30/);
  assert.equal(profileHref("Cade.B"), "/profile/Cade.B");
  assert.equal(profileHref(null), null, "no username (an invitation, an unclaimed player) = no link");
  assert.equal(profileHref("  "), null);
});

test("bio: 4 lines of 28 characters, word-wrapped like the screen; typing past that is cut off", async () => {
  const { limitBio, bioProblem, bioLineCount, BIO_MAX } = await import("./profileEdit.ts");
  assert.equal(BIO_MAX, 112);
  assert.equal(bioLineCount(""), 1);
  assert.equal(bioLineCount("x".repeat(28)), 1);
  assert.equal(bioLineCount("x".repeat(29)), 2, "a word longer than a line spills over");
  assert.equal(bioLineCount("x".repeat(56)), 2);
  assert.equal(bioLineCount(`${"a".repeat(20)} ${"b".repeat(10)}`), 2, "a word that doesn't fit moves down whole");
  assert.equal(bioLineCount(`${"a".repeat(20)} ${"b".repeat(7)}`), 1, "20 + space + 7 = 28 fits");
  assert.equal(bioLineCount("1\n2\n3\n4"), 4);
  assert.equal(bioProblem("one\ntwo\nthree"), null);
  assert.equal(bioProblem("1\n2\n3\n4"), null);
  assert.equal(bioProblem("x".repeat(112)), null);
  assert.match(String(bioProblem("1\n2\n3\n4\n5")), /4 lines of 28/);
  assert.match(String(bioProblem(`${"word ".repeat(30)}`.trim())), /4 lines/);
  assert.equal(limitBio("1\n2\n3\n4\n5\n6"), "1\n2\n3\n4");
  assert.equal(limitBio("x".repeat(200)).length, 112);
  // Real writing: a long sentence stops right where a 5th line would start.
  const long = limitBio("Weekend golfer from Dallas. Love a good scramble and a cold drink at the turn. Chasing a single digit handicap someday.");
  assert.equal(bioLineCount(long), 4);
  assert.equal(bioProblem(long), null);
});

test("edit takes gender (Man / Woman / Prefer not to say, or empty to clear) and refuses anything else", () => {
  assert.deepEqual(profileEditFromBody({ gender: "woman" }), { ok: true, input: { gender: "woman" } });
  assert.deepEqual(profileEditFromBody({ gender: "" }), { ok: true, input: { gender: "" } });
  for (const gender of ["robot", "Man", null, 3]) {
    const r = profileEditFromBody({ gender });
    assert.equal(!r.ok && r.field, "gender", String(gender));
  }
});
