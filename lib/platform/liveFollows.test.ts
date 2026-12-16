import { test } from "node:test";
import assert from "node:assert/strict";
import { clientIp, followCountLabel, followPushPlan, followerSummary, isBrowserId, newBrowserId, parseFollowCode, type FollowPerson } from "./liveFollows.ts";

const person = (id: string): FollowPerson => ({ profileId: id, name: id.toUpperCase(), username: id, photoUrl: null });

test("browser ids: ours pass, junk doesn't", () => {
  const id = newBrowserId();
  assert.ok(isBrowserId(id));
  assert.notEqual(id, newBrowserId());
  for (const bad of ["", "abc", "x".repeat(65), "has space in it and more chars", null, undefined]) assert.equal(isBrowserId(bad), false);
});

test("summary: every follow counts, faces are accounts only, newest first, max 3", () => {
  const rows = [
    { profileId: "a", createdAt: "2026-12-16T10:00:00Z" },
    { profileId: null, createdAt: "2026-12-16T11:00:00Z" },
    { profileId: "b", createdAt: "2026-12-16T12:00:00Z" },
    { profileId: "c", createdAt: "2026-12-16T13:00:00Z" },
    { profileId: "d", createdAt: "2026-12-16T14:00:00Z" },
    { profileId: "gone", createdAt: "2026-12-16T15:00:00Z" },
  ];
  const people = new Map(["a", "b", "c", "d"].map((id) => [id, person(id)]));
  const s = followerSummary(rows, people);
  assert.equal(s.count, 6);
  assert.deepEqual(s.people.map((p) => p.profileId), ["d", "c", "b"]);
  assert.equal(followerSummary(rows, people, 250).count, 250, "a known total wins");
  assert.deepEqual(followerSummary([], people), { count: 0, people: [] });
});

test("count label", () => {
  assert.equal(followCountLabel(0), "");
  assert.equal(followCountLabel(12), "12");
  assert.equal(followCountLabel(1200), "1.2K");
  assert.ok(!followCountLabel(1500).includes("·"));
});

test("follow request parsing", () => {
  assert.equal(parseFollowCode("W2ABCD"), "W2ABCD");
  assert.equal(parseFollowCode("w2-abcd"), "W2ABCD");
  for (const bad of ["", "X2ABCD", "W2ABC", "W2ABCDE", "../etc"]) assert.equal(parseFollowCode(bad), null);
});

test("follower pushes: none until the wording is approved; trip members never twice", () => {
  assert.deepEqual(followPushPlan(false, ["a", "b"], []), []);
  assert.deepEqual(followPushPlan(true, ["a", "b", "a", "m"], ["m"]), ["a", "b"]);
  assert.deepEqual(followPushPlan(true, [], ["m"]), []);
});

test("network address for the follow limit: the platform's, never the caller's own first hop (review fix)", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  assert.equal(clientIp(h({ "x-real-ip": "1.1.1.1", "x-forwarded-for": "9.9.9.9, 1.1.1.1" })), "1.1.1.1");
  assert.equal(clientIp(h({ "x-forwarded-for": "9.9.9.9, 2.2.2.2" })), "2.2.2.2");
  assert.equal(clientIp(h({})), "unknown");
});
