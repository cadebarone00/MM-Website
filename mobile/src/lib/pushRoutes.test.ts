/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";
import { islandLinkPath, pushRoute } from "./pushRoutes.ts";

test("notification links open the matching app screen", () => {
  assert.deepEqual(pushRoute("/golf-trips/abc-123#golf"), { pathname: "/trips/[id]", params: { id: "abc-123" } });
  assert.deepEqual(pushRoute("/golf-trips/abc/settings"), { pathname: "/trips/[id]", params: { id: "abc" } });
  assert.deepEqual(pushRoute("/golf-trips"), { pathname: "/golf-trips" });
  assert.deepEqual(pushRoute("/golf-trips/invite/AbC_123-xyz456"), { pathname: "/trips/invite", params: { token: "AbC_123-xyz456" } });
  assert.deepEqual(pushRoute("/golf-trips/invite/"), { pathname: "/golf-trips" });
  assert.deepEqual(pushRoute("/profile/friends"), { pathname: "/profile/friends", params: { tab: "friends" } });
  assert.deepEqual(pushRoute("/profile/search"), { pathname: "/profile/search", params: { tab: "search" } });
  assert.deepEqual(pushRoute("/live-round/00000000-0000-4000-8000-000000000002"), { pathname: "/live-round/[profileId]", params: { profileId: "00000000-0000-4000-8000-000000000002" } });
  assert.deepEqual(pushRoute("/live-round/"), { pathname: "/profile/friends", params: { tab: "playing" } });
  assert.deepEqual(pushRoute("/live-round/00000000-0000-4000-8000-000000000002/mine"), { pathname: "/live-round/[profileId]", params: { profileId: "00000000-0000-4000-8000-000000000002", mine: "1" } });
  assert.deepEqual(pushRoute("/profile"), { pathname: "/profile" });
  assert.deepEqual(pushRoute("/leagues/L1"), { pathname: "/leagues/[id]", params: { id: "L1" } });
  assert.deepEqual(pushRoute("/leagues/join?code=ABC123"), { pathname: "/leagues" });
  assert.deepEqual(pushRoute("/tournaments/x"), { pathname: "/tourneys" });
});

test("a Balata Live follow push opens the app's Balata Live list", () => {
  assert.deepEqual(pushRoute("/live"), { pathname: "/live" });
  assert.deepEqual(pushRoute("/live/"), { pathname: "/live" });
  assert.deepEqual(pushRoute("/balata-live/W2ABCD"), { pathname: "/live" });
  assert.deepEqual(pushRoute("/watch/W2ABCD"), { pathname: "/live" });
  assert.deepEqual(pushRoute("/live-round/"), { pathname: "/profile/friends", params: { tab: "playing" } }, "live-round is still its own page");
});

test("anything else opens Play", () => {
  for (const link of ["https://evil.example", "//evil.example", "", null, 7, "/nowhere", "/"]) assert.deepEqual(pushRoute(link), { pathname: "/" });
});

test("the Start round notification opens the trip with its Start round screen", () => {
  const id = "3f1c2b4a-1d2e-4f50-9a6b-7c8d9e0f1a2b";
  assert.deepEqual(pushRoute(`/golf-trips/${id}/start`), { pathname: "/trips/[id]", params: { id, start: "1" } });
  assert.deepEqual(pushRoute(`/golf-trips/${id}`), { pathname: "/trips/[id]", params: { id } });
});

test("the pin setter warning opens the trip with the players to pick from", () => {
  assert.deepEqual(pushRoute("/golf-trips/abc-123#pin-setters"), { pathname: "/trips/[id]", params: { id: "abc-123", pins: "1" } });
});

test("a tapped Live Activity opens that trip round; other app links are left alone", () => {
  assert.deepEqual(pushRoute("/golf-trips/abc-123/round"), { pathname: "/trips/[id]", params: { id: "abc-123", round: "1" } });
  assert.equal(islandLinkPath("themaroon://golf-trips/abc-123/round"), "/trips/abc-123?round=1");
  assert.equal(islandLinkPath("/golf-trips/abc-123/round"), "/trips/abc-123?round=1");
  assert.equal(islandLinkPath("golf-trips/abc-123/round/"), "/trips/abc-123?round=1");
  assert.equal(islandLinkPath("themaroon://golf-trips/bad id!/round"), "themaroon://golf-trips/bad id!/round");
  for (const other of ["themaroon://trips/invite?token=x", "/settings", "themaroon://golf-trips/abc/start", "https://evil.example/golf-trips/abc/round/x"]) assert.equal(islandLinkPath(other), other);
});

test("accepted notifications open the new friend, the round, the tourney or the league", () => {
  assert.deepEqual(pushRoute("/profile/collin.ross_2"), { pathname: "/profile/[username]", params: { username: "collin.ross_2" } });
  assert.deepEqual(pushRoute("/profile/bad name!"), { pathname: "/profile" });
  assert.deepEqual(pushRoute("/profile/cadebarone/live"), { pathname: "/profile/[username]", params: { username: "cadebarone", live: "1" } });
  assert.deepEqual(pushRoute("/profile/cadebarone/other"), { pathname: "/profile" });
  assert.deepEqual(pushRoute("/rounds/00000000-0000-4000-8000-000000000005"), { pathname: "/rounds/[id]", params: { id: "00000000-0000-4000-8000-000000000005" } });
  assert.deepEqual(pushRoute("/rounds/new"), { pathname: "/rounds/new" });
  assert.deepEqual(pushRoute("/rounds/new?lobbyId=00000000-0000-4000-8000-000000000005"), { pathname: "/rounds/new", params: { lobbyId: "00000000-0000-4000-8000-000000000005" } });
  assert.deepEqual(pushRoute("/rounds/new/extra"), { pathname: "/" });
  assert.deepEqual(pushRoute("/tourneys/T1"), { pathname: "/tourneys", params: { open: "T1" } });
  assert.deepEqual(pushRoute("/leagues/L2"), { pathname: "/leagues/[id]", params: { id: "L2" } });
});

test("friend invites to a tourney or league open the Invites page", () => {
  assert.deepEqual(pushRoute("/invites"), { pathname: "/invites" });
});

test("a message notification opens that chat", () => {
  assert.deepEqual(pushRoute("/messages/6f1c2a4e-1b2c-4d5e-8f90-123456789abc"), { pathname: "/messages/[id]", params: { id: "6f1c2a4e-1b2c-4d5e-8f90-123456789abc" } });
  assert.deepEqual(pushRoute("/messages"), { pathname: "/messages" });
});

test("a Predict notification opens the trip on that bet (owner 2026-12-08)", () => {
  const id = "11111111-2222-3333-4444-555555555555";
  assert.deepEqual(pushRoute(`/golf-trips/${id}/predict/cm91bmRTY29yZTox/1`), { pathname: "/trips/[id]", params: { id, predict: "cm91bmRTY29yZTox", outcome: "1" } });
  assert.deepEqual(pushRoute(`/golf-trips/${id}/predict`), { pathname: "/trips/[id]", params: { id } }, "no bet: just the trip");
});
