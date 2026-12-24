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
    async count(table, key, player, exclude) { return (rows.get(id(table, key, player)) ?? []).filter((r) => !exclude.includes(r.person)).length; },
    async has(table, key, player, person) { return (rows.get(id(table, key, player)) ?? []).some((r) => r.person === person); },
    async people(ids) { return ids.map((p) => ({ profileId: p, name: p.slice(0, 4), username: null, photoUrl: null })); },
  };
}

function setup(over: Partial<RoundSocialDeps> = {}) {
  const store = memoryStore();
  const posted: string[] = [];
  const deps: RoundSocialDeps = {
    store,
    canWatchFacts: async (viewerId, playerId) => ({ viewerId, playerId, visibility: "public", friends: false, blocked: viewerId === BLOCKED }),
    loadPlayerLiveRound: async () => ({ kind: "play", sourceId: "abc", status: "live" }),
    canonicalRoundKey: async (_p, key) => (key === "saved:r1" ? "play:abc" : key),
    roundIsPrivate: async () => false,
    savedRoundExists: async (_p, key) => key === "saved:r1",
    blockedWith: async () => new Set([BLOCKED]),
    roundCard: async (playerId, key) => ({ key, player: { id: playerId, name: "Cade", username: "cade", photoUrl: null }, course: "Pebble", total: 38, toPar: 2, thru: 9, status: "live" }),
    postRound: async (sender, to, player, key) => { posted.push(to); await store.add("sends", key, player, to); return "ok"; },
    ...over,
  };
  return { social: createRoundSocial(deps), store, posted };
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
  const broken = createRoundSocial({ ...setupDeps(), store: { ...memoryStore(), list: async () => { throw new NotInstalled(); }, count: async () => { throw new NotInstalled(); }, has: async () => { throw new NotInstalled(); } } });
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
    roundCard: async () => null,
    postRound: async () => "ok",
  };
}

test("one load reads blocks once, counts without listing, skips the saved-round lookup for the live round", async () => {
  const calls = { blocked: 0, saved: 0, list: 0 };
  const { social, store } = setup({
    blockedWith: async () => { calls.blocked++; return new Set([BLOCKED]); },
    savedRoundExists: async () => { calls.saved++; return false; },
  });
  const list = store.list;
  store.list = async (...a) => { calls.list++; return list(...a); };
  await store.add("likes", "play:abc", GOLFER, FAN);
  const r = await social.load(FAN, GOLFER, "play:abc");
  assert.equal(r.ok && r.value.likes, 1);
  assert.deepEqual(calls, { blocked: 1, saved: 0, list: 0 });
});

const PRIVATE_FRIENDLESS = "44444444-4444-4444-4444-444444444444";

test("send skips people who can't watch; they get no card", async () => {
  const { social, posted } = setup({
    canWatchFacts: async (viewerId, playerId) => ({ viewerId, playerId, visibility: viewerId === PRIVATE_FRIENDLESS ? "private" : "public", friends: false, blocked: false }),
  });
  // A Private-profile golfer: only friends may watch. FAN is a friend, PRIVATE_FRIENDLESS isn't.
  const { social: privateGolfer, posted: sentTo } = setup({
    canWatchFacts: async (viewerId, playerId) => ({ viewerId, playerId, visibility: "private", friends: viewerId === FAN, blocked: false }),
  });
  const r = await privateGolfer.send(FAN, GOLFER, "play:abc", [GOLFER, PRIVATE_FRIENDLESS]);
  assert.ok(r.ok);
  assert.equal(r.ok && r.value.sent, 1);
  assert.equal(r.ok && r.value.leftOut, 1);
  assert.deepEqual(sentTo, [GOLFER]);
  void social; void posted;
});

test("sending twice to the same person counts once", async () => {
  const { social } = setup();
  await social.send(FAN, GOLFER, "play:abc", [PRIVATE_FRIENDLESS]);
  const r = await social.send(FAN, GOLFER, "play:abc", [PRIVATE_FRIENDLESS]);
  assert.equal(r.ok && r.value.social.sends, 1);
  assert.equal(r.ok && r.value.sent, 1);
});

test("a Private round can't be sent; signed out can't send; the golfer can send their own", async () => {
  const { social } = setup({ roundIsPrivate: async () => true });
  const r = await social.send(FAN, GOLFER, "play:abc", [PRIVATE_FRIENDLESS]);
  assert.equal(!r.ok && r.code, "refused");
  const out = await setup().social.send(null, GOLFER, "play:abc", [FAN]);
  assert.equal(!out.ok && out.code, "signed_out");
  const own = await setup().social.send(GOLFER, GOLFER, "play:abc", [FAN]);
  assert.equal(own.ok && own.value.sent, 1);
});

test("sends count is 0 (not an error) before send_round_in_app.sql is run", async () => {
  const store = memoryStore();
  const count = store.count;
  store.count = async (t, ...rest) => { if (t === "sends") throw new NotInstalled(); return count(t, ...rest); };
  const { social } = setup({ store });
  const r = await social.load(FAN, GOLFER, "play:abc");
  assert.ok(r.ok);
  assert.equal(r.ok && r.value.sends, 0);
});

test("the golfer can't send their own Private round, and sees privateRound so the plane hides", async () => {
  const { social, posted } = setup({ roundIsPrivate: async () => true });
  const r = await social.send(GOLFER, GOLFER, "play:abc", [FAN]);
  assert.equal(!r.ok && r.code, "refused");
  assert.deepEqual(posted, []);
  const mine = await social.load(GOLFER, GOLFER, "play:abc");
  assert.equal(mine.ok && mine.value.privateRound, true);
});

test("a trip round on the schedule can be liked and followed before it starts", async () => {
  const TRIP = "trip:55555555-5555-5555-5555-555555555555:3";
  const { social } = setup({ loadPlayerLiveRound: async () => null, scheduledTripRound: async (_p, key) => key === TRIP });
  const r = await social.change(FAN, GOLFER, TRIP, "follow");
  assert.ok(r.ok);
  assert.equal(r.ok && r.value.phase, "live");
  assert.equal(r.ok && r.value.following, true);
  // Not on the schedule (or the golfer isn't on the trip): still refused.
  const other = await social.load(FAN, GOLFER, "trip:55555555-5555-5555-5555-555555555555:9");
  assert.equal(!other.ok && other.code, "refused");
});
