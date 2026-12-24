/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";
import { commentMoment } from "@/lib/platform/roundCommentMoments";
import { SIM_PLAYER, mockLiveRoundReply, mockLiveRoundWrite, startMockLiveRounds, stopMockLiveRounds } from "./mockLiveRoundServer.ts";

const body = (reply: { status: number; text: string } | null) => JSON.parse(reply!.text);

test("closed simulator answers nothing; other calls always go to the real server", () => {
  stopMockLiveRounds();
  assert.equal(mockLiveRoundReply("/api/app/live-rounds/friends", "GET"), null);
  startMockLiveRounds({ kind: "play", mode: "mid", state: "live", friends: 2, access: "member" });
  assert.equal(mockLiveRoundReply("/api/app/profile?view=friends", "GET"), null);
  assert.equal(mockLiveRoundReply("/api/app/live-rounds/someone-real", "GET"), null);
  assert.equal(mockLiveRoundReply("/api/app/live-rounds/friends", "POST"), null);
  stopMockLiveRounds();
});

test("Playing list, live round and profile for the made-up friend", () => {
  startMockLiveRounds({ kind: "tourney", mode: "mid", state: "live", friends: 2, access: "member" });
  assert.equal(body(mockLiveRoundReply("/api/app/live-rounds/friends", "GET")).data.cards.length, 2);
  const live = body(mockLiveRoundReply(`/api/app/live-rounds/${SIM_PLAYER.id}`, "GET"));
  assert.equal(live.data.status, "live");
  assert.equal(live.data.round.kind, "tourney");
  assert.equal(live.data.round.player.username, SIM_PLAYER.username);
  const profile = body(mockLiveRoundReply(`/api/app/profile?view=user&username=${SIM_PLAYER.username}`, "GET"));
  assert.equal(profile.data.friendship.profileId, SIM_PLAYER.id);
  assert.equal(profile.data.liveNow, true);
  startMockLiveRounds({ kind: "play", mode: "mid", state: "live", friends: 0, access: "member" });
  assert.equal(body(mockLiveRoundReply("/api/app/live-rounds/friends", "GET")).data.cards.length, 0);
  stopMockLiveRounds();
});

test("sheet states: not live, can't view, and can't refresh (first look works, refreshes fail)", () => {
  const url = `/api/app/live-rounds/${SIM_PLAYER.id}`;
  startMockLiveRounds({ kind: "play", mode: "mid", state: "notLive", friends: 2, access: "member" });
  assert.equal(body(mockLiveRoundReply(url, "GET")).data.status, "not-live");
  startMockLiveRounds({ kind: "play", mode: "mid", state: "cantView", friends: 2, access: "member" });
  assert.equal(mockLiveRoundReply(url, "GET")!.status, 403);
  startMockLiveRounds({ kind: "play", mode: "mid", state: "refresh", friends: 2, access: "member" });
  assert.equal(mockLiveRoundReply(url, "GET")!.status, 200);
  assert.equal(mockLiveRoundReply(url, "GET")!.status, 500);
  stopMockLiveRounds();
});

test("event access: member / Public open the event; Link only / Private don't (same rule as the server)", () => {
  const url = `/api/app/live-rounds/${SIM_PLAYER.id}`;
  for (const [access, opens] of [["member", true], ["public", true], ["link", false], ["private", false]] as const) {
    startMockLiveRounds({ kind: "trip", mode: "mid", state: "live", friends: 2, access });
    const reply = body(mockLiveRoundReply(url, "GET")).data;
    assert.equal(!!reply.open, opens, access);
    if (opens) {
      const event = mockLiveRoundReply(`/api/app/live-events/trip/${reply.open.id}`, "GET")!;
      assert.equal(JSON.parse(event.text).data.kind, "trip");
    } else assert.equal(reply.round.event.extra, null, access);
  }
  startMockLiveRounds({ kind: "play", mode: "mid", state: "live", friends: 2, access: "member" });
  assert.equal(body(mockLiveRoundReply(url, "GET")).data.open, null);
  stopMockLiveRounds();
});

test("reactions & comments: the real rule decides what each viewer sees; writes stay in memory", () => {
  const url = `/api/app/live-rounds/${SIM_PLAYER.id}/engagement?key=play:x`;
  const base = { kind: "play" as const, mode: "mid" as const, state: "live" as const, friends: 2 as const, access: "member" as const, commentsMix: "old" as const };
  stopMockLiveRounds();
  startMockLiveRounds({ ...base, engage: "everyone", viewer: "stranger" });
  const seen = body(mockLiveRoundReply(url, "GET")).data;
  assert.equal(seen.on, true);
  assert.equal(seen.comments.length, 2);
  startMockLiveRounds({ ...base, engage: "friends", viewer: "stranger" });
  assert.equal(body(mockLiveRoundReply(url, "GET")).data.on, false);
  startMockLiveRounds({ ...base, engage: "off", viewer: "friend" });
  assert.equal(body(mockLiveRoundReply(url, "GET")).data.on, false);
  assert.equal(mockLiveRoundWrite(url, "POST", { action: "comment", body: "hi" })!.status, 403);
  startMockLiveRounds({ ...base, engage: "off", viewer: "golfer" });
  assert.equal(body(mockLiveRoundReply(url, "GET")).data.on, true);                 // the golfer still sees their own
  startMockLiveRounds({ ...base, engage: "everyone", viewer: "friend" });
  assert.equal(mockLiveRoundWrite(url, "POST", { action: "react", target: "card", emoji: "😭" })!.status, 200);
  assert.equal(mockLiveRoundWrite(url, "POST", { action: "comment", body: "Let's go" })!.status, 200);
  const after = body(mockLiveRoundReply(url, "GET")).data;
  assert.equal(after.reactions.card.mine, "😭");
  assert.equal(after.comments.at(-1).body, "Let's go");
  assert.equal(after.comments.at(-1).canDelete, true);
  stopMockLiveRounds();
});

test("round comments carry the hole they were sent on (owner 2026-12-20): the server's rule; the simulator's mixes", () => {
  const url = `/api/app/live-rounds/${SIM_PLAYER.id}/engagement?key=play:x`;
  const base = { kind: "play" as const, mode: "mid" as const, state: "live" as const, friends: 2 as const, access: "member" as const, engage: "everyone" as const, viewer: "friend" as const };
  const list = () => body(mockLiveRoundReply(url, "GET")).data.comments as { phase: string | null; hole: number | null; body: string }[];
  stopMockLiveRounds();
  startMockLiveRounds(base);
  const round = body(mockLiveRoundReply(`/api/app/live-rounds/${SIM_PLAYER.id}`, "GET")).data.round;
  const now = commentMoment(round);
  assert.equal(now.phase, "round");
  assert.ok(list().length > 2);
  assert.ok(list().every((c) => c.phase === "round" && typeof c.hole === "number"));
  assert.equal(mockLiveRoundWrite(url, "POST", { action: "comment", body: "Stuffed it" })!.status, 200);
  assert.deepEqual([list().at(-1)!.phase, list().at(-1)!.hole], [now.phase, now.hole]);
  startMockLiveRounds({ ...base, commentsMix: "old" });
  assert.equal(list().length, 2);
  assert.ok(list().every((c) => c.phase === null && c.hole === null));
  startMockLiveRounds({ ...base, commentsMix: "none" });
  assert.equal(list().length, 0);
  startMockLiveRounds({ ...base, commentsMix: "pre" });
  assert.equal(list()[0].phase, "pre");
  startMockLiveRounds({ ...base, mode: "final", commentsMix: "tagged" });
  assert.equal(list().at(-1)!.phase, "post");
  assert.equal(mockLiveRoundWrite(url, "POST", { action: "comment", body: "What a round" })!.status, 200);
  assert.equal(list().at(-1)!.phase, "post");
  stopMockLiveRounds();
});

test("round posts: the sample round's page, owner switches, Private hides it from others", () => {
  const base = { kind: "play" as const, mode: "mid" as const, state: "live" as const, friends: 2 as const, access: "member" as const, engage: "everyone" as const };
  stopMockLiveRounds();
  startMockLiveRounds({ ...base, viewer: "golfer" });
  const page = body(mockLiveRoundReply("/api/app/rounds/r1/post", "GET")).data;
  assert.deepEqual([page.key, page.isOwner, page.private, page.engagementOn], ["saved:r1", true, false, true]);
  assert.equal(mockLiveRoundWrite("/api/app/rounds/r1/post", "PATCH", { engagement: false })!.status, 200);
  assert.equal(body(mockLiveRoundReply(`/api/app/live-rounds/${SIM_PLAYER.id}/engagement?key=saved:r1`, "GET")).data.on, true); // the golfer still sees theirs
  assert.equal(mockLiveRoundWrite("/api/app/rounds/r1/post", "PATCH", { private: true })!.status, 200);
  startMockLiveRounds({ ...base, viewer: "friend" });
  assert.equal(mockLiveRoundReply("/api/app/rounds/r1/post", "GET")!.status, 404);
  assert.equal(mockLiveRoundWrite("/api/app/rounds/r2/post", "PATCH", { private: true })!.status, 403);
  stopMockLiveRounds();
});

test("Today (spec 2026-12-07 live final day status): between rounds, done for the day, and the made-up Friends list", () => {
  startMockLiveRounds({ kind: "tourney", mode: "mid", state: "live", friends: 2, access: "member", day: "between" });
  const card = body(mockLiveRoundReply("/api/app/live-rounds/friends", "GET")).data.cards.find((c: { player: { username: string } }) => c.player.username === SIM_PLAYER.username);
  assert.equal(card.status, "final");
  assert.equal(card.day.state, "between");
  assert.deepEqual(card.day.rounds.map((r: { status: string }) => r.status), ["final", "upcoming"]);
  startMockLiveRounds({ kind: "tourney", mode: "mid", state: "live", friends: 2, access: "member", day: "done" });
  const profile = body(mockLiveRoundReply(`/api/app/profile?view=user&username=${SIM_PLAYER.username}`, "GET"));
  assert.equal(profile.data.liveDay.day.state, "final");
  assert.equal(mockLiveRoundReply("/api/app/profile?view=friends", "GET"), null);
  startMockLiveRounds({ kind: "tourney", mode: "mid", state: "live", friends: 2, access: "member", fakeFriends: true });
  // 6: the five made-up golfers + Pat, who can't see the round (Send in Messages sim, 2026-12-24).
  assert.equal(body(mockLiveRoundReply("/api/app/profile?view=friends", "GET")).data.friends.length, 6);
  stopMockLiveRounds();
});

test("After the day (owner 2026-12-08): a finished round answers with its saved round, never 'not live anymore'; can't view = private", async () => {
  const { SIM_PLAYER, mockLiveRoundReply: reply, startMockLiveRounds: start, stopMockLiveRounds: stop } = await import("./mockLiveRoundServer.ts");
  start({ kind: "play", mode: "final", state: "notLive", friends: 2, access: "member" });
  const saved = JSON.parse(reply(`/api/app/live-rounds/${SIM_PLAYER.id}/saved?key=play:x`, "GET")!.text);
  assert.equal(saved.data.status, "saved");
  assert.equal(saved.data.owner.name, SIM_PLAYER.name);
  assert.ok(saved.data.round.course.name);
  start({ kind: "play", mode: "final", state: "cantView", friends: 2, access: "member" });
  assert.equal(JSON.parse(reply(`/api/app/live-rounds/${SIM_PLAYER.id}/saved?key=play:x`, "GET")!.text).data.status, "private");
  stop();
});

test("sim social: like toggles count", () => {
  startMockLiveRounds({ kind: "play", mode: "mid", state: "live", friends: 2, access: "member", social: { likes: 3, follows: 8, liked: false, following: false, phase: "live", signedIn: true, sends: 0 } });
  const path = `/api/app/live-rounds/${SIM_PLAYER.id}/social?key=play:sim`;
  assert.equal(body(mockLiveRoundReply(path, "GET")).data.likes, 3);
  const liked = body(mockLiveRoundWrite(`/api/app/live-rounds/${SIM_PLAYER.id}/social`, "POST", { key: "play:sim", action: "like" }));
  assert.equal(liked.data.likes, 4);
  assert.equal(liked.data.liked, true);
  const unliked = body(mockLiveRoundWrite(`/api/app/live-rounds/${SIM_PLAYER.id}/social`, "POST", { key: "play:sim", action: "unlike" }));
  assert.equal(unliked.data.likes, 3);
  assert.equal(body(mockLiveRoundReply(`${path}&list=follows`, "GET")).data.length, 8);
  stopMockLiveRounds();
});

test("sim social: follow refused when phase after; not installed = 503", () => {
  startMockLiveRounds({ kind: "play", mode: "mid", state: "live", friends: 2, access: "member", social: { likes: 0, follows: 0, liked: false, following: false, phase: "after", signedIn: true, sends: 0 } });
  const write = mockLiveRoundWrite(`/api/app/live-rounds/${SIM_PLAYER.id}/social`, "POST", { key: "play:sim", action: "follow" });
  assert.equal(write!.status, 403);
  startMockLiveRounds({ kind: "play", mode: "mid", state: "live", friends: 2, access: "member", social: "off" });
  assert.equal(mockLiveRoundReply(`/api/app/live-rounds/${SIM_PLAYER.id}/social?key=play:sim`, "GET")!.status, 503);
  stopMockLiveRounds();
});

test("sim social: send counts distinct people", () => {
  startMockLiveRounds({ kind: "play", mode: "mid", state: "live", friends: 2, access: "member", social: { likes: 0, follows: 0, liked: false, following: false, phase: "live", signedIn: true, sends: 0 } });
  const path = `/api/app/live-rounds/${SIM_PLAYER.id}/social`;
  const a = "00000000-0000-4000-8000-00000000aaaa";
  const b = "00000000-0000-4000-8000-00000000bbbb";
  const first = body(mockLiveRoundWrite(path, "POST", { key: "play:sim", action: "send", to: [a, b] }));
  assert.equal(first.data.sent, 2);
  assert.equal(first.data.social.sends, 2);
  const again = body(mockLiveRoundWrite(path, "POST", { key: "play:sim", action: "send", to: [a] }));
  assert.equal(again.data.social.sends, 2);
  stopMockLiveRounds();
});
