import { test } from "node:test";
import assert from "node:assert/strict";
import { signFriendToken } from "../profile/friendQrToken.ts";
import { handleFriendQrPost, type FriendQrDeps } from "./qrFriendHandler.ts";

const ME = "11111111-1111-4111-8111-111111111111";
const OWNER = "22222222-2222-4222-8222-222222222222";
const NOW = 1_800_000_000_000;
const SECRET = "s";

function deps(over: Partial<FriendQrDeps> = {}) {
  const calls: string[][] = [];
  const d: FriendQrDeps = {
    secret: SECRET, now: NOW,
    alreadyFriends: async () => false,
    add: async (a, b) => { calls.push([a, b]); return { ok: true, value: "friends" }; },
    ...over,
  };
  return { d, calls };
}

test("a good code makes us friends and says it's a new friendship", async () => {
  const { d, calls } = deps();
  const r = await handleFriendQrPost(d, ME, { token: signFriendToken(OWNER, NOW, SECRET) });
  assert.deepEqual(r, { status: 200, body: { ok: true, relation: "friends", profileId: OWNER }, newFriendOf: OWNER });
  assert.deepEqual(calls, [[ME, OWNER]]);
});

test("already friends: success, no new-friend push", async () => {
  const { d } = deps({ alreadyFriends: async () => true });
  const r = await handleFriendQrPost(d, ME, { token: signFriendToken(OWNER, NOW, SECRET) });
  assert.equal(r.status, 200);
  assert.equal(r.newFriendOf, undefined);
});

test("expired, fake or missing codes never reach the database", async () => {
  const { d, calls } = deps();
  const old = await handleFriendQrPost(d, ME, { token: signFriendToken(OWNER, NOW - 300_001, SECRET) });
  assert.deepEqual([old.status, old.body.code, old.body.error], [400, "expired", "This code expired. Ask them to show it again."]);
  const fake = await handleFriendQrPost(d, ME, { token: "nope" });
  assert.deepEqual([fake.status, fake.body.code], [400, "invalid"]);
  const none = await handleFriendQrPost(d, ME, null);
  assert.equal(none.status, 400);
  assert.deepEqual(calls, []);
});

test("own code, blocked, and missing golfer each say why", async () => {
  const token = signFriendToken(OWNER, NOW, SECRET);
  for (const [value, message] of [["self", "That's your own code."], ["blocked", "You can't add this golfer."], ["missing", "That golfer isn't on Balata anymore."]] as const) {
    const r = await handleFriendQrPost(deps({ add: async () => ({ ok: true, value }) }).d, ME, { token });
    assert.deepEqual([r.status, r.body.code, r.body.error], [400, value, message]);
  }
});

test("no secret set on the server: 503, not a crash", async () => {
  const r = await handleFriendQrPost(deps({ secret: undefined }).d, ME, { token: "x" });
  assert.deepEqual([r.status, r.body.code], [503, "not_configured"]);
});
