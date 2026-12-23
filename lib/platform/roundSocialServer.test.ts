import { test } from "node:test";
import assert from "node:assert/strict";
import { createRoundSocial, NotInstalled, type SocialStore, type RoundSocialDeps } from "./roundSocialCore.ts";

const GOLFER = "11111111-1111-1111-1111-111111111111";
const FAN = "22222222-2222-2222-2222-222222222222";
const BLOCKED = "33333333-3333-3333-3333-333333333333";

function memoryStore(): SocialStore & { rows: Map<string, { person: string; createdAt: string }[]> } {
  const rows = new Map<string, { person: string; createdAt: string }[]>();
  const id = (t: string, k: string, p: string) => `${t}|${k}|${p}`;
  let clock = 0;
  return {
    rows,
    async list(table, key, player) { return [...(rows.get(id(table, key, player)) ?? [])].reverse(); },
    async add(table, key, player, person) {
      const list = rows.get(id(table, key, player)) ?? [];
      if (!list.some((r) => r.person === person)) list.push({ person, createdAt: String(clock++) });
      rows.set(id(table, key, player), list);
    },
    async remove(table, key, player, person) {
      rows.set(id(table, key, player), (rows.get(id(table, key, player)) ?? []).filter((r) => r.person !== person));
    },
    async people(ids) { return ids.map((p) => ({ profileId: p, name: p.slice(0, 4), username: null, photoUrl: null })); },
  };
}

function setup(over: Partial<RoundSocialDeps> = {}) {
  const store = memoryStore();
  const deps: RoundSocialDeps = {
    store,
    canWatchFacts: async (viewerId, playerId) => ({ viewerId, playerId, visibility: "public", friends: false, blocked: viewerId === BLOCKED }),
    loadPlayerLiveRound: async () => ({ kind: "play", sourceId: "abc", status: "live" }),
    canonicalRoundKey: async (_p, key) => (key === "saved:r1" ? "play:abc" : key),
    roundIsPrivate: async () => false,
    savedRoundExists: async (_p, key) => key === "saved:r1",
    blockedWith: async () => new Set([BLOCKED]),
    ...over,
  };
  return { social: createRoundSocial(deps), store };
}

test("like twice = one like", async () => {
  const { social } = setup();
  await social.change(FAN, GOLFER, "play:abc", "like");
  const r = await social.change(FAN, GOLFER, "play:abc", "like");
  assert.ok(r.ok);
  assert.equal(r.ok && r.value.likes, 1);
  assert.equal(r.ok && r.value.liked, true);
});

test("follow after final is refused, unfollow after final works", async () => {
  const { social, store } = setup({ loadPlayerLiveRound: async () => ({ kind: "play", sourceId: "abc", status: "final" }) });
  const follow = await social.change(FAN, GOLFER, "play:abc", "follow");
  assert.equal(follow.ok, false);
  assert.equal(!follow.ok && follow.code, "refused");
  await store.add("follows", "play:abc", GOLFER, FAN);
  await store.add("follows", "play:abc", GOLFER, "someone-else");
  const off = await social.change(FAN, GOLFER, "play:abc", "unfollow");
  assert.ok(off.ok);
  assert.equal(off.ok && off.value.follows, 1);
  assert.equal(off.ok && off.value.phase, "after");
});

test("saved key and live key share counts", async () => {
  const { social } = setup({ loadPlayerLiveRound: async () => null });
  await social.change(FAN, GOLFER, "saved:r1", "like");
  const fromLive = await social.load(FAN, GOLFER, "saved:r1");
  assert.equal(fromLive.ok && fromLive.value.likes, 1);
});

test("a made-up key is refused", async () => {
  const { social } = setup();
  const r = await social.load(FAN, GOLFER, "play:nope");
  assert.equal(!r.ok && r.code, "refused");
});

test("private round refused for others, fine for the golfer", async () => {
  const { social } = setup({ roundIsPrivate: async () => true });
  const other = await social.load(FAN, GOLFER, "play:abc");
  assert.equal(!other.ok && other.code, "refused");
  const mine = await social.load(GOLFER, GOLFER, "play:abc");
  assert.ok(mine.ok);
  assert.equal(mine.ok && mine.value.mine, true);
});

test("a viewer who may not watch (Private profile, not a friend) is refused", async () => {
  const { social } = setup({ canWatchFacts: async (viewerId, playerId) => ({ viewerId, playerId, visibility: "private", friends: false, blocked: false }) });
  const r = await social.load(FAN, GOLFER, "play:abc");
  assert.equal(!r.ok && r.code, "refused");
});

test("blocked viewer refused; blocked people hidden from lists", async () => {
  const { social, store } = setup();
  const r = await social.change(BLOCKED, GOLFER, "play:abc", "like");
  assert.equal(!r.ok && r.code, "refused");
  await store.add("likes", "play:abc", GOLFER, BLOCKED);
  await store.add("likes", "play:abc", GOLFER, FAN);
  const list = await social.people(GOLFER, GOLFER, "play:abc", "likes");
  assert.deepEqual(list.ok && list.value.map((p) => p.profileId), [FAN]);
  const counts = await social.load(GOLFER, GOLFER, "play:abc");
  assert.equal(counts.ok && counts.value.likes, 1);
});

test("owner can't like own round", async () => {
  const { social } = setup();
  const r = await social.change(GOLFER, GOLFER, "play:abc", "like");
  assert.equal(!r.ok && r.code, "refused");
});

test("signed out → signed_out, nothing saved", async () => {
  const { social, store } = setup();
  const r = await social.change(null, GOLFER, "play:abc", "follow");
  assert.equal(!r.ok && r.code, "signed_out");
  assert.equal(store.rows.size, 0);
  const g = await social.load(null, GOLFER, "play:abc");
  assert.equal(!g.ok && g.code, "signed_out");
});

test("missing table → not_installed", async () => {
  const { social } = setup();
  const broken = createRoundSocial({ ...setupDeps(), store: { ...memoryStore(), list: async () => { throw new NotInstalled(); } } });
  void social;
  const r = await broken.load(FAN, GOLFER, "play:abc");
  assert.equal(!r.ok && r.code, "not_installed");
});

function setupDeps(): RoundSocialDeps {
  return {
    store: memoryStore(),
    canWatchFacts: async (viewerId, playerId) => ({ viewerId, playerId, visibility: "public", friends: false, blocked: false }),
    loadPlayerLiveRound: async () => ({ kind: "play", sourceId: "abc", status: "live" }),
    canonicalRoundKey: async (_p, key) => key,
    roundIsPrivate: async () => false,
    savedRoundExists: async () => false,
    blockedWith: async () => new Set(),
  };
}
